// ==============================================================================
// VELTRAXX 2.0 · CLIENT SERVICE & RPC CONTRACT HANDLERS
// Connects to Supabase database functions with atomic-grade server verification.
// Compliant with docs/specs/VELTRAXX_2.0_UI_AND_CONTENT_SPEC.md (Patches 1 to 5).
// When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are provided and VITE_USE_MOCK !== 'true',
// all operations run directly against the live Supabase database via REST/RPC.
// If offline or during local testing with mock enabled, falls back safely to development mock.
// ==============================================================================

import {
  supabase,
  isSupabaseConfigured,
  AUTHORIZED_COORDINATOR_EMAILS,
  isPreviewWriteBlocked,
  getPreviewProtectionError
} from './supabaseClient.js';
import { getLiveEventState } from './publicApi.js';
import { normalizeIndianPhone } from '../data/academics.js';
import { eventConfig } from '../config/eventConfig.js';
export { getLiveEventState };

function assertWritableEnvironment(actionLabel = 'Mutation') {
  if (isPreviewWriteBlocked()) {
    throw new Error(getPreviewProtectionError(actionLabel));
  }
}

const SUPABASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || 'https://krkiwilhwppqauyhwlcw.supabase.co';
const SUPABASE_ANON_KEY = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || 'sb_publishable_mxOTG_ykJt2RHXdJ7HOhZw_9i9s8SFu';
const IS_MOCK_ENV = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK === 'true') || !SUPABASE_URL || !SUPABASE_ANON_KEY;

const REGISTERED_TEAMS_KEY = 'veltraxx_registered_teams';
const EVENT_STATE_KEY = 'veltraxx_event_state';
const CHECKOUT_HOLDS_KEY = 'veltraxx_mock_checkout_holds';
const RECONCILIATIONS_KEY = 'veltraxx_mock_reconciliations';

function getMockReconciliations() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(RECONCILIATIONS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveMockReconciliations(rows) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(RECONCILIATIONS_KEY, JSON.stringify(rows));
    }
  } catch {}
}

function isTrackProblemPairValid(trackId, problemCode) {
  const track = eventConfig.tracks.find((t) => t.id === trackId);
  if (!track) return false;
  return Boolean(track.problems?.some((p) => p.code === problemCode));
}

function getMockCheckoutHolds() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(CHECKOUT_HOLDS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    return Array.isArray(list) ? list.filter((h) => h && h.expires_at && new Date(h.expires_at).getTime() > now) : [];
  } catch {
    return [];
  }
}

function saveMockCheckoutHolds(holds) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CHECKOUT_HOLDS_KEY, JSON.stringify(holds));
    }
  } catch {}
}

function fileOrBlobToDataUrl(fileOrBlob) {
  return new Promise((resolve, reject) => {
    if (!fileOrBlob) return resolve('');
    if (typeof FileReader !== 'undefined') {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed reading payment screenshot file.'));
      reader.readAsDataURL(fileOrBlob);
      return;
    }
    Promise.resolve(fileOrBlob.arrayBuffer?.())
      .then((buf) => {
        if (!buf) return resolve('');
        const mime = fileOrBlob.type || 'image/png';
        resolve(`data:${mime};base64,${Buffer.from(buf).toString('base64')}`);
      })
      .catch(reject);
  });
}

// ==============================================================================
// ACADEMIC TIER CALCULATION UTILITY (R1 ANTI-EXPLOIT SENIORITY ENGINE)
// - tier_a (TIER A: JUNIOR UG DIVISION): All members are 1st or 2nd Year UG.
// - tier_b (TIER B: SENIOR & RESEARCH DIVISION): Any single member is 3rd Year UG,
//   4th Year UG, 5th Year, PG, Research Scholar, or Working Professional.
// ==============================================================================
export function computeAcademicTier(members = []) {
  if (!Array.isArray(members) || members.length === 0) return 'tier_a';

  const isSenior = (m) => {
    const level = (m.level || '').toLowerCase().trim();
    const year = (m.year_of_study || '').toLowerCase().trim();

    // Check senior academic levels
    if (
      level.includes('pg') ||
      level.includes('post') ||
      level.includes('research') ||
      level.includes('working') ||
      level.includes('professional') ||
      level.includes('phd') ||
      level.includes('master')
    ) {
      return true;
    }

    // Check senior years of study
    if (
      year.startsWith('3') ||
      year.startsWith('4') ||
      year.startsWith('5') ||
      year.includes('final') ||
      year.includes('passed')
    ) {
      return true;
    }

    return false;
  };

  const hasSenior = members.some(isSenior);
  return hasSenior ? 'tier_b' : 'tier_a';
}

function normalizeEmail(email) {
  return (email || '').trim().toLowerCase();
}

function normalizePhone(phone) {
  return normalizeIndianPhone(phone);
}

// Seed teams loaded dynamically ONLY in Mock mode (src/data/mockTeams.js)
async function getSeedTeams() {
  const { SEED_TRACKER_TEAMS } = await import('../data/mockTeams.js');
  return SEED_TRACKER_TEAMS;
}

async function getStoredTeams() {
  const seedTeams = await getSeedTeams();
  try {
    if (typeof localStorage === 'undefined') return seedTeams;
    const raw = localStorage.getItem(REGISTERED_TEAMS_KEY);
    if (!raw) {
      localStorage.setItem(REGISTERED_TEAMS_KEY, JSON.stringify(seedTeams));
      return seedTeams;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : seedTeams;
  } catch {
    return seedTeams;
  }
}

function saveStoredTeams(teams) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(REGISTERED_TEAMS_KEY, JSON.stringify(teams));
    }
  } catch (err) {
    console.error("Failed to persist registered teams to localStorage:", err);
  }
}

/**
 * Reset local storage back to seed baseline (useful for test resets)
 */
export async function resetMockStorage() {
  const seedTeams = await getSeedTeams();
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(REGISTERED_TEAMS_KEY, JSON.stringify(seedTeams));
  }
  return seedTeams;
}



