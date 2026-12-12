import { eventConfig } from '../config/eventConfig.js';

const SUPABASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || 'https://krkiwilhwppqauyhwlcw.supabase.co';
const SUPABASE_ANON_KEY = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || 'sb_publishable_mxOTG_ykJt2RHXdJ7HOhZw_9i9s8SFu';
const IS_MOCK_ENV = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK === 'true') || !SUPABASE_URL || !SUPABASE_ANON_KEY;
const EVENT_STATE_KEY = 'veltraxx_event_state';
const REGISTERED_TEAMS_KEY = 'veltraxx_registered_teams';

/**
 * Lightweight public event_state reader (zero SDK/xlsx/auth bundle dependencies).
 */
export async function getLiveEventState() {
  if (!IS_MOCK_ENV) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/event_state?id=eq.1&select=*`, {
        cache: 'no-store',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data[0]) return data[0];
      }
    } catch (err) {
      console.warn('[EventState] Live fetch error:', err);
    }
  }

  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(EVENT_STATE_KEY) : null;
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    id: 1,
    is_clock_public: false,
    clock_state: 'STOPPED',
    clock_start_timestamp: null,
    clock_end_timestamp: null,
    live_announcement_text: 'Welcome to VELTRAXX 2.0. The 24-Hour Offline Arena is initializing.',
    round2_fee_per_member: eventConfig?.registration?.feePerMemberINR || 500,
    max_teams_cap: eventConfig?.registration?.maxTeamsCap || 60
  };
}

/**
 * Fetches authoritative event_state alongside server UTC timestamp (RTT midpoint adjusted)
 * so both /live and the admin controller compute offset-corrected 24H countdowns.
 */
export async function getLiveArenaSnapshot() {
  const defaultState = {
    id: 1,
    is_clock_public: false,
    clock_state: 'STOPPED',
    clock_start_timestamp: null,
    clock_end_timestamp: null,
    updated_at: null,
    live_announcement_text: 'Welcome to VELTRAXX 2.0. The 24-Hour Offline Arena is initializing.'
  };

  if (!IS_MOCK_ENV) {
    try {
      const headers = {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      };
      const t0 = Date.now();
      const [evRes, wsRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/event_state?id=eq.1&select=*`, { cache: 'no-store', headers }),
        fetch(`${SUPABASE_URL}/rest/v1/rpc/get_window_status`, { method: 'POST', cache: 'no-store', headers, body: '{}' })
      ]);
      const t1 = Date.now();
      const evData = evRes.ok ? await evRes.json().catch(() => []) : [];
      const ws = wsRes.ok ? await wsRes.json().catch(() => null) : null;
      const ev = Array.isArray(evData) && evData[0] ? evData[0] : null;
      const serverUtcStr = ws?.now_utc || evRes.headers?.get?.('date') || null;
      const parsedServer = serverUtcStr ? Date.parse(serverUtcStr) : NaN;
      const clientMidpoint = (t0 + t1) / 2;
      const serverOffsetMs = Number.isFinite(parsedServer) ? Math.round(parsedServer - clientMidpoint) : 0;

      if (ev) {
        return {
          ok: true,
          eventState: ev,
          serverNowUtc: serverUtcStr,
          serverOffsetMs
        };
      }
    } catch (err) {
      console.warn('[ArenaSnapshot] Live fetch error:', err);
    }
  }

  const fallback = await getLiveEventState();
  return {
    ok: IS_MOCK_ENV,
    eventState: { ...defaultState, ...(fallback || {}) },
    serverNowUtc: new Date().toISOString(),
    serverOffsetMs: 0
  };
}

/**
 * Lightweight public window status & capacity reader (zero Supabase SDK import).
 */
