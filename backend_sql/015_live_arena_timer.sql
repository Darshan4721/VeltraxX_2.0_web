-- ==============================================================================
-- VELTRAXX 2.0 · MIGRATION 015: LIVE ARENA 24H TIMER & ATOMIC LAUNCH CONTROLS
-- Safe, idempotent migration. Paste into Supabase SQL Editor when ready.
-- ==============================================================================

BEGIN;

-- 1. Extend public.event_state for dedicated pause duration + finished state support
ALTER TABLE public.event_state
  ADD COLUMN IF NOT EXISTS paused_remaining_ms BIGINT;

ALTER TABLE public.event_state
  DROP CONSTRAINT IF EXISTS event_state_clock_state_check;

ALTER TABLE public.event_state
  ADD CONSTRAINT event_state_clock_state_check
  CHECK (clock_state IN ('STOPPED', 'RUNNING', 'PAUSED', 'FINISHED'));

-- 2. Atomic single-winner 24H clock launch (drop prior 1-arg overload if present)
DROP FUNCTION IF EXISTS public.admin_launch_clock_atomic(BIGINT);

CREATE OR REPLACE FUNCTION public.admin_launch_clock_atomic(
  p_duration_ms BIGINT DEFAULT 86400000,
  p_make_public BOOLEAN DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_dur BIGINT := GREATEST(1000, LEAST(86400000, COALESCE(p_duration_ms, 86400000)));
  v_ev RECORD;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  UPDATE public.event_state
  SET clock_state = 'RUNNING',
      clock_start_timestamp = v_now,
      clock_end_timestamp = v_now + (v_dur * INTERVAL '1 millisecond'),
      paused_remaining_ms = NULL,
      is_clock_public = COALESCE(p_make_public, is_clock_public),
      updated_at = v_now
  WHERE id = 1
    AND clock_state = 'STOPPED'
  RETURNING * INTO v_ev;

  IF NOT FOUND THEN
    SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
    RETURN jsonb_build_object(
      'success', false,
      'already_running', true,
      'error', 'Clock was already launched or is not in STOPPED standby.',
      'event_state', to_jsonb(v_ev),
      'server_now_utc', v_now
    );
  END IF;

  INSERT INTO public.admin_audit_logs (actor_email, action, details)
  VALUES (
    COALESCE(auth.jwt()->>'email', 'service_role'),
    'LAUNCH_CLOCK_ATOMIC',
    jsonb_build_object(
      'clock_start_timestamp', v_ev.clock_start_timestamp,
      'clock_end_timestamp', v_ev.clock_end_timestamp,
      'is_clock_public', v_ev.is_clock_public
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'event_state', to_jsonb(v_ev),
    'server_now_utc', v_now
  );
END;
$$;

-- 3. Server-authoritative Pause / Resume (preserves exact milliseconds in paused_remaining_ms)
CREATE OR REPLACE FUNCTION public.admin_pause_resume_clock(
  p_action TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_act TEXT := UPPER(TRIM(COALESCE(p_action, '')));
  v_cur RECORD;
  v_ev RECORD;
  v_rem_ms BIGINT;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  SELECT * INTO v_cur FROM public.event_state WHERE id = 1 FOR UPDATE;

  IF v_act = 'PAUSE' THEN
    IF v_cur.clock_state <> 'RUNNING' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Clock can only be paused while RUNNING.');
    END IF;
    v_rem_ms := GREATEST(0, LEAST(86400000, FLOOR(EXTRACT(EPOCH FROM (v_cur.clock_end_timestamp - v_now)) * 1000)::BIGINT));

    UPDATE public.event_state
    SET clock_state = CASE WHEN v_rem_ms <= 0 THEN 'FINISHED' ELSE 'PAUSED' END,
        paused_remaining_ms = v_rem_ms,
        clock_start_timestamp = v_now,
        clock_end_timestamp = v_now + (v_rem_ms * INTERVAL '1 millisecond'),
        updated_at = v_now
    WHERE id = 1
    RETURNING * INTO v_ev;

  ELSIF v_act = 'RESUME' THEN
    IF v_cur.clock_state <> 'PAUSED' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Clock can only be resumed while PAUSED.');
    END IF;
    v_rem_ms := COALESCE(
      v_cur.paused_remaining_ms,
      GREATEST(0, LEAST(86400000, FLOOR(EXTRACT(EPOCH FROM (v_cur.clock_end_timestamp - v_cur.clock_start_timestamp)) * 1000)::BIGINT)),
      86400000
    );

    UPDATE public.event_state
    SET clock_state = CASE WHEN v_rem_ms <= 0 THEN 'FINISHED' ELSE 'RUNNING' END,
        clock_start_timestamp = v_now - ((86400000 - v_rem_ms) * INTERVAL '1 millisecond'),
        clock_end_timestamp = v_now + (v_rem_ms * INTERVAL '1 millisecond'),
        paused_remaining_ms = NULL,
        updated_at = v_now
    WHERE id = 1
    RETURNING * INTO v_ev;

  ELSE
    RETURN jsonb_build_object('success', false, 'error', 'Invalid action. Use PAUSE or RESUME.');
  END IF;

  INSERT INTO public.admin_audit_logs (actor_email, action, details)
  VALUES (
    COALESCE(auth.jwt()->>'email', 'service_role'),
    'CLOCK_' || v_act,
    jsonb_build_object('clock_state', v_ev.clock_state, 'paused_remaining_ms', v_ev.paused_remaining_ms)
  );

  RETURN jsonb_build_object(
    'success', true,
    'event_state', to_jsonb(v_ev),
    'server_now_utc', v_now
  );
END;
$$;

-- 4. Server-clamped time adjustment (+/- milliseconds while RUNNING or PAUSED)
CREATE OR REPLACE FUNCTION public.admin_adjust_clock_time(
  p_delta_ms BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_cur RECORD;
  v_ev RECORD;
  v_base_rem BIGINT;
  v_next_rem BIGINT;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  SELECT * INTO v_cur FROM public.event_state WHERE id = 1 FOR UPDATE;

  IF v_cur.clock_state NOT IN ('RUNNING', 'PAUSED') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Time adjustments require RUNNING or PAUSED clock state.');
  END IF;

  IF v_cur.clock_state = 'PAUSED' THEN
    v_base_rem := COALESCE(
      v_cur.paused_remaining_ms,
      FLOOR(EXTRACT(EPOCH FROM (v_cur.clock_end_timestamp - v_cur.clock_start_timestamp)) * 1000)::BIGINT,
      86400000
    );
    v_next_rem := GREATEST(1000, LEAST(86400000, v_base_rem + COALESCE(p_delta_ms, 0)));

    UPDATE public.event_state
    SET paused_remaining_ms = v_next_rem,
        clock_start_timestamp = v_now,
        clock_end_timestamp = v_now + (v_next_rem * INTERVAL '1 millisecond'),
        updated_at = v_now
    WHERE id = 1
    RETURNING * INTO v_ev;
  ELSE
    v_base_rem := GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_cur.clock_end_timestamp - v_now)) * 1000)::BIGINT);
    v_next_rem := GREATEST(1000, LEAST(86400000, v_base_rem + COALESCE(p_delta_ms, 0)));

    UPDATE public.event_state
    SET clock_start_timestamp = v_now - ((86400000 - v_next_rem) * INTERVAL '1 millisecond'),
        clock_end_timestamp = v_now + (v_next_rem * INTERVAL '1 millisecond'),
        updated_at = v_now
    WHERE id = 1
    RETURNING * INTO v_ev;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_email, action, details)
  VALUES (
    COALESCE(auth.jwt()->>'email', 'service_role'),
    'CLOCK_ADJUST_TIME',
    jsonb_build_object('delta_ms', p_delta_ms, 'new_remaining_ms', v_next_rem)
  );

  RETURN jsonb_build_object(
    'success', true,
    'event_state', to_jsonb(v_ev),
    'server_now_utc', v_now
  );