export async function getWindowStatus() {
  if (!IS_MOCK_ENV) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_window_status`, {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        body: '{}'
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[WindowStatus] Live fetch notice:', err);
    }
  }
  const stored = await getStoredTeams();
  const holds = getMockCheckoutHolds();
  const liveState = await getLiveEventState();
  const maxCap = Number(liveState?.max_teams_cap || 60);
  const feePerMember = Number(liveState?.round2_fee_per_member ?? 500);
  const claimed = stored.filter(t => t.round1_status !== 'rejected').length + holds.length;
  return {
    registration_open: liveState?.registration_open ?? true,
    payment_open: liveState?.payment_open ?? true,
    registration_deadline: '2026-12-12T23:59:59+05:30',
    max_teams_cap: maxCap,
    fee_per_member: feePerMember,
    round2_fee_per_member: feePerMember,
    payment_reservation_minutes: 5,
    claimed_teams: claimed,
    seats_remaining: Math.max(0, maxCap - claimed),
    is_full: claimed >= maxCap,
    ppt_open: false,
    ppt_window_end: '2026-12-12T23:59:59+05:30',
    ppt_grace_minutes: 0
  };
}

/**
 * Step 1: Reserve temporary internal checkout slot (validates 3-member roster & capacity).
 * Does NOT create a completed team registration or Team ID.
 */
export async function reserveCheckoutSlot(payload) {
  assertWritableEnvironment('Checkout seat reservation');
  const { team_name, track_id, problem_code, team_size, members, reservation_token, idempotency_key } = payload || {};

  const parsedSize = parseInt(team_size, 10);
  if (parsedSize !== 3) {
    throw new Error("Team size must be strictly 3 members (1 Team Leader and 2 Team Members).");
  }
  if (!Array.isArray(members) || members.length !== 3) {
    throw new Error("Exactly 3 team members (1 Leader + 2 Members) are required.");
  }
  if (!isTrackProblemPairValid(track_id, problem_code)) {
    throw new Error("Invalid Track and Problem Statement combination. Please select a valid matching track and challenge code.");
  }

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        team_name,
        track_id,
        problem_code,
        team_size: parsedSize,
        members,
        reservation_token: reservation_token || null,
        idempotency_key: idempotency_key || null
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false || !data?.reservation_token) {
      throw new Error(data?.error || "Unable to verify capacity and proceed to payment. Please retry.");
    }
    return data;
  }

  // Development Mock Seat Hold (does NOT append to REGISTERED_TEAMS_KEY)
  await new Promise(r => setTimeout(r, 300));
  if (!team_name || team_name.trim().length < 3) {
    throw new Error("Team name must be at least 3 characters.");
  }

  const liveState = await getLiveEventState();
  if (liveState?.registration_open === false || liveState?.payment_open === false) {
    throw new Error("Registrations or online payments are currently closed by the organizing committee.");
  }
  const maxCap = Number(liveState?.max_teams_cap || 60);

  const stored = await getStoredTeams();
  const seenEmails = new Set();
  const seenPhones = new Set();

  for (const m of members) {
    const memberName = m.full_name || m.name || 'Participant';
    const email = normalizeEmail(m.email);
    const phone = normalizePhone(m.phone);
    if (!email) throw new Error(`Email address is required for "${memberName}".`);
    if (seenEmails.has(email)) throw new Error(`Duplicate email address "${email}" entered within the team roster.`);
    seenEmails.add(email);
    if (phone.length < 10) throw new Error(`Valid 10-digit mobile number is required for "${memberName}".`);
    if (seenPhones.has(phone)) throw new Error(`Duplicate phone number "${phone}" entered within the team roster.`);
    seenPhones.add(phone);
  }

  for (const m of members) {
    const memberName = m.full_name || m.name || 'Participant';
    const email = normalizeEmail(m.email);
    const phone = normalizePhone(m.phone);
    for (const team of stored) {
      if (team.round1_status === 'rejected') continue;
      if (Array.isArray(team.members) && team.members.some(ex => normalizeEmail(ex.email) === email || normalizePhone(ex.phone) === phone)) {
        throw new Error(`Member "${memberName}" (${email}) is already registered with Team ${team.team_id} ("${team.team_name}").`);
      }
    }
  }

  const allActiveHolds = getMockCheckoutHolds();
  const matchedExistingHold = allActiveHolds.find(
    (h) => (idempotency_key && h.idempotency_key === idempotency_key) || (reservation_token && h.reservation_token === reservation_token)
  );
  const existingHolds = allActiveHolds.filter(
    (h) => h.reservation_token !== reservation_token && (!idempotency_key || h.idempotency_key !== idempotency_key)
  );
  const activeTeamsCount = stored.filter(t => t.round1_status !== 'rejected').length;
  if (activeTeamsCount + existingHolds.length >= maxCap) {
    throw new Error(`Maximum arena capacity (${maxCap} teams / ${maxCap * 3} participants) is currently full or reserved in active checkouts.`);
  }

  const newToken = matchedExistingHold?.reservation_token || reservation_token || `HOLD-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const computedTier = computeAcademicTier(members);
  const feePerMember = Number(matchedExistingHold?.fee_per_member ?? liveState?.round2_fee_per_member ?? 500);
  const totalFee = 3 * feePerMember;

  saveMockCheckoutHolds([
    {
      reservation_token: newToken,
      idempotency_key: idempotency_key || null,
      expires_at: expiresAt,
      fee_per_member: feePerMember,
      total_fee: totalFee,
      emails: Array.from(seenEmails),
      phones: Array.from(seenPhones)
    },
    ...existingHolds
  ]);

  return {
    success: true,
    reservation_token: newToken,
    idempotency_key: idempotency_key || null,
    payment_deadline: expiresAt,
    expires_at: expiresAt,
    academic_tier: computedTier,
    fee_per_member: feePerMember,
    total_fee: totalFee,
    payment_open: liveState?.payment_open ?? true,
    claimed_teams: activeTeamsCount + existingHolds.length + 1,
    max_teams: maxCap
  };
}

/**
 * Step 3: Atomically Complete Registration WITH Mandatory Payment Evidence (UTR + Screenshot).
 * Idempotent by `idempotency_key` so retries never duplicate teams or lose payment evidence.
 */
