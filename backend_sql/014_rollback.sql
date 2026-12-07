-- ==============================================================================
-- VELTRAXX 2.0 · NON-DESTRUCTIVE ROLLBACK FOR 014_audit_remediation.sql
-- Preserves all teams, members, UTRs, fee snapshots, and attendance records.
-- ==============================================================================

BEGIN;

DROP FUNCTION IF EXISTS public.admin_reset_team_sequence(INT);
DROP FUNCTION IF EXISTS public.admin_upsert_attendance(TEXT, JSONB);
DROP FUNCTION IF EXISTS public.admin_get_attendance();
DROP FUNCTION IF EXISTS public.log_payment_reconciliation(TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.preflight_paid_registration(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.save_reservation_receipt(TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.complete_paid_registration(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.admin_grant_payment_access(TEXT, INT);
DROP FUNCTION IF EXISTS public.admin_update_event_state(BOOLEAN, BOOLEAN, BOOLEAN, INT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, INT, INT, BOOLEAN);

-- Note: Schema additive columns (college_city, college_state, fee_per_member, total_fee,
-- receipt_sha256) and team_attendance table are intentionally preserved non-destructively.
-- After running this rollback, re-apply 012_single_round_conversion.sql and 013_fix_checkout_record_and_admin_overload.sql
-- to restore prior 012/013 RPC signatures cleanly.

COMMIT;
