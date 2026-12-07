import crypto from 'node:crypto';
import {
  assertServerWritable,
  callRpc,
  queryRest,
  generatePasscode,
  extractClientIp,
  readJsonBody,
  readBinaryBody
} from '../_lib/supabaseAdmin.js';
import { JUDGING_DRIVE_FOLDERS, getGoogleDriveConfig, uploadBinaryToDriveAndVerify } from '../_lib/googleDrive.js';
import { dispatchToGasWithSyncTracking } from '../_lib/gasClient.js';
import { eventConfig } from '../../src/config/eventConfig.js';
import { normalizeIndianPhone } from '../../src/data/academics.js';

export const config = {
  api: {
    bodyParser: false
  }
};

const MAX_RECEIPT_BYTES = 2 * 1024 * 1024; // 2 MB binary limit
const MAX_JSON_PAYLOAD_BYTES = 3.5 * 1024 * 1024; // Allows ~2 MB image encoded in base64 JSON

function isValidTrackProblem(trackId, problemCode) {
  const track = eventConfig.tracks.find((t) => t.id === trackId);
  if (!track) return false;
  return Boolean(track.problems?.some((p) => p.code === problemCode));
}

function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 16) return null;

  // JPEG: SOI (FF D8 FF) + EOI (FF D9) near the tail of the stream
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    const tail = buffer.subarray(Math.max(0, buffer.length - 64));
    const hasEoi = tail.includes(Buffer.from([0xff, 0xd9]));
    return hasEoi ? { mime: 'image/jpeg', ext: 'jpg' } : null;
  }

  // PNG: signature + IHDR chunk (offset 12) + non-zero dimensions + IEND trailer chunk
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    if (buffer.length < 29 || buffer.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    const hasIend = buffer.includes(Buffer.from('IEND', 'ascii'), Math.max(24, buffer.length - 32));
    return width > 0 && height > 0 && hasIend ? { mime: 'image/png', ext: 'png' } : null;
  }

  // WEBP: RIFF....WEBP container with VP8/VP8L/VP8X chunk
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    const chunkId = buffer.subarray(12, 16).toString('ascii');
    if (chunkId === 'VP8 ' || chunkId === 'VP8L' || chunkId === 'VP8X') {
      return { mime: 'image/webp', ext: 'webp' };
    }
    return null;
  }

  return null;
}

function decodeBase64Screenshot(rawString) {
  if (!rawString || typeof rawString !== 'string') return null;
  const trimmed = rawString.trim();
  const base64Part = trimmed.includes(',') ? trimmed.split(',').pop().replace(/\s+/g, '') : trimmed.replace(/\s+/g, '');
  if (!base64Part || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64Part)) return null;
  try {
    const buf = Buffer.from(base64Part, 'base64');
    return buf.length > 0 ? buf : null;
  } catch {
    return null;
  }
}

/**
 * Step 3 Unified Registration Handler:
 * Atomically completes registration ONLY with mandatory UTR + payment screenshot proof,
 * stores receipt in Private Finance Drive, creates team + 3 members in Supabase,
 * and syncs to Google Sheets idempotently.
 */