export async function completeUnifiedRegistration({
  draft,
  utr_number,
  reservation_token = null,
  idempotency_key = null,
  consent_accepted = false,
  screenshotFile = null,
  payment_screenshot_url = '',
  receipt_sha256 = '',
  reconciliation_only = false
}) {
  assertWritableEnvironment('Unified paid team registration');

  if (consent_accepted !== true) {
    throw new Error("Mandatory policy consent is required before completing registration.");
  }
  const cleanUtr = String(utr_number || '').trim();
  if (!/^[0-9]{12}$/.test(cleanUtr)) {
    throw new Error("Enter an exact 12-digit numeric UPI Transaction Reference (UTR).");
  }
  if (!screenshotFile && !payment_screenshot_url) {
    throw new Error("Please upload your UPI payment confirmation screenshot.");
  }

  const parsedSize = parseInt(draft?.team_size, 10);
  if (parsedSize !== 3 || !Array.isArray(draft?.members) || draft.members.length !== 3) {
    throw new Error("Strictly 3 members (1 Team Leader and 2 Team Members) are required.");
  }
  if (!isTrackProblemPairValid(draft?.track_id, draft?.problem_code)) {
    throw new Error("Invalid Track and Problem Statement combination.");
  }

  let screenshotBase64 = payment_screenshot_url || '';
  if (!screenshotBase64.startsWith('data:image/') && (screenshotFile instanceof File || screenshotFile instanceof Blob)) {
    screenshotBase64 = await fileOrBlobToDataUrl(screenshotFile);
  }

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/round2/upload-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'unified_complete',
        draft,
        utr_number: cleanUtr,
        reservation_token,
        idempotency_key,
        consent_accepted: true,
        screenshot_base64: screenshotBase64,
        receipt_sha256: receipt_sha256 || '',
        reconciliation_only: Boolean(reconciliation_only)
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false || (!data?.team_id && !data?.reconciliation_logged)) {
      const err = new Error(data?.error || "Unable to complete registration. Your draft is preserved - please retry.");
      err.code = data?.code || '';
      throw err;
    }
    return data;
  }

  // Mock Unified Completion
  await new Promise(r => setTimeout(r, 350));
  const stored = await getStoredTeams();
  const mockRecs = getMockReconciliations();

  if (idempotency_key) {
    const replay = stored.find(t => t.idempotency_key === idempotency_key);
    if (replay) {
      return {
        success: true,
        idempotent_replay: true,
        team_id: replay.team_id,
        team_name: replay.team_name,
        track_id: replay.track_id,
        problem_code: replay.problem_code,
        academic_tier: replay.academic_tier,
        fee_per_member: replay.fee_per_member || 500,
        total_fee: replay.total_fee || 1500,
        payment_token: replay.secret_passcode,
        utr_number: replay.utr_number,
        receipt_sha256: replay.receipt_sha256 || receipt_sha256 || '',
        payment_status: 'PENDING_VERIFICATION',
        message: "Registration submitted successfully!\nYour payment evidence has been received and is awaiting verification by the organizing committee. You will receive an official confirmation email once your payment is verified."
      };
    }
    const recReplay = mockRecs.find(r => r.idempotency_key === idempotency_key);
    if (recReplay) {
      return {
        ...recReplay,
        idempotent_replay: true
      };
    }
  }

  const dupUtr = stored.find(t => t.round1_status !== 'rejected' && t.utr_number === cleanUtr);
  if (dupUtr) {
    throw new Error(`Duplicate transaction reference: UTR ${cleanUtr} is already linked to Team ${dupUtr.team_id}.`);
  }

  const liveState = await getLiveEventState();
  const maxCap = Number(liveState?.max_teams_cap || 60);
  const allHoldsRaw = (() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CHECKOUT_HOLDS_KEY) : null;
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  })();
  const matchedHold = Array.isArray(allHoldsRaw)
    ? allHoldsRaw.find(h => (reservation_token && h.reservation_token === reservation_token) || (idempotency_key && h.idempotency_key === idempotency_key))
    : null;
  const activeFee = Number(draft?.fee_per_member ?? matchedHold?.fee_per_member ?? liveState?.round2_fee_per_member ?? 500);
  const totalFee = 3 * activeFee;

  const isWindowClosed = liveState?.registration_open === false || liveState?.payment_open === false;
  const isHoldExpired = Boolean(matchedHold?.expires_at && new Date(matchedHold.expires_at).getTime() <= Date.now());
  const otherHolds = getMockCheckoutHolds().filter(h => h.reservation_token !== reservation_token);
  const activeCount = stored.filter(t => t.round1_status !== 'rejected').length;
  const isFull = activeCount + otherHolds.length >= maxCap;

  if (reconciliation_only || isWindowClosed || isHoldExpired || isFull) {
    if (!reconciliation_only && isFull) {
      const err = new Error(`All ${maxCap} team seats have been claimed. Use reconciliation mode below if you already transferred payment for UTR (${cleanUtr}).`);
      err.code = 'EXPIRED_WITH_UTR';
      throw err;
    }
    if (!reconciliation_only && (isWindowClosed || isHoldExpired)) {
      const err = new Error(`Your checkout hold elapsed or payments closed. Use reconciliation mode if you already completed transfer for UTR (${cleanUtr}).`);
      err.code = 'EXPIRED_WITH_UTR';
      throw err;
    }
    const recRecord = {
      success: true,
      code: 'EXPIRED_WITH_UTR',
      reconciliation_logged: true,
      seat_confirmed: false,
      is_paid_verified: false,
      idempotency_key: idempotency_key || null,
      team_id: null,
      team_name: draft.team_name.trim(),
      track_id: draft.track_id,
      problem_code: draft.problem_code,
      fee_per_member: activeFee,
      total_fee: totalFee,
      utr_number: cleanUtr,
      receipt_sha256: receipt_sha256 || '',
      payment_screenshot_url: screenshotBase64 || '/images/trophy-transparent.webp',
      payment_status: 'PENDING_RECONCILIATION',
      logged_at: new Date().toISOString(),
      message: `Payment evidence for UTR ${cleanUtr} has been logged for coordinator reconciliation. A team seat was NOT auto-confirmed because checkout closed or your hold expired.`
    };
    saveMockReconciliations([recRecord, ...mockRecs]);
    return recRecord;
  }

  for (const m of draft.members) {
    const email = normalizeEmail(m.email);
    const phone = normalizePhone(m.phone);
    for (const team of stored) {
      if (team.round1_status === 'rejected') continue;
      if (Array.isArray(team.members) && team.members.some(ex => normalizeEmail(ex.email) === email || normalizePhone(ex.phone) === phone)) {
        throw new Error(`Member "${m.full_name || m.name || 'Participant'}" (${email}) is already registered with Team ${team.team_id}.`);
      }
    }
  }

  const computedTier = computeAcademicTier(draft.members);
  const maxExistingNum = stored.reduce((max, t) => {
    const match = String(t.team_id || '').match(/(\d+)$/);
    return match ? Math.max(max, parseInt(match[1], 10)) : max;
  }, 0);
  const newTeamId = `VTX2-${String(maxExistingNum + 1).padStart(3, '0')}`;
  const newPasscode = Math.random().toString(36).substring(2, 8).toUpperCase();

  const newTeam = {
    team_id: newTeamId,
    team_name: draft.team_name.trim(),
    track_id: draft.track_id,
    problem_code: draft.problem_code,
    academic_tier: computedTier,
    team_size: 3,
    fee_per_member: activeFee,
    total_fee: totalFee,
    round1_status: 'pending',
    is_shortlisted: true,
    shortlisted_at: new Date().toISOString(),
    payment_deadline: null,
    secret_passcode: newPasscode,
    ppt_pdf_drive_url: null,
    utr_number: cleanUtr,
    payment_screenshot_url: screenshotBase64 || '/images/trophy-transparent.webp',
    receipt_sha256: receipt_sha256 || '',
    is_paid_verified: false,
    idempotency_key: idempotency_key || null,
    created_at: new Date().toISOString(),
    members: draft.members.map((m, idx) => ({
      role: m.role || (idx === 0 ? 'leader' : `member_${idx + 1}`),
      full_name: m.full_name || m.name || 'Participant',
      email: normalizeEmail(m.email),
      phone: normalizePhone(m.phone),
      gender: m.gender || 'Not specified',
      college_name: m.college_name || '',
      college_city: m.college_city || '',
      college_state: m.college_state || '',
      degree: m.degree || '',
      department: m.department || '',
      year_of_study: m.year_of_study || '',
      level: m.level || 'UG',
      roll_no: m.roll_no || '',
      organisation: m.organisation || '',
      designation: m.designation || ''
    }))
  };

  saveStoredTeams([newTeam, ...stored]);
  saveMockCheckoutHolds(otherHolds);

  return {
    success: true,
    idempotent_replay: false,
    team_id: newTeamId,
    team_name: newTeam.team_name,
    track_id: newTeam.track_id,
    problem_code: newTeam.problem_code,
    academic_tier: computedTier,
    fee_per_member: activeFee,
    total_fee: totalFee,
    payment_token: newPasscode,
    utr_number: cleanUtr,
    receipt_sha256: receipt_sha256 || '',
    payment_status: 'PENDING_VERIFICATION',
    message: "Registration submitted successfully!\nYour payment evidence has been received and is awaiting verification by the organizing committee. You will receive an official confirmation email once your payment is verified."
  };
}

export const registerFreeTeam = reserveCheckoutSlot;
export const registerTeam = reserveCheckoutSlot;

/**
 * Privacy-Preserving Team ID Recovery (Requires BOTH Email AND 10-digit Phone)
 */
export async function recoverTeamIdentity({ email, phone }) {
  const cleanEmail = normalizeEmail(email);
  const cleanPhone = normalizePhone(phone);
  if (!cleanEmail || cleanPhone.length < 10) {
    throw new Error("Please enter both your registered email and 10-digit WhatsApp phone number.");
  }

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/team/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'id', email: cleanEmail, phone: cleanPhone })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || "No active team found matching both that email and phone number.");
    }
    return data;
  }

  await new Promise(r => setTimeout(r, 200));
  const stored = await getStoredTeams();
  const match = stored.find(t =>
    t.round1_status !== 'rejected' &&
    Array.isArray(t.members) &&
    t.members.some(m => normalizeEmail(m.email) === cleanEmail && normalizePhone(m.phone) === cleanPhone)
  );
  if (!match) throw new Error("No active team found matching both that email and phone number.");
  const feePerMember = Number(match.fee_per_member ?? 500);
  const totalFee = Number(match.total_fee ?? ((match.team_size || 3) * feePerMember));
  const hasActiveGrant = Boolean(match.payment_deadline && new Date(match.payment_deadline).getTime() > Date.now());
  const isLegacyEligible = !match.idempotency_key || hasActiveGrant;
  return {
    success: true,
    team_id: match.team_id,
    team_name: match.team_name,
    track_id: match.track_id,
    problem_code: match.problem_code,
    team_size: match.team_size || 3,
    fee_per_member: feePerMember,
    total_fee: totalFee,
    payment_token: isLegacyEligible ? match.secret_passcode : null,
    is_legacy_eligible: isLegacyEligible,
    payment_deadline: match.payment_deadline || null,
    is_paid_verified: !!match.is_paid_verified,
    utr_number: match.utr_number || null,
    submitted_utr: match.utr_number || null,
    round1_status: match.round1_status || 'pending',
    has_submitted: !!match.ppt_pdf_drive_url,
    current_version: match.ppt_current_version || (match.ppt_pdf_drive_url ? 1 : 0),
    receipt_id: match.ppt_receipt_id || null
  };
}

