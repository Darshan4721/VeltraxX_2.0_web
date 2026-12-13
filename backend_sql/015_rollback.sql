-- ==============================================================================
-- VELTRAXX 2.0 · MIGRATION 015 ROLLBACK
-- Reverts atomic Live Arena timer RPCs & column cleanly back to 014 baseline.
-- ==============================================================================

BEGIN;

DROP FUNCTION IF EXISTS public.admin_launch_clock_atomic(BIGINT, BOOLEAN);
DROP FUNCTION IF EXISTS public.admin_pause_resume_clock(TEXT);
DROP FUNCTION IF EXISTS public.admin_adjust_clock_time(BIGINT);
DROP FUNCTION IF EXISTS public.admin_reset_clock_standby(TEXT);

ALTER TABLE public.event_state
  DROP COLUMN IF EXISTS paused_remaining_ms;

ALTER TABLE public.event_state
  DROP CONSTRAINT IF EXISTS event_state_clock_state_check;

ALTER TABLE public.event_state
  ADD CONSTRAINT event_state_clock_state_check
  CHECK (clock_state IN ('STOPPED', 'RUNNING', 'PAUSED'));

COMMIT;