END;
$$;

-- 5. Clean Reset / Finish Clock RPC
CREATE OR REPLACE FUNCTION public.admin_reset_clock_standby(
  p_target_state TEXT DEFAULT 'STOPPED'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_target TEXT := CASE WHEN UPPER(TRIM(COALESCE(p_target_state, ''))) = 'FINISHED' THEN 'FINISHED' ELSE 'STOPPED' END;
  v_ev RECORD;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  UPDATE public.event_state
  SET clock_state = v_target,
      clock_start_timestamp = NULL,
      clock_end_timestamp = NULL,
      paused_remaining_ms = NULL,
      updated_at = v_now
  WHERE id = 1
  RETURNING * INTO v_ev;

  INSERT INTO public.admin_audit_logs (actor_email, action, details)
  VALUES (
    COALESCE(auth.jwt()->>'email', 'service_role'),
    'CLOCK_' || v_target,
    jsonb_build_object('clock_state', v_ev.clock_state)
  );

  RETURN jsonb_build_object(
    'success', true,
    'event_state', to_jsonb(v_ev),
    'server_now_utc', v_now
  );
END;
$$;

-- 6. Strict permissions: coordinators & service_role only (zero anon / unauthenticated write access)
REVOKE ALL ON FUNCTION public.admin_launch_clock_atomic(BIGINT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_launch_clock_atomic(BIGINT, BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_pause_resume_clock(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_pause_resume_clock(TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_adjust_clock_time(BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_clock_time(BIGINT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_reset_clock_standby(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_reset_clock_standby(TEXT) TO authenticated, service_role;

COMMIT;