/**
 * Privacy-Preserving Passcode Reset (Dispatched strictly to Leader Email)
 */
export async function recoverTeamPasscode({ team_id, email, phone }) {
  assertWritableEnvironment('Passcode reset');
  const cleanId = (team_id || '').trim().toUpperCase();
  const cleanEmail = normalizeEmail(email);
  const cleanPhone = normalizePhone(phone);
  if (!cleanId || !cleanEmail || cleanPhone.length < 10) {
    throw new Error("Team ID, Leader Email, and 10-digit Leader Phone are all required.");
  }

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/team/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'passcode', team_id: cleanId, email: cleanEmail, phone: cleanPhone })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || "Unable to verify Team Leader details for passcode reset.");
    }
    return data;
  }

  await new Promise(r => setTimeout(r, 200));
  return {
    success: true,
    message: "In live mode, a new Team Passcode is emailed strictly to the verified Team Leader."
  };
}

/**
 * Verify existing PPT submission receipt & window status
 */
export async function verifyTeamSubmissionStatus({ team_id, passcode }) {
  const cleanId = (team_id || '').trim().toUpperCase();
  const cleanPass = (passcode || '').trim().toUpperCase();
  if (!cleanId || !cleanPass) {
    throw new Error("Team ID and Team Passcode are required.");
  }

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/ppt/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team_id: cleanId, passcode: cleanPass })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || "Incorrect Team ID or team passcode.");
    }
    return data;
  }

  await new Promise(r => setTimeout(r, 200));
  const stored = await getStoredTeams();
  const team = stored.find(t => t.team_id.toUpperCase() === cleanId && (t.secret_passcode || '').toUpperCase() === cleanPass);
  if (!team) throw new Error("Incorrect Team ID or team passcode.");
  return {
    success: true,
    team_id: team.team_id,
    team_name: team.team_name,
    track_id: team.track_id,
    problem_code: team.problem_code,
    has_confirmed_submission: Boolean(team.ppt_pdf_drive_url),
    receipt: team.ppt_pdf_drive_url ? {
      receipt_id: team.ppt_receipt_id || `${team.team_id}-V1-MOCK`,
      team_id: team.team_id,
      team_name: team.team_name,
      version: team.ppt_current_version || 1,
      file_name: team.ppt_file_name || 'blueprint.pdf',
      page_count: team.ppt_page_count || 6,
      submitted_at: team.ppt_submitted_at || new Date().toISOString(),
      status: 'CONFIRMED'
    } : null,
    window: { ppt_open: true }
  };
}

/**
 * Secure Two-Phase Idempotent PPT Upload with Bounded Exponential Backoff & Jitter
 * Never returns fake confirmation if Drive upload or DB persistence fails.
 */
export async function submitRound1PptWithRetries({
  team_id,
  passcode,
  file,
  pdfMeta,
  idempotencyKey,
  onProgress
}) {
  assertWritableEnvironment('PPT submission');
  const cleanId = (team_id || '').trim().toUpperCase();
  const cleanPass = (passcode || '').trim().toUpperCase();

  if (IS_MOCK_ENV) {
    onProgress?.('Verifying credentials (mock)...');
    await new Promise(r => setTimeout(r, 350));
    const stored = await getStoredTeams();
    const team = stored.find(t => t.team_id.toUpperCase() === cleanId);
    if (!team) throw new Error("Incorrect Team ID or team passcode.");
    const nextVer = (team.ppt_current_version || 0) + 1;
    const receiptId = `${cleanId}-V${nextVer}-MOCK`;
    team.ppt_pdf_drive_url = `mock://drive/${cleanId}/v${nextVer}`;
    team.ppt_current_version = nextVer;
    team.ppt_receipt_id = receiptId;
    team.ppt_file_name = file.name;
    team.ppt_page_count = pdfMeta.pageCount;
    team.ppt_submitted_at = new Date().toISOString();
    team.extracted_slide_text = pdfMeta.extractedText;
    saveStoredTeams([...stored]);
    return {
      success: true,
      receipt: {
        receipt_id: receiptId,
        team_id: cleanId,
        team_name: team.team_name,
        version: nextVer,
        file_name: file.name,
        file_size_bytes: file.size,
        page_count: pdfMeta.pageCount,
        submitted_at: team.ppt_submitted_at,
        status: 'CONFIRMED'
      }
    };
  }

  const key = idempotencyKey || `${cleanId}_${pdfMeta.sha256}_${Date.now()}`;
  const maxAttempts = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      onProgress?.(attempt === 1 ? 'Verifying credentials & submission window...' : `Retrying upload (attempt ${attempt} of ${maxAttempts})...`);

      const initRes = await fetch('/api/ppt/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: cleanId,
          passcode: cleanPass,
          file_name: file.name,
          file_size: file.size,
          file_sha256: pdfMeta.sha256,
          page_count: pdfMeta.pageCount,
          extracted_text: pdfMeta.extractedText,
          idempotency_key: key
        })
      });

      const initData = await initRes.json().catch(() => ({}));
      if (!initRes.ok || initData?.success === false) {
        const err = new Error(initData?.error || 'Could not initiate submission.');
        err.status = initRes.status;
        err.retryable = initRes.status === 429 || initRes.status >= 500;
        throw err;
      }

      if (initData.already_confirmed && initData.receipt) {
        return { success: true, receipt: initData.receipt };
      }

      onProgress?.('Uploading PDF securely to Google Drive & confirming database record...');

      const uploadRes = await fetch('/api/ppt/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'x-attempt-id': initData.attempt_id,
          'x-attempt-token': initData.attempt_token,
          'x-team-id': cleanId
        },
        body: file
      });

      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok || uploadData?.success === false) {
        const err = new Error(uploadData?.error || 'Upload interrupted. Your previous submission remains safe.');
        err.status = uploadRes.status;
        err.retryable = uploadRes.status === 429 || uploadRes.status >= 500;
        throw err;
      }

      return uploadData;
    } catch (err) {
      lastError = err;
      const isNetworkErr = err?.name === 'TypeError' || err?.retryable;
      if (!isNetworkErr || attempt >= maxAttempts) {
        throw err;
      }
      const baseMs = 500 * Math.pow(2, attempt - 1);
      const jitterMs = Math.floor(Math.random() * 600);
      onProgress?.(`Upload service busy or interrupted. Retrying automatically in ${Math.ceil((baseMs + jitterMs) / 1000)}s...`);
      await new Promise(r => setTimeout(r, baseMs + jitterMs));
    }
  }

  throw lastError || new Error('Upload interrupted. Your previous submission remains safe.');
}

/**
 * Verify Round 2 Gatekeeper Passcode (RPC 4: verify_round2_gatekeeper)
 * Checks secret passcode, verifies shortlisted status, enforces 36-hour payment deadline,
 * and returns dynamic pricing with deadlines.
 */