export async function handleUnifiedPaidRegistration({
  draft,
  utrNumber,
  reservationToken = null,
  idempotencyKey = null,
  consentAccepted = false,
  buffer,
  receiptSha256 = '',
  reconciliationOnly = false,
  clientIp = 'unknown'
}, {
  callRpcFn = callRpc,
  queryRestFn = queryRest,
  uploadDriveFn = uploadBinaryToDriveAndVerify,
  driveCfg = getGoogleDriveConfig(),
  dispatchGasFn = dispatchToGasWithSyncTracking
} = {}) {
  assertServerWritable('Unified paid team registration');

  if (consentAccepted !== true) {
    return { status: 400, body: { success: false, error: 'You must confirm all payment, substitution, and refund terms before completing registration.' } };
  }

  const teamName = String(draft?.team_name || '').trim();
  const trackId = String(draft?.track_id || '').trim();
  const problemCode = String(draft?.problem_code || '').trim();
  const members = draft?.members;
  const cleanUtr = String(utrNumber || '').trim();
  const cleanResToken = reservationToken ? String(reservationToken).trim().toUpperCase() : null;
  const cleanIdemKey = idempotencyKey ? String(idempotencyKey).trim() : null;

  if (teamName.length < 3 || !trackId || !problemCode) {
    return { status: 400, body: { success: false, error: 'Complete team name, domain track, and problem statement details are required.' } };
  }
  if (!isValidTrackProblem(trackId, problemCode)) {
    return { status: 400, body: { success: false, error: 'Invalid Track and Problem Statement combination.' } };
  }
  if (Number(draft?.team_size) !== 3 || !Array.isArray(members) || members.length !== 3) {
    return { status: 400, body: { success: false, error: 'Strictly 3 members (1 Team Leader and 2 Team Members) are required.' } };
  }
  if (!/^[0-9]{12}$/.test(cleanUtr)) {
    return { status: 400, body: { success: false, error: 'Payment transaction reference (UTR) must be exactly 12 numeric digits.' } };
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { status: 400, body: { success: false, error: 'Payment confirmation screenshot is required.' } };
  }
  if (buffer.length > MAX_RECEIPT_BYTES) {
    return { status: 413, body: { success: false, error: 'Payment screenshot must be strictly under 2 MB.' } };
  }

  const imgType = detectImageType(buffer);
  if (!imgType) {
    return { status: 400, body: { success: false, error: 'Invalid or corrupted image file. Upload a genuine JPG, PNG, or WEBP screenshot.' } };
  }

  const normalizedMembers = members.map((m, idx) => ({
    ...m,
    is_leader: idx === 0,
    role: m.role || (idx === 0 ? 'leader' : `member_${idx + 1}`),
    email: String(m.email || '').trim().toLowerCase(),
    phone: normalizeIndianPhone(m.phone),
    college_city: String(m.college_city || '').trim(),
    college_state: String(m.college_state || '').trim()
  }));

  const calculatedSha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  if (receiptSha256 && String(receiptSha256).trim().toLowerCase() !== calculatedSha256) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Uploaded screenshot bytes did not match the selected attachment. Re-select your screenshot and retry.'
      }
    };
  }

  const rl = await callRpcFn('check_rate_limit', {
    p_bucket_key: `complete_ip:${clientIp}`,
    p_max_requests: 25,
    p_window_seconds: 600
  });
  if (rl && rl.allowed === false) {
    return {
      status: 429,
      body: { success: false, error: `Too many submission attempts. Wait ${rl.retry_after_seconds || 60} seconds and retry.` }
    };
  }

  // Preflight: checks idempotency, payment_open, duplicate UTR/members, & reuses Drive receipt on retry ONLY if hash matches
  const preflight = await callRpcFn('preflight_paid_registration', {
    p_team_name: teamName,
    p_track_id: trackId,
    p_problem_code: problemCode,
    p_team_size: 3,
    p_members: normalizedMembers,
    p_utr_number: cleanUtr,
    p_reservation_token: cleanResToken,
    p_idempotency_key: cleanIdemKey,
    p_receipt_sha256: calculatedSha256
  });

  if (preflight?.already_completed && preflight?.team_id) {
    return {
      status: 200,
      body: {
        success: true,
        idempotent_replay: true,
        team_id: preflight.team_id,
        team_name: preflight.team_name,
        track_id: preflight.track_id,
        problem_code: preflight.problem_code,
        academic_tier: preflight.academic_tier,
        fee_per_member: preflight.fee_per_member ?? 500,
        total_fee: preflight.total_fee ?? 1500,
        payment_token: preflight.payment_token,
        utr_number: preflight.utr_number,
        receipt_sha256: preflight.existing_receipt_sha256 || calculatedSha256,
        payment_status: 'PENDING_VERIFICATION',
        message: 'Registration submitted successfully!\nYour payment evidence has been received and is awaiting verification by the organizing committee. You will receive an official confirmation email once your payment is verified.'
      }
    };
  }

  const preflightAllowsReconciliation = Boolean(
    reconciliationOnly &&
    (!preflight || preflight.ok === false) &&
    (preflight?.code === 'EXPIRED_WITH_UTR' || preflight?.status_code === 409 || preflight?.status_code === 403 || preflight?.status_code === 400)
  );

  if (!preflightAllowsReconciliation && (!preflight || preflight.ok === false)) {
    return {
      status: preflight?.status_code || 400,
      body: {
        success: false,
        code: preflight?.code || null,
        error: preflight?.error || 'Unable to verify registration eligibility or capacity.'
      }
    };
  }

  const hashMatchesExistingDrive = Boolean(
    preflight?.existing_drive_file_id &&
    (!preflight?.existing_receipt_sha256 || preflight.existing_receipt_sha256 === calculatedSha256)
  );
  let driveFileId = hashMatchesExistingDrive ? preflight.existing_drive_file_id : null;
  if (!driveFileId) {
    const md5 = crypto.createHash('md5').update(buffer).digest('hex');
    const receiptsParentId = driveCfg.receiptsFolderId || driveCfg.rootFolderId;
    const folderLeaf = preflightAllowsReconciliation ? `RECONCILIATION_UTR_${cleanUtr}` : `UTR_${cleanUtr}`;
    const receiptsPath = driveCfg.receiptsFolderId
      ? [JUDGING_DRIVE_FOLDERS.ROUND2_RECEIPTS, folderLeaf]
      : [JUDGING_DRIVE_FOLDERS.PRIVATE_FINANCE_ROOT, JUDGING_DRIVE_FOLDERS.ROUND2_RECEIPTS, folderLeaf];

    const safeTeamSlug = teamName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24) || 'TEAM';
    const driveFile = await uploadDriveFn({
      parentFolderId: receiptsParentId,
      folderPathSegments: receiptsPath,
      fileName: `${safeTeamSlug}_UTR_${cleanUtr}.${imgType.ext}`,
      mimeType: imgType.mime,
      buffer,
      expectedMd5: md5,
      description: `VELTRAXX 2.0 Payment Receipt | Team: ${teamName} | UTR: ${cleanUtr}`
    });
    driveFileId = driveFile.fileId;

    if (cleanResToken) {
      await callRpcFn('save_reservation_receipt', {
        p_reservation_token: cleanResToken,
        p_utr_number: cleanUtr,
        p_drive_file_id: driveFileId,
        p_receipt_sha256: calculatedSha256
      }).catch(() => {});
    }
  }

  if (preflightAllowsReconciliation) {
    const recRes = await callRpcFn('log_payment_reconciliation', {
      p_team_name: teamName,
      p_track_id: trackId,
      p_problem_code: problemCode,
      p_members: normalizedMembers,
      p_utr_number: cleanUtr,
      p_drive_file_id: driveFileId,
      p_receipt_sha256: calculatedSha256,
      p_reservation_token: cleanResToken,
      p_idempotency_key: cleanIdemKey,
      p_reason: preflight?.error || 'Reconciliation evidence submitted after hold/window closure.'
    });
    if (recRes && recRes.success === false) {
      return {
        status: recRes.status_code || 409,
        body: { success: false, code: recRes.code || 'EXPIRED_WITH_UTR', error: recRes.error }
      };
    }
    return {
      status: 200,
      body: {
        success: true,
        code: 'EXPIRED_WITH_UTR',
        reconciliation_logged: true,
        seat_confirmed: false,
        is_paid_verified: false,
        idempotent_replay: Boolean(recRes?.idempotent_replay),
        team_id: null,
        team_name: teamName,
        track_id: trackId,
        problem_code: problemCode,
        utr_number: cleanUtr,
        drive_file_id: driveFileId,
        receipt_sha256: calculatedSha256,
        payment_status: 'PENDING_RECONCILIATION',
        message: recRes?.message || `Payment evidence for UTR ${cleanUtr} logged for coordinator reconciliation.`
      }
    };
  }

  const passcodePlain = generatePasscode(8);
  const completeRes = await callRpcFn('complete_paid_registration', {
    p_team_name: teamName,
    p_track_id: trackId,
    p_problem_code: problemCode,
    p_team_size: 3,
    p_members: normalizedMembers,
    p_ppt_passcode_plain: passcodePlain,
    p_utr_number: cleanUtr,
    p_screenshot_url: '__DRIVE_FILE__',
    p_drive_file_id: driveFileId,
    p_reservation_token: cleanResToken,
    p_idempotency_key: cleanIdemKey,
    p_receipt_sha256: calculatedSha256
  });

  if (!completeRes || completeRes.success === false) {
    if (completeRes?.code === 'EXPIRED_WITH_UTR' && reconciliationOnly) {
      const recRes = await callRpcFn('log_payment_reconciliation', {
        p_team_name: teamName,
        p_track_id: trackId,
        p_problem_code: problemCode,
        p_members: normalizedMembers,
        p_utr_number: cleanUtr,
        p_drive_file_id: driveFileId,
        p_receipt_sha256: calculatedSha256,
        p_reservation_token: cleanResToken,
        p_idempotency_key: cleanIdemKey,
        p_reason: completeRes.error
      });
      return {
        status: 200,
        body: {
          success: true,
          code: 'EXPIRED_WITH_UTR',
          reconciliation_logged: true,
          seat_confirmed: false,
          is_paid_verified: false,
          team_id: null,
          team_name: teamName,
          utr_number: cleanUtr,
          drive_file_id: driveFileId,
          receipt_sha256: calculatedSha256,
          payment_status: 'PENDING_RECONCILIATION',
          message: recRes?.message || `Payment evidence for UTR ${cleanUtr} logged for coordinator reconciliation.`
        }
      };
    }
    return {
      status: completeRes?.status_code || 400,
      body: {
        success: false,
        code: completeRes?.code || null,
        error: completeRes?.error || 'Failed completing paid registration. Your receipt screenshot has been retained safely for retry.'
      }
    };
  }

  const teamId = completeRes.team_id;
  let syncJobId = null;
  try {
    const jobs = await queryRestFn(
      `sync_jobs?team_id=eq.${encodeURIComponent(teamId)}&job_type=eq.REGISTER_SYNC&order=created_at.desc&limit=1&select=id`
    );
    if (Array.isArray(jobs) && jobs[0]?.id) syncJobId = jobs[0].id;
  } catch {}

  const syncResult = await dispatchGasFn({
    action: 'register',
    teamId,
    jobType: 'REGISTER_SYNC',
    syncJobId,
    inlineRetries: 0,
    payload: {
      teamId,
      teamName: completeRes.team_name,
      trackId,
      problemCode,
      academicTier: completeRes.academic_tier,
      feePerMember: completeRes.fee_per_member ?? 500,
      totalFee: completeRes.total_fee ?? 1500,
      isShortlisted: true,
      isPaidVerified: false,
      utrNumber: cleanUtr,
      round1Status: 'pending',
      members: normalizedMembers
    }
  }).catch(() => ({ synced: false }));

  return {
    status: 200,
    body: {
      success: true,
      idempotent_replay: Boolean(completeRes.idempotent_replay),
      team_id: teamId,
      team_name: completeRes.team_name,
      track_id: completeRes.track_id || trackId,
      problem_code: completeRes.problem_code || problemCode,
      academic_tier: completeRes.academic_tier,
      fee_per_member: completeRes.fee_per_member ?? 500,
      total_fee: completeRes.total_fee ?? 1500,
      payment_token: completeRes.payment_token,
      utr_number: cleanUtr,
      drive_file_id: driveFileId,
      receipt_sha256: calculatedSha256,
      payment_status: 'PENDING_VERIFICATION',
      sheet_sync_status: syncResult?.synced ? 'synced' : 'queued',
      message: completeRes.message || 'Registration submitted successfully!\nYour payment evidence has been received and is awaiting verification by the organizing committee. You will receive an official confirmation email once your payment is verified.'
    }
  };
}

