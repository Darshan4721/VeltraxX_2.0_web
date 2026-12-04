const SUPABASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || 'https://krkiwilhwppqauyhwlcw.supabase.co';
const SUPABASE_ANON_KEY = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || 'sb_publishable_mxOTG_ykJt2RHXdJ7HOhZw_9i9s8SFu';
const IS_MOCK_ENV = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK === 'true') || !SUPABASE_URL || !SUPABASE_ANON_KEY;
const EVENT_STATE_KEY = 'veltraxx_event_state';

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
    round2_fee_per_member: 500
  };
}