export async function verifyRound2Gatekeeper(teamId, passcode) {
  const cleanTeamId = (teamId || '').trim().toUpperCase();
  const cleanPasscode = (passcode || '').trim().toUpperCase();

  if (!IS_MOCK_ENV) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/verify_round2_gatekeeper`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_team_id: cleanTeamId,
        p_passcode: cleanPasscode
      })
    });

    if (!res.ok) {
      return { valid: false, is_expired: false, error: "Authentication failed or server error." };
    }
    return await res.json();
  }

  // Development Mock Gatekeeper
  await new Promise(r => setTimeout(r, 300));
  const stored = await getStoredTeams();

  const team = stored.find(t =>
    t.team_id.toUpperCase() === cleanTeamId &&
    (t.secret_passcode || '').toUpperCase() === cleanPasscode &&
    t.round1_status !== 'rejected'
  );

  if (!team) {
    return {
      valid: false,
      is_expired: false,
      error: "ACCESS DENIED: Invalid Team ID / resume token, or team registration is cancelled."
    };
  }

  const hasActiveGrant = Boolean(team.payment_deadline && new Date(team.payment_deadline).getTime() > Date.now());
  const isLegacyEligible = !team.idempotency_key || hasActiveGrant;
  if (!isLegacyEligible) {
    return {
      valid: false,
      is_expired: false,
      is_legacy_eligible: false,
      error: `Team ${team.team_id} registered via unified online checkout and is not eligible for legacy recovery. Check your email or contact vlsireseachlab@siet.ac.in.`
    };
  }

  const liveState = await getLiveEventState();
  const maxCap = Number(liveState?.max_teams_cap || 60);
  const activeTeamsCount = stored.filter(t => t.round1_status !== 'rejected').length;
  // Reservation check when payment has not yet been uploaded
  if (
    team.payment_deadline &&
    new Date() > new Date(team.payment_deadline) &&
    !team.is_paid_verified &&
    !team.utr_number &&
    activeTeamsCount >= maxCap
  ) {
    return {
      valid: false,
      is_expired: true,
      error: `SEAT RESERVATION EXPIRED: The reservation deadline for Team ${team.team_id} lapsed and maximum ${maxCap}-team capacity is currently filled. Contact vlsireseachlab@siet.ac.in if you already paid.`
    };
  }

  const feePerHead = Number(team.fee_per_member ?? liveState?.round2_fee_per_member ?? 500);
  const totalFee = Number(team.total_fee ?? ((team.team_size || 3) * feePerHead));

  return {
    valid: true,
    is_legacy_eligible: true,
    team_id: team.team_id,
    team_name: team.team_name,
    team_size: team.team_size,
    fee_per_member: feePerHead,
    total_fee: totalFee,
    is_paid_verified: !!team.is_paid_verified,
    submitted_utr: team.utr_number || null,
    shortlisted_at: team.shortlisted_at || null,
    payment_deadline: team.payment_deadline || null
  };
}

/**
 * Submit Round 2 Payment Proof (RPC 5: submit_round2_payment)
 */
export async function submitRound2Payment(payload) {
  assertWritableEnvironment('Round 2 payment confirmation');
  const {
    team_id,
    passcode,
    secret_passcode,
    utr_number,
    screenshotFile,
    screenshot_url,
    payment_screenshot_url,
    receipt_sha256 = '',
    reconciliation_only = false
  } = payload;
  const pCode = (passcode || secret_passcode || '').trim().toUpperCase();
  const sUrl = (screenshot_url || payment_screenshot_url || '').trim();

  if (!IS_MOCK_ENV) {
    // Preferred path: upload raw binary image directly to Google Drive via /api/round2/upload-receipt
    if (screenshotFile instanceof File || screenshotFile instanceof Blob) {
      const res = await fetch('/api/round2/upload-receipt', {
        method: 'POST',
        headers: {
          'Content-Type': screenshotFile.type || 'image/png',
          'x-team-id': (team_id || '').trim().toUpperCase(),
          'x-passcode': pCode,
          'x-utr-number': String(utr_number || '').trim(),
          'x-receipt-sha256': String(receipt_sha256 || '').trim(),
          'x-reconciliation-only': reconciliation_only ? 'true' : 'false'
        },
        body: screenshotFile
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) {
        const err = new Error(data?.error || 'Failed to upload payment receipt.');
        err.code = data?.code || '';
        throw err;
      }
      return data;
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_round2_payment`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_team_id: team_id,
        p_passcode: pCode,
        p_utr_number: utr_number,
        p_screenshot_url: sUrl
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to commit payment confirmation.");
    }
    const data = await res.json();
    if (data && data.success === false) {
      throw new Error(data.error || "Payment submission failed.");
    }
    return data;
  }

  // Mock Payment
  await new Promise(r => setTimeout(r, 350));
  const stored = await getStoredTeams();
  const team = stored.find(t => t.team_id.toUpperCase() === (team_id || '').trim().toUpperCase());
  if (!team) throw new Error("Team not found.");
  if (team.is_paid_verified) {
    throw new Error(`Payment for Team ${team.team_id} has already been verified. Duplicate payment uploads are locked.`);
  }
  const cleanUtr = String(utr_number || '').trim();
  const duplicateTeam = stored.find(
    t => t.team_id !== team.team_id && t.round1_status !== 'rejected' && t.utr_number === cleanUtr
  );
  if (duplicateTeam) {
    throw new Error(`DUPLICATE UTR: Transaction reference ${cleanUtr} is already linked to another active team (${duplicateTeam.team_id}).`);
  }

  if (reconciliation_only) {
    const mockRecs = getMockReconciliations();
    const recRecord = {
      success: true,
      code: 'EXPIRED_WITH_UTR',
      reconciliation_logged: true,
      seat_confirmed: false,
      is_paid_verified: false,
      team_id: team.team_id,
      team_name: team.team_name,
      utr_number: cleanUtr,
      receipt_sha256: receipt_sha256 || '',
      payment_status: 'PENDING_RECONCILIATION',
      logged_at: new Date().toISOString(),
      message: `Payment evidence for UTR ${cleanUtr} has been logged for coordinator reconciliation.`
    };
    saveMockReconciliations([recRecord, ...mockRecs]);
    return recRecord;
  }

  team.utr_number = cleanUtr;
  team.payment_screenshot_url = sUrl || (screenshotFile ? '/images/trophy-transparent.webp' : null);
  team.receipt_sha256 = receipt_sha256 || '';
  team.is_paid_verified = false;
  saveStoredTeams([...stored]);

  return {
    success: true,
    team_id: team.team_id,
    utr_number: cleanUtr,
    receipt_sha256: receipt_sha256 || '',
    payment_status: 'PENDING_VERIFICATION',
    message: "Payment evidence submitted successfully. Your participation will be confirmed after verification by the organizing team."
  };
}

/**
 * Public Capacity Helper (Maintains compatibility with Navbar)
 */
