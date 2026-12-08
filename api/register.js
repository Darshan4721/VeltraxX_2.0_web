import {
  assertServerWritable,
  callRpc,
  extractClientIp,
  readJsonBody
} from './_lib/supabaseAdmin.js';
import { eventConfig } from '../src/config/eventConfig.js';
import { normalizeIndianPhone } from '../src/data/academics.js';

function isValidTrackProblem(trackId, problemCode) {
  const track = eventConfig.tracks.find((t) => t.id === trackId);
  if (!track) return false;
  return Boolean(track.problems?.some((p) => p.code === problemCode));
}

/**
 * Step 1 Handler: Reserve temporary internal checkout slot after validating 3-member draft
 * and atomic 60-team capacity. Does NOT create a completed team registration, Team ID,
 * or Google Sheets row. Registration completes only when payment evidence is submitted.
 */
export async function handleRegisterRequest(body, clientIp, { callRpcFn = callRpc } = {}) {
  assertServerWritable('Checkout seat reservation');
  const { team_name, track_id, problem_code, team_size, members, reservation_token, idempotency_key } = body || {};

  if (!team_name || String(team_name).trim().length < 3) {
    return { status: 400, body: { success: false, error: 'Team Name must be at least 3 characters.' } };
  }
  const cleanTrack = String(track_id || '').trim();
  const cleanProb = String(problem_code || '').trim();
  if (!cleanTrack || !cleanProb) {
    return { status: 400, body: { success: false, error: 'Please select both a domain track and a problem statement.' } };
  }
  if (!isValidTrackProblem(cleanTrack, cleanProb)) {
    return { status: 400, body: { success: false, error: 'Invalid Track and Problem Statement combination.' } };
  }
  if (Number(team_size) !== 3 || !Array.isArray(members) || members.length !== 3) {
    return { status: 400, body: { success: false, error: 'Strictly 3 members (1 Leader + 2 Members) are required.' } };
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

  // Server-side rate limiting per IP (max 25 checkout reservations per 10 mins)
  const rl = await callRpcFn('check_rate_limit', {
    p_bucket_key: `reg_ip:${clientIp}`,
    p_max_requests: 25,
    p_window_seconds: 600
  });
  if (rl && rl.allowed === false) {
    return {
      status: 429,
      body: { success: false, error: `Too many checkout requests. Please wait ${rl.retry_after_seconds || 60} seconds and retry.` }
    };
  }

  const resSlot = await callRpcFn('reserve_checkout_slot', {
    p_team_name: String(team_name).trim(),
    p_track_id: cleanTrack,
    p_problem_code: cleanProb,
    p_team_size: 3,
    p_members: normalizedMembers,
    p_existing_token: reservation_token ? String(reservation_token).trim().toUpperCase() : null,
    p_idempotency_key: idempotency_key ? String(idempotency_key).trim() : null
  });

  if (!resSlot || resSlot.success === false) {
    return {
      status: resSlot?.status_code || 400,
      body: {
        success: false,
        code: resSlot?.code || null,
        error: resSlot?.error || 'Validation or capacity check failed.'
      }
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      reservation_token: resSlot.reservation_token,
      idempotency_key: resSlot.idempotency_key || (idempotency_key ? String(idempotency_key).trim() : null),
      payment_deadline: resSlot.expires_at,
      expires_at: resSlot.expires_at,
      academic_tier: resSlot.academic_tier,
      fee_per_member: resSlot.fee_per_member || 500,
      total_fee: resSlot.total_fee || 1500,
      payment_open: Boolean(resSlot.payment_open),
      claimed_teams: resSlot.claimed_teams ?? 0,
      max_teams: resSlot.max_teams ?? 60
    }
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed.' });
  }

  try {
    const body = await readJsonBody(req);
    const clientIp = extractClientIp(req);
    const result = await handleRegisterRequest(body, clientIp);
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[api/register] error:', err);
    const status = err.status || 500;
    const isClientSafe = status === 400 || status === 403 || status === 413;
    return res.status(status).json({
      success: false,
      code: err.code || null,
      error: isClientSafe ? err.message : 'Registration checkout service temporarily unavailable. Please retry.'
    });
  }
}