export async function getPublicWindowSnapshot() {
  const defaultCap = eventConfig?.registration?.maxTeamsCap || 60;
  const defaultFee = eventConfig?.registration?.feePerMemberINR || 500;
  const defaultClose = eventConfig?.event?.dates?.registrationClose || '2026-12-12T23:59:59+05:30';

  if (!IS_MOCK_ENV) {
    try {
      const headers = {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      };
      const [evRes, wsRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/event_state?id=eq.1&select=*`, { cache: 'no-store', headers }),
        fetch(`${SUPABASE_URL}/rest/v1/rpc/get_window_status`, { method: 'POST', cache: 'no-store', headers, body: '{}' })
      ]);
      const evData = evRes.ok ? await evRes.json().catch(() => []) : [];
      const ev = Array.isArray(evData) ? evData[0] : null;
      const ws = wsRes.ok ? await wsRes.json().catch(() => null) : null;
      if (ws || ev) {
        const maxCap = Number(ws?.max_teams_cap ?? ev?.max_teams_cap ?? defaultCap);
        const regCount = Number(ws?.registered_teams_count ?? 0);
        const holdsCount = Number(ws?.active_holds_count ?? 0);
        const spots = ws?.spots_remaining !== undefined ? Number(ws.spots_remaining) : Math.max(0, maxCap - regCount - holdsCount);
        return {
          round1_open: ws?.round1_open ?? Boolean(ev?.round1_open ?? true),
          registration_override: ws?.registration_override ?? ev?.registration_override ?? 'auto',
          registration_deadline: ws?.registration_deadline ?? ev?.registration_deadline ?? defaultClose,
          max_teams_cap: maxCap,
          registered_teams_count: regCount,
          active_holds_count: holdsCount,
          spots_remaining: spots,
          is_capacity_full: Boolean(ws?.is_capacity_full ?? spots <= 0),
          round2_fee_per_member: Number(ws?.round2_fee_per_member ?? ev?.round2_fee_per_member ?? defaultFee),
          is_clock_public: Boolean(ev?.is_clock_public),
          clock_state: ev?.clock_state || 'STOPPED',
          clock_start_timestamp: ev?.clock_start_timestamp || null,
          clock_end_timestamp: ev?.clock_end_timestamp || null,
          updated_at: ev?.updated_at || null,
          server_now_utc: ws?.now_utc || null,
          live_announcement_text: ev?.live_announcement_text || ''
        };
      }
    } catch {}
  }

  // Mock / localStorage fallback
  const ev = await getLiveEventState();
  let teams = [];
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(REGISTERED_TEAMS_KEY) : null;
    teams = raw ? JSON.parse(raw) : [];
  } catch {}
  const activeCount = Array.isArray(teams)
    ? teams.filter((t) => !['rejected', 'cancelled'].includes(String(t?.round1_status || '').toLowerCase())).length
    : 0;
  const maxCap = Number(ev?.max_teams_cap ?? defaultCap);
  const override = ev?.registration_override || 'auto';
  const deadline = ev?.registration_deadline || defaultClose;
  const beforeDeadline = new Date(deadline).getTime() > Date.now();
  const isOpen = override === 'force_open'
    ? true
    : override === 'force_close'
      ? false
      : (ev?.round1_open !== false && beforeDeadline);
  const spots = Math.max(0, maxCap - activeCount);
  return {
    round1_open: isOpen,
    registration_override: override,
    registration_deadline: deadline,
    max_teams_cap: maxCap,
    registered_teams_count: activeCount,
    active_holds_count: 0,
    spots_remaining: spots,
    is_capacity_full: spots <= 0,
    round2_fee_per_member: Number(ev?.round2_fee_per_member ?? defaultFee),
    is_clock_public: Boolean(ev?.is_clock_public),
    clock_state: ev?.clock_state || 'STOPPED',
    clock_start_timestamp: ev?.clock_start_timestamp || null,
    clock_end_timestamp: ev?.clock_end_timestamp || null,
    updated_at: ev?.updated_at || null,
    server_now_utc: new Date().toISOString(),
    live_announcement_text: ev?.live_announcement_text || ''
  };
}