export async function getPublicCapacity() {
  if (!IS_MOCK_ENV) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_public_capacity`, {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        body: '{}'
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[Capacity] Offline fallback or fetch error:', err);
    }
  }

  const stored = await getStoredTeams();
  const holds = getMockCheckoutHolds();
  const liveState = await getLiveEventState();
  const maxCap = Number(liveState?.max_teams_cap || 60);
  const activeCount = stored.filter(t => t.round1_status !== 'rejected').length + holds.length;
  return {
    claimed_teams: activeCount,
    max_teams: maxCap,
    is_full: activeCount >= maxCap
  };
}

/**
 * Admin / Coordinator Login via Supabase Auth or Authorized Coordinator Directory
 */
export async function adminLogin({ email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) throw new Error("Email address is required.");
  if (!password) throw new Error("Password is required.");

  if (!AUTHORIZED_COORDINATOR_EMAILS.includes(cleanEmail)) {
    throw new Error("Access restricted strictly to authorized VELTRAXX coordinators.");
  }

  if (!IS_MOCK_ENV && isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: password
    });
    if (error) {
      throw new Error(error.message || "Invalid coordinator credentials.");
    }
    return {
      success: true,
      email: data.user.email,
      token: data.session.access_token
    };
  }

  await new Promise(r => setTimeout(r, 300));
  if (password.length < 6) {
    throw new Error("Invalid password. Must be at least 6 characters.");
  }

  return {
    success: true,
    email: cleanEmail,
    token: `vtx-coord-token-${btoa(cleanEmail)}`
  };
}

/**
 * Resolves a valid, auto-refreshed Supabase coordinator access token when live Supabase Auth is active.
 */
export async function getFreshCoordinatorToken(fallbackToken = '') {
  const cleanFallback = (fallbackToken || '').trim();
  if (!IS_MOCK_ENV && isSupabaseConfigured && supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      let session = sessionData?.session || null;
      const nowSec = Math.floor(Date.now() / 1000);
      if (session && session.expires_at && session.expires_at <= nowSec + 60) {
        const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
        if (!refreshErr && refreshed?.session?.access_token) {
          session = refreshed.session;
        }
      }
      if (session?.access_token) {
        try {
          if (typeof sessionStorage !== 'undefined') {
            const raw = sessionStorage.getItem('veltraxx_admin_auth_v2');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed.token !== session.access_token) {
                sessionStorage.setItem('veltraxx_admin_auth_v2', JSON.stringify({
                  ...parsed,
                  email: session.user?.email || parsed.email,
                  token: session.access_token
                }));
              }
            }
          }
        } catch {}
        return session.access_token;
      }
    } catch {}
  }

  if (!cleanFallback) {
    throw new Error("UNAUTHORIZED: Coordinator authorization token is required.");
  }
  return cleanFallback;
}

/**
 * Coordinator Roster (Fetch all teams with deadlines and secret passcodes)
 */
export async function getTrackerRoster(authToken, { skipTokenCheck = false } = {}) {
  const token = skipTokenCheck && authToken ? String(authToken).trim() : await getFreshCoordinatorToken(authToken);

  if (!IS_MOCK_ENV && isSupabaseConfigured && supabase) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_coordinator_roster`, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: '{}'
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error("UNAUTHORIZED: Session expired or invalid authorization.");
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to load live roster (HTTP ${res.status}).`);
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  }

  await new Promise(r => setTimeout(r, 250));
  if (!token.startsWith('vtx-coord-token-') && token.length < 10) {
    throw new Error("UNAUTHORIZED: Invalid coordinator authorization token.");
  }
  return await getStoredTeams();
}

/**
 * Admin Team Status Update RPC (Persists Shortlist/Waitlist/Reject decisions)
 */
export async function adminUpdateTeamStatus(authToken, teamId, status, isShortlisted) {
  assertWritableEnvironment('Coordinator status update');
  const token = await getFreshCoordinatorToken(authToken);
  const normalizedStatus = status === 'waitlist' ? 'waitlisted' : status;

  if (!IS_MOCK_ENV && isSupabaseConfigured && supabase) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_update_team_status`, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_team_id: teamId,
        p_status: normalizedStatus,
        p_is_shortlisted: isShortlisted
      })
    });

    if (res.status === 401 || res.status === 403) {
      throw new Error("UNAUTHORIZED: Session expired or unauthorized coordinator.");
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to update team status.");
    }
    const data = await res.json();
    if (data && data.success === false) {
      throw new Error(data.error || "Failed to update team status.");
    }
    return data;
  }

  // Mock Mode
  await new Promise(r => setTimeout(r, 200));
  if (!token.startsWith('vtx-coord-token-') && token.length < 10) {
    throw new Error("UNAUTHORIZED: Invalid coordinator authorization token.");
  }

  const stored = await getStoredTeams();
  const team = stored.find(t => t.team_id.toUpperCase() === teamId.toUpperCase());
  if (!team) throw new Error("Team not found.");

  const liveState = await getLiveEventState();
  const maxCap = Number(liveState?.max_teams_cap || 60);
  if (team.round1_status === 'rejected' && normalizedStatus !== 'rejected') {
    const activeCount = stored.filter(t => t.round1_status !== 'rejected').length;
    if (activeCount >= maxCap) {
      throw new Error(`Cannot restore rejected team: max ${maxCap}-team capacity is already filled.`);
    }
  }

  team.round1_status = normalizedStatus;
  team.is_shortlisted = isShortlisted;
  if (normalizedStatus === 'rejected') {
    team.is_paid_verified = false;
  }
  if (isShortlisted) {
    team.shortlisted_at = team.shortlisted_at || new Date().toISOString();
    team.payment_deadline = team.payment_deadline || new Date(Date.now() + 36 * 3600 * 1000).toISOString();
  } else {
    team.payment_deadline = null;
  }

  saveStoredTeams([...stored]);

  return {
    success: true,
    team_id: team.team_id,
    round1_status: normalizedStatus,
    is_shortlisted: isShortlisted,
    shortlisted_at: team.shortlisted_at,
    payment_deadline: team.payment_deadline
  };
}

/**
 * Admin Team Deletion (Permanently removes team Drive artifacts, DB record, and cascading member records)
 */
export async function adminDeleteTeam(authToken, teamId, { confirmed = false } = {}) {
  assertWritableEnvironment('Permanent team deletion');
  if (confirmed !== true) {
    throw new Error("CONFIRMATION_REQUIRED: Explicit permanent deletion confirmation is required.");
  }

  const token = await getFreshCoordinatorToken(authToken);
  if (!token) {
    throw new Error("UNAUTHORIZED: Coordinator session required to delete a team.");
  }

  let handledByServerApi = false;
  let remainingTeamsCount = null;
  let deletedDriveCount = 0;

  if (!IS_MOCK_ENV && isSupabaseConfigured && supabase) {
    // 1. Preferred hardened server endpoint: verifies coordinator allowlist, deletes Drive artifacts, cascades DB
    const apiRes = await fetch('/api/admin/action', {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ op: 'delete_team', team_id: teamId, confirm: true })
    }).catch(() => null);

    const contentType = apiRes?.headers?.get('content-type') || '';
    if (apiRes && contentType.includes('application/json') && apiRes.status !== 404) {
      const apiData = await apiRes.json().catch(() => ({}));
      if (apiRes.status === 401 || apiRes.status === 403) {
        throw new Error(apiData?.error || "UNAUTHORIZED: Session expired or unauthorized coordinator.");
      }
      if (!apiRes.ok || apiData?.success === false) {
        throw new Error(apiData?.error || "Failed deleting team and Drive artifacts.");
      }
      handledByServerApi = true;
      remainingTeamsCount = apiData.remaining_teams_count ?? null;
      deletedDriveCount = apiData.deleted_drive_count || 0;
    }

    // 2. Fallback strictly when running local Vite dev server without /api/* routes
    if (!handledByServerApi) {
      const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_delete_team`, {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ p_team_id: teamId })
      });

      if (rpcRes.status === 401 || rpcRes.status === 403) {
        throw new Error("UNAUTHORIZED: Session expired or unauthorized coordinator.");
      }
      const rpcData = await rpcRes.json().catch(() => ({}));
      if (!rpcRes.ok || rpcData?.success === false) {
        throw new Error(rpcData?.error || rpcData?.message || "Failed to delete team from database.");
      }
    }
  }

  // Also purge from local storage cache
  try {
    const stored = await getStoredTeams();
    const updated = stored.filter(t => t.team_id.toUpperCase() !== teamId.toUpperCase());
    saveStoredTeams(updated);
  } catch (err) {
    console.warn("Local storage delete warning:", err);
  }

  return {
    success: true,
    team_id: teamId,
    deleted_drive_count: deletedDriveCount,
    remaining_teams_count: remainingTeamsCount
  };
}

/**
 * Revoke Expired Seats & Promote Waitlist
 */
export async function revokeExpiredSeatAndPromote(authToken) {
  assertWritableEnvironment('Waitlist seat revocation');
  const token = await getFreshCoordinatorToken(authToken);

  if (!IS_MOCK_ENV && isSupabaseConfigured && supabase) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/revoke_expired_seats_and_promote_waitlist`, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: '{}'
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to execute seat revocation and waitlist promotion.");
    }

    const data = await res.json();
    if (data && data.success === false) {
      throw new Error(data.error || "Failed to execute revocation.");
    }
    return data;
  }

  // Development Mock Mode
  await new Promise(r => setTimeout(r, 350));
  if (!token.startsWith('vtx-coord-token-') && token.length < 10) {
    throw new Error("UNAUTHORIZED: Invalid coordinator authorization token.");
  }

  const stored = await getStoredTeams();
  const now = new Date();
  let revokedCount = 0;
  const revokedTeams = [];
  let promotedCount = 0;
  const promotedTeams = [];

  const updatedTeams = stored.map(t => ({ ...t }));

  for (const t of updatedTeams) {
    if (t.is_shortlisted && !t.is_paid_verified && t.payment_deadline) {
      if (new Date(t.payment_deadline) < now) {
        t.is_shortlisted = false;
        t.round1_status = 'waitlisted';
        t.payment_deadline = null;
        revokedCount++;
        revokedTeams.push(t.team_id);

        const candidate = updatedTeams
          .filter(cand => cand.round1_status === 'waitlisted' && !cand.is_shortlisted && !revokedTeams.includes(cand.team_id))
          .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))[0];

        if (candidate) {
          candidate.is_shortlisted = true;
          candidate.round1_status = 'shortlisted';
          candidate.shortlisted_at = new Date().toISOString();
          candidate.payment_deadline = new Date(Date.now() + 36 * 3600 * 1000).toISOString();
          promotedCount++;
          promotedTeams.push(candidate.team_id);
        }
      }
    }
  }

  saveStoredTeams(updatedTeams);

  return {
    success: true,
    revoked_count: revokedCount,
    revoked_teams: revokedTeams,
    promoted_count: promotedCount,
    promoted_teams: promotedTeams,
    message: `Revoked ${revokedCount} expired seat(s) and promoted ${promotedCount} waitlist team(s).`
  };
}