/**
 * Legacy Recovery Receipt Handler (Supports VTX2-034..036 granted manual payment access)
 */
export async function handleReceiptUpload({ teamId, passcode, utrNumber, buffer, receiptSha256 = '' }, {
  callRpcFn = callRpc,
  queryRestFn = queryRest,
  uploadDriveFn = uploadBinaryToDriveAndVerify,
  driveCfg = getGoogleDriveConfig(),
  dispatchGasFn = dispatchToGasWithSyncTracking
} = {}) {
  assertServerWritable('Legacy team payment submission');
  const cleanTeamId = String(teamId || '').trim().toUpperCase();
  const cleanPasscode = String(passcode || '').trim().toUpperCase();
  const cleanUtr = String(utrNumber || '').trim();

  if (!cleanTeamId || !cleanPasscode || !/^[0-9]{12}$/.test(cleanUtr)) {
    return { status: 400, body: { success: false, error: 'Valid Team ID, recovery token, and 12-digit UTR are required.' } };
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { status: 400, body: { success: false, error: 'Payment confirmation screenshot is required.' } };
  }
  if (buffer.length > MAX_RECEIPT_BYTES) {
    return { status: 413, body: { success: false, error: 'Payment screenshot must be strictly under 2 MB.' } };
  }

  const imgType = detectImageType(buffer);
  if (!imgType) {
    return { status: 400, body: { success: false, error: 'Invalid or corrupted image file. Upload a genuine JPG, PNG, or WEBP screenshot.' } };
  }

  const calculatedSha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  if (receiptSha256 && String(receiptSha256).trim().toLowerCase() !== calculatedSha256) {
    return { status: 400, body: { success: false, error: 'Uploaded screenshot bytes did not match selected file.' } };
  }

  const gate = await callRpcFn('verify_round2_gatekeeper', {
    p_team_id: cleanTeamId,
    p_passcode: cleanPasscode
  });
  if (!gate || !gate.valid || gate.is_legacy_eligible === false) {
    return { status: 403, body: { success: false, error: gate?.error || 'Payment window unavailable or not eligible for legacy recovery.' } };
  }
  if (gate.is_paid_verified) {
    return { status: 409, body: { success: false, error: `Payment for Team ${cleanTeamId} has already been verified. Duplicate payment uploads are locked.` } };
  }

  const existingUtrRows = await queryRestFn(
    `teams?utr_number=eq.${encodeURIComponent(cleanUtr)}&team_id=neq.${encodeURIComponent(cleanTeamId)}&round1_status=neq.rejected&select=team_id`
  ).catch(() => []);
  if (Array.isArray(existingUtrRows) && existingUtrRows.length > 0) {
    return {
      status: 409,
      body: {
        success: false,
        error: `Duplicate UTR: Reference ${cleanUtr} has already been submitted by another team.`
      }
    };
  }

  const md5 = crypto.createHash('md5').update(buffer).digest('hex');
  const receiptsParentId = driveCfg.receiptsFolderId || driveCfg.rootFolderId;
  const receiptsPath = driveCfg.receiptsFolderId
    ? [JUDGING_DRIVE_FOLDERS.ROUND2_RECEIPTS, cleanTeamId]
    : [JUDGING_DRIVE_FOLDERS.PRIVATE_FINANCE_ROOT, JUDGING_DRIVE_FOLDERS.ROUND2_RECEIPTS, cleanTeamId];

  const driveFile = await uploadDriveFn({
    parentFolderId: receiptsParentId,
    folderPathSegments: receiptsPath,
    fileName: `${cleanTeamId}_UTR_${cleanUtr}.${imgType.ext}`,
    mimeType: imgType.mime,
    buffer,
    expectedMd5: md5,
    description: `VELTRAXX 2.0 Private Payment Receipt | Team: ${cleanTeamId} | UTR: ${cleanUtr}`
  });

  const secureViewPath = `/api/admin/action?op=file&teamId=${encodeURIComponent(cleanTeamId)}&fileId=${encodeURIComponent(driveFile.fileId)}`;
  const payRes = await callRpcFn('submit_round2_payment', {
    p_team_id: cleanTeamId,
    p_passcode: cleanPasscode,
    p_utr_number: cleanUtr,
    p_screenshot_url: secureViewPath,
    p_drive_file_id: driveFile.fileId
  });

  if (!payRes || payRes.success === false) {
    return { status: 400, body: { success: false, error: payRes?.error || 'Failed saving payment evidence.' } };
  }

  let syncJobId = null;
  try {
    const jobs = await queryRestFn(
      `sync_jobs?team_id=eq.${encodeURIComponent(cleanTeamId)}&job_type=eq.STATUS_SHEET_SYNC&order=created_at.desc&limit=1&select=id`
    );
    if (Array.isArray(jobs) && jobs[0]?.id) syncJobId = jobs[0].id;
  } catch {}

  await dispatchGasFn({
    action: 'team_status_sync',
    teamId: cleanTeamId,
    jobType: 'STATUS_SHEET_SYNC',
    syncJobId,
    payload: {
      teamId: cleanTeamId,
      isShortlisted: true,
      isPaidVerified: false,
      utrNumber: cleanUtr,
      round1Status: 'pending'
    },
    inlineRetries: 0
  }).catch(() => {});

  return {
    status: 200,
    body: {
      success: true,
      drive_file_id: driveFile.fileId,
      message: payRes.message
    }
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed.' });
  }

  try {
    const contentType = String(req.headers['content-type'] || '').toLowerCase();

    // Unified Paid Registration Submission (JSON + base64 screenshot under 2 MB)
    if (contentType.includes('application/json')) {
      const body = await readJsonBody(req, MAX_JSON_PAYLOAD_BYTES);
      const buffer = decodeBase64Screenshot(body?.screenshot_base64 || body?.payment_screenshot_url);
      const out = await handleUnifiedPaidRegistration({
        draft: body?.draft,
        utrNumber: body?.utr_number,
        reservationToken: body?.reservation_token || null,
        idempotencyKey: body?.idempotency_key || null,
        consentAccepted: Boolean(body?.consent_accepted),
        buffer,
        receiptSha256: body?.receipt_sha256 || '',
        reconciliationOnly: Boolean(body?.reconciliation_only),
        clientIp: extractClientIp(req)
      });
      return res.status(out.status).json(out.body);
    }

    // Legacy Binary Upload Path (Team ID + Passcode recovery)
    const teamId = String(req.headers['x-team-id'] || '').trim().toUpperCase();
    const passcode = String(req.headers['x-passcode'] || '').trim().toUpperCase();
    const utrNumber = String(req.headers['x-utr-number'] || '').trim();
    const receiptSha256 = String(req.headers['x-receipt-sha256'] || '').trim();
    const buffer = await readBinaryBody(req, MAX_RECEIPT_BYTES);

    const out = await handleReceiptUpload({ teamId, passcode, utrNumber, buffer, receiptSha256 });
    return res.status(out.status).json(out.body);
  } catch (err) {
    console.error('[api/round2/upload-receipt] error:', err);
    const status = err.status || 500;
    const isClientSafe = status === 400 || status === 403 || status === 413;
    return res.status(status).json({
      success: false,
      code: err.code || null,
      error: status === 413
        ? 'Payment screenshot exceeds the 2 MB limit.'
        : isClientSafe
          ? err.message
          : 'Unable to complete payment submission right now. Your draft is preserved - please retry.'
    });
  }
}