/**
 * Server-Backed Coordinator Overview (event_state, sync_jobs, ppt_submission_attempts, admin_audit_logs)
 */
export async function getAdminOverview(authToken, { skipTokenCheck = false } = {}) {
  const token = skipTokenCheck && authToken ? String(authToken).trim() : await getFreshCoordinatorToken(authToken);

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/admin/action?op=overview', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'Failed to load admin overview.');
    }
    return data;
  }

  return {
    success: true,
    event_state: await getLiveEventState(),
    window_status: await getWindowStatus(),
    sync_jobs: [],
    recent_attempts: [],
    audit_logs: []
  };
}

export async function triggerAdminSyncDrain(authToken, { skipTokenCheck = false } = {}) {
  if (IS_MOCK_ENV) return { processed: 0, synced: 0, failed: 0 };
  const token = skipTokenCheck && authToken ? String(authToken).trim() : await getFreshCoordinatorToken(authToken);
  const res = await fetch('/api/admin/action?op=cron_drain', {
    method: 'POST',
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw new Error(data?.error || 'Background sync drain failed.');
  }
  return data;
}

export async function adminUpdateEventState(authToken, patch) {
  assertWritableEnvironment('Event state update');
  const token = await getFreshCoordinatorToken(authToken);

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ op: 'update_event_state', ...patch })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'Failed updating event state in database.');
    }
    return data;
  }

  const currentState = await getLiveEventState();
  const nextState = {
    ...currentState,
    ...patch,
    ...(patch?.clock_state === 'STOPPED' || patch?.clear_clock_timestamps
      ? { clock_start_timestamp: null, clock_end_timestamp: null }
      : {}),
    updated_at: new Date().toISOString()
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(EVENT_STATE_KEY, JSON.stringify(nextState));
    }
  } catch {}
  return {
    success: true,
    event_state: nextState,
    window_status: await getWindowStatus(),
    server_now_utc: new Date().toISOString()
  };
}

export async function adminClockCommand(authToken, { op, ...payload }) {
  assertWritableEnvironment('Clock command');
  const token = await getFreshCoordinatorToken(authToken);

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ op, ...payload })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false) {
      const err = new Error(data?.error || `Clock command (${op}) failed.`);
      err.statusCode = res.status;
      err.alreadyRunning = Boolean(data?.already_running);
      throw err;
    }
    return data;
  }

  const now = Date.now();
  const currentState = await getLiveEventState();
  let nextState = { ...currentState };

  if (op === 'launch_clock_atomic') {
    if (String(currentState.clock_state || 'STOPPED').toUpperCase() !== 'STOPPED') {
      const err = new Error('Clock was already launched or is not in STOPPED standby.');
      err.statusCode = 409;
      err.alreadyRunning = true;
      throw err;
    }
    const dur = Math.max(1000, Math.min(86400000, Number(payload.duration_ms || 86400000)));
    nextState = {
      ...currentState,
      clock_state: 'RUNNING',
      clock_start_timestamp: new Date(now).toISOString(),
      clock_end_timestamp: new Date(now + dur).toISOString(),
      paused_remaining_ms: null,
      ...(payload.make_public !== undefined ? { is_clock_public: Boolean(payload.make_public) } : {}),
      updated_at: new Date(now).toISOString()
    };
  } else if (op === 'pause_resume_clock') {
    const act = String(payload.action || '').toUpperCase();
    if (act === 'PAUSE') {
      const endMs = currentState.clock_end_timestamp ? Date.parse(currentState.clock_end_timestamp) : now + 86400000;
      const rem = Math.max(0, Math.min(86400000, endMs - now));
      nextState = {
        ...currentState,
        clock_state: rem <= 0 ? 'FINISHED' : 'PAUSED',
        paused_remaining_ms: rem,
        clock_start_timestamp: new Date(now).toISOString(),
        clock_end_timestamp: new Date(now + rem).toISOString(),
        updated_at: new Date(now).toISOString()
      };
    } else if (act === 'RESUME') {
      const rem = Number.isFinite(Number(currentState.paused_remaining_ms))
        ? Number(currentState.paused_remaining_ms)
        : (currentState.clock_end_timestamp && currentState.clock_start_timestamp
            ? Date.parse(currentState.clock_end_timestamp) - Date.parse(currentState.clock_start_timestamp)
            : 86400000);
      nextState = {
        ...currentState,
        clock_state: 'RUNNING',
        paused_remaining_ms: null,
        clock_start_timestamp: new Date(now - (86400000 - rem)).toISOString(),
        clock_end_timestamp: new Date(now + rem).toISOString(),
        updated_at: new Date(now).toISOString()
      };
    }
  } else if (op === 'adjust_clock_time') {
    const deltaMs = Number(payload.delta_ms || 0);
    const st = String(currentState.clock_state || 'STOPPED').toUpperCase();
    const curRem = st === 'PAUSED'
      ? Number(currentState.paused_remaining_ms ?? 86400000)
      : Math.max(0, Date.parse(currentState.clock_end_timestamp) - now);
    const nextRem = Math.max(1000, Math.min(86400000, curRem + deltaMs));
    nextState = st === 'PAUSED'
      ? {
          ...currentState,
          paused_remaining_ms: nextRem,
          clock_start_timestamp: new Date(now).toISOString(),
          clock_end_timestamp: new Date(now + nextRem).toISOString(),
          updated_at: new Date(now).toISOString()
        }
      : {
          ...currentState,
          clock_start_timestamp: new Date(now - (86400000 - nextRem)).toISOString(),
          clock_end_timestamp: new Date(now + nextRem).toISOString(),
          updated_at: new Date(now).toISOString()
        };
  } else if (op === 'reset_clock_standby') {
    const target = String(payload.target_state || 'STOPPED').toUpperCase() === 'FINISHED' ? 'FINISHED' : 'STOPPED';
    nextState = {
      ...currentState,
      clock_state: target,
      clock_start_timestamp: null,
      clock_end_timestamp: null,
      paused_remaining_ms: null,
      updated_at: new Date(now).toISOString()
    };
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(EVENT_STATE_KEY, JSON.stringify(nextState));
    }
  } catch {}

  return {
    success: true,
    event_state: nextState,
    window_status: await getWindowStatus(),
    server_now_utc: new Date(now).toISOString()
  };
}

/**
 * Starts or restarts the arena clock for any duration preset (10m, 15m, 20m, 1h, 24h, custom).
 * Uses atomic 015 RPCs for <=24h (resetting to STOPPED first if already active), and update_event_state for >24h.
 */
export async function adminStartClockPreset(authToken, durationMs, currentClockState = 'STOPPED', makePublic = undefined) {
  const safeMs = Math.max(60 * 1000, Math.min(48 * 3600 * 1000, Number(durationMs || 86400000)));
  const normalizedState = String(currentClockState || 'STOPPED').toUpperCase();

  if (safeMs <= 86400000) {
    if (normalizedState !== 'STOPPED') {
      await adminClockCommand(authToken, { op: 'reset_clock_standby', target_state: 'STOPPED' });
    }
    const payload = { op: 'launch_clock_atomic', duration_ms: safeMs };
    if (makePublic !== undefined) payload.make_public = Boolean(makePublic);
    return adminClockCommand(authToken, payload);
  }

  const nowMs = Date.now();
  return adminUpdateEventState(authToken, {
    clock_state: 'RUNNING',
    clock_start_timestamp: new Date(nowMs).toISOString(),
    clock_end_timestamp: new Date(nowMs + safeMs).toISOString(),
    clear_clock_timestamps: false,
    ...(makePublic !== undefined ? { is_clock_public: Boolean(makePublic) } : {})
  });
}

export async function adminVerifyRound2Payment(authToken, teamId, isVerified) {
  assertWritableEnvironment('Payment verification');
  const token = await getFreshCoordinatorToken(authToken);

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ op: 'verify_payment', team_id: teamId, is_verified: isVerified })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'Failed verifying payment.');
    }
    return data;
  }

  const stored = await getStoredTeams();
  const team = stored.find(t => t.team_id.toUpperCase() === String(teamId || '').toUpperCase());
  if (!team) throw new Error("Team not found.");
  const liveState = await getLiveEventState();
  const maxCap = Number(liveState?.max_teams_cap || 60);
  if (isVerified && team.round1_status === 'rejected') {
    const activeCount = stored.filter(t => t.round1_status !== 'rejected').length;
    if (activeCount >= maxCap) {
      throw new Error(`Cannot verify/restore rejected team: max ${maxCap}-team capacity is already filled.`);
    }
  }
  team.is_paid_verified = !!isVerified;
  if (team.fee_per_member == null) {
    team.fee_per_member = Number(liveState?.round2_fee_per_member ?? 500);
    team.total_fee = (team.team_size || 3) * team.fee_per_member;
  }
  if (isVerified) {
    team.is_shortlisted = true;
    team.round1_status = 'shortlisted';
  } else if (team.round1_status === 'shortlisted') {
    team.round1_status = 'pending';
  }
  saveStoredTeams([...stored]);
  return {
    success: true,
    team_id: team.team_id,
    is_paid_verified: !!isVerified,
    round1_status: team.round1_status,
    fee_per_member: team.fee_per_member,
    total_fee: team.total_fee
  };
}

export async function adminGrantPaymentAccess(authToken, teamId, hours = 36) {
  assertWritableEnvironment('Grant payment access');
  const token = await getFreshCoordinatorToken(authToken);

  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ op: 'grant_payment_access', team_id: teamId, hours })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'Failed granting payment access.');
    }
    return data;
  }

  const stored = await getStoredTeams();
  const team = stored.find(t => t.team_id.toUpperCase() === String(teamId || '').toUpperCase());
  if (!team) throw new Error("Team not found.");
  const liveState = await getLiveEventState();
  const maxCap = Number(liveState?.max_teams_cap || 60);
  if (team.round1_status === 'rejected') {
    const activeCount = stored.filter(t => t.round1_status !== 'rejected').length;
    if (activeCount >= maxCap) {
      throw new Error(`Cannot restore rejected team: max ${maxCap}-team capacity is already filled.`);
    }
  }
  const newDeadline = new Date(Date.now() + Number(hours || 36) * 3600 * 1000).toISOString();
  team.is_shortlisted = true;
  team.payment_deadline = newDeadline;
  if (team.round1_status === 'rejected') {
    team.round1_status = 'pending';
  }
  saveStoredTeams([...stored]);
  return { success: true, team_id: team.team_id, payment_deadline: newDeadline };
}

const ATTENDANCE_STORAGE_KEY = 'veltraxx_mock_attendance';

export async function adminGetAttendance(authToken) {
  const token = await getFreshCoordinatorToken(authToken);
  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/admin/action?op=attendance', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'Failed loading attendance records.');
    }
    return data.attendance || {};
  }
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(ATTENDANCE_STORAGE_KEY) : null;
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function adminUpsertAttendance(authToken, teamId, attendanceEntry) {
  assertWritableEnvironment('Attendance update');
  const token = await getFreshCoordinatorToken(authToken);
  if (!IS_MOCK_ENV) {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        op: 'attendance',
        team_id: teamId,
        attendance: attendanceEntry
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'Failed saving attendance state.');
    }
    return data;
  }
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(ATTENDANCE_STORAGE_KEY) : null;
    const prev = raw ? JSON.parse(raw) : {};
    const next = {
      ...prev,
      [teamId]: {
        ...(attendanceEntry || {}),
        updated_at: new Date().toISOString()
      }
    };
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(next));
    }
    return { success: true, team_id: teamId, attendance: next[teamId] };
  } catch (err) {
    throw new Error(err?.message || 'Failed saving mock attendance state.');
  }
}

export async function adminRetrySyncJob(authToken, { sync_job_id, team_id, job_type }) {
  assertWritableEnvironment('Sync job retry');
  const token = await getFreshCoordinatorToken(authToken);

  const res = await fetch('/api/admin/action', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ op: 'retry_sync', sync_job_id, team_id, job_type })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw new Error(data?.error || 'Retry sync failed.');
  }
  return data;
}

export async function fetchProtectedDriveFileBlobUrl(authToken, teamId, fileId) {
  const token = await getFreshCoordinatorToken(authToken);
  if (!token || !teamId || !fileId) throw new Error("Missing credentials or file identifier.");
  const res = await fetch(
    `/api/admin/action?op=file&teamId=${encodeURIComponent(teamId)}&fileId=${encodeURIComponent(fileId)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || `Unable to stream private file (HTTP ${res.status}).`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

/**
 * Automated Email Dispatch for Shortlisted Teams via Authenticated Server Proxy (/api/admin/action)
 */
export async function sendShortlistNotificationEmail({ authToken, team, customNote = '' }) {
  assertWritableEnvironment('Shortlist email dispatch');
  const memberEmails = (team.members || [])
    .map(m => m.email)
    .filter(Boolean)
    .map(e => e.trim().toLowerCase());

  if (memberEmails.length === 0) {
    throw new Error(`Team ${team.team_id} has no valid member emails registered.`);
  }

  if (!IS_MOCK_ENV && authToken) {
    const token = await getFreshCoordinatorToken(authToken);
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ op: 'send_shortlist_email', team, customNote })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'Failed sending shortlist invitation email.');
    }
    return data;
  }

  return {
    success: true,
    teamId: team.team_id,
    recipients: memberEmails,
    secretPasscode: team.secret_passcode
  };
}

/**
 * Lazy-loaded Excel roster export wrapper (delegates to ./exportRoster.js with dynamic import('xlsx')).
 */
export async function exportRegistrationsToXLSX(teams) {
  const { exportRegistrationsToXLSX: runExport } = await import('./exportRoster.js');
  return runExport(teams);
}
