-- ==============================================================================
-- VELTRAXX 2.0 · MIGRATION 014: FULL AUDIT REMEDIATION
-- NOTE: Do NOT run directly on production without explicit owner sign-off and backup.
-- ==============================================================================

BEGIN;

-- 1. Persistent City/State, Historical Fee Snapshots, Receipt Attachment Hash & Attendance Table
ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS college_city TEXT,
  ADD COLUMN IF NOT EXISTS college_state TEXT;

ALTER TABLE public.teams
  ADD COLUMN IF NOT EXISTS fee_per_member INT,
  ADD COLUMN IF NOT EXISTS total_fee INT,
  ADD COLUMN IF NOT EXISTS receipt_sha256 TEXT;

UPDATE public.teams
SET fee_per_member = 500,
    total_fee = COALESCE(team_size, 3) * 500
WHERE fee_per_member IS NULL;

ALTER TABLE public.checkout_reservations
  ADD COLUMN IF NOT EXISTS receipt_sha256 TEXT,
  ADD COLUMN IF NOT EXISTS fee_per_member INT,
  ADD COLUMN IF NOT EXISTS total_fee INT;

CREATE TABLE IF NOT EXISTS public.team_attendance (
  team_id TEXT PRIMARY KEY REFERENCES public.teams(team_id) ON DELETE CASCADE,
  checkin BOOLEAN NOT NULL DEFAULT false,
  audit1 BOOLEAN NOT NULL DEFAULT false,
  audit2 BOOLEAN NOT NULL DEFAULT false,
  members JSONB NOT NULL DEFAULT '{}'::JSONB,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.team_attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Coordinators manage team_attendance" ON public.team_attendance;
CREATE POLICY "Coordinators manage team_attendance"
  ON public.team_attendance
  FOR ALL
  TO authenticated
  USING (public.is_authorized_coordinator())
  WITH CHECK (public.is_authorized_coordinator());

DROP POLICY IF EXISTS "Service role full team_attendance" ON public.team_attendance;
CREATE POLICY "Service role full team_attendance"
  ON public.team_attendance
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 2. Drop narrow / prior overloaded RPC signatures before recreating upgraded definitions
DROP FUNCTION IF EXISTS public.preflight_paid_registration(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.save_reservation_receipt(TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.complete_paid_registration(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.admin_grant_payment_access(TEXT);
DROP FUNCTION IF EXISTS public.admin_update_event_state(BOOLEAN, BOOLEAN, BOOLEAN, INT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, INT, INT);

-- 3. Upgrade reserve_checkout_slot (idempotency_key conflict-safe + historical fee snapshot)
CREATE OR REPLACE FUNCTION public.reserve_checkout_slot(
  p_team_name TEXT,
  p_track_id TEXT,
  p_problem_code TEXT,
  p_team_size INT,
  p_members JSONB,
  p_existing_token TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_ev RECORD;
  v_win JSONB;
  v_val JSONB;
  v_clean_token TEXT := NULLIF(UPPER(TRIM(COALESCE(p_existing_token, ''))), '');
  v_clean_key TEXT := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
  v_existing public.checkout_reservations%ROWTYPE;
  v_res_token TEXT;
  v_expires TIMESTAMPTZ;
  v_teams_count INT := 0;
  v_other_holds INT := 0;
  v_max_cap INT := 60;
  v_ttl_mins INT := 5;
  v_fee_per_member INT := 500;
  v_draft JSONB;
BEGIN
  PERFORM pg_advisory_xact_lock(74218932);

  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
  v_max_cap := COALESCE(v_ev.max_teams_cap, 60);
  v_ttl_mins := GREATEST(1, COALESCE(v_ev.payment_reservation_minutes, 5));
  v_fee_per_member := COALESCE(v_ev.round2_fee_per_member, 500);

  IF COALESCE(v_ev.round2_payment_open, false) = false THEN
    RETURN jsonb_build_object('success', false, 'status_code', 403, 'error', 'Live UPI payments are currently paused by the organizing committee.');
  END IF;

  v_win := public.get_window_status();
  IF NOT COALESCE((v_win->>'registration_open')::BOOLEAN, false) THEN
    RETURN jsonb_build_object('success', false, 'status_code', 403, 'error', 'Registrations for VELTRAXX 2.0 are currently closed.');
  END IF;

  -- Resolve prior reservation by token or idempotency_key first so retry never collides
  IF v_clean_token IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.checkout_reservations WHERE reservation_token = v_clean_token LIMIT 1;
  END IF;
  IF NOT FOUND AND v_clean_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.checkout_reservations WHERE idempotency_key = v_clean_key LIMIT 1;
  END IF;

  IF FOUND AND v_existing.status = 'COMPLETED' AND v_existing.completed_team_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_completed', true,
      'reservation_token', v_existing.reservation_token,
      'idempotency_key', v_existing.idempotency_key,
      'expires_at', v_existing.expires_at,
      'fee_per_member', COALESCE(v_existing.fee_per_member, v_fee_per_member),
      'total_fee', COALESCE(v_existing.total_fee, 3 * v_fee_per_member),
      'payment_open', COALESCE(v_ev.round2_payment_open, false)
    );
  END IF;

  v_res_token := CASE WHEN FOUND THEN v_existing.reservation_token ELSE COALESCE(v_clean_token, NULL) END;

  v_val := public._validate_and_normalize_team_draft(p_team_name, p_track_id, p_problem_code, p_team_size, p_members, v_res_token);
  IF NOT COALESCE((v_val->>'valid')::BOOLEAN, false) THEN
    RETURN jsonb_build_object('success', false, 'status_code', 400, 'error', v_val->>'error');
  END IF;

  UPDATE public.checkout_reservations
  SET status = 'EXPIRED', updated_at = NOW()
  WHERE status = 'PENDING' AND expires_at <= NOW();

  SELECT COUNT(*) INTO v_teams_count FROM public.teams WHERE round1_status <> 'rejected';
  SELECT COUNT(*) INTO v_other_holds
  FROM public.checkout_reservations
  WHERE status = 'PENDING'
    AND expires_at > NOW()
    AND reservation_token <> COALESCE(v_res_token, '');

  IF (v_teams_count + v_other_holds) >= v_max_cap THEN
    RETURN jsonb_build_object(
      'success', false,
      'status_code', 409,
      'error', 'All ' || v_max_cap || ' team slots are currently full or reserved by active checkouts.'
    );
  END IF;

  IF v_res_token IS NULL THEN
    v_res_token := 'HOLD-' || UPPER(SUBSTRING(ENCODE(gen_random_bytes(5), 'hex') FROM 1 FOR 10));
  END IF;

  v_expires := NOW() + MAKE_INTERVAL(mins => v_ttl_mins);
  v_draft := jsonb_build_object(
    'team_name', TRIM(p_team_name),
    'track_id', TRIM(p_track_id),
    'problem_code', TRIM(p_problem_code),
    'academic_tier', v_val->>'academic_tier',
    'fee_per_member', v_fee_per_member,
    'total_fee', 3 * v_fee_per_member,
    'members', p_members
  );

  IF v_existing.reservation_token IS NOT NULL THEN
    UPDATE public.checkout_reservations
    SET member_emails = ARRAY(SELECT jsonb_array_elements_text(v_val->'emails')),
        member_phones = ARRAY(SELECT jsonb_array_elements_text(v_val->'phones')),
        draft_payload = v_draft,
        fee_per_member = COALESCE(fee_per_member, v_fee_per_member),
        total_fee = COALESCE(total_fee, 3 * v_fee_per_member),
        status = 'PENDING',
        expires_at = v_expires,
        idempotency_key = COALESCE(v_clean_key, idempotency_key),
        updated_at = NOW()
    WHERE reservation_token = v_existing.reservation_token;
  ELSE
    INSERT INTO public.checkout_reservations (
      reservation_token, idempotency_key, member_emails, member_phones,
      draft_payload, fee_per_member, total_fee, status, expires_at
    ) VALUES (
      v_res_token,
      v_clean_key,
      ARRAY(SELECT jsonb_array_elements_text(v_val->'emails')),
      ARRAY(SELECT jsonb_array_elements_text(v_val->'phones')),
      v_draft,
      v_fee_per_member,
      3 * v_fee_per_member,
      'PENDING',
      v_expires
    )
    ON CONFLICT (idempotency_key) DO UPDATE SET
      member_emails = EXCLUDED.member_emails,
      member_phones = EXCLUDED.member_phones,
      draft_payload = EXCLUDED.draft_payload,
      fee_per_member = COALESCE(public.checkout_reservations.fee_per_member, EXCLUDED.fee_per_member),
      total_fee = COALESCE(public.checkout_reservations.total_fee, EXCLUDED.total_fee),
      status = CASE WHEN public.checkout_reservations.status IN ('PENDING', 'EXPIRED') THEN 'PENDING' ELSE public.checkout_reservations.status END,
      expires_at = EXCLUDED.expires_at,
      updated_at = NOW()
    RETURNING reservation_token INTO v_res_token;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'reservation_token', v_res_token,
    'idempotency_key', v_clean_key,
    'expires_at', v_expires,
    'academic_tier', v_val->>'academic_tier',
    'fee_per_member', COALESCE(v_existing.fee_per_member, v_fee_per_member),
    'total_fee', COALESCE(v_existing.total_fee, 3 * v_fee_per_member),
    'payment_open', COALESCE(v_ev.round2_payment_open, false),
    'claimed_teams', v_teams_count + v_other_holds + 1,
    'max_teams', v_max_cap
  );
END;
$$;

-- 4. Upgrade preflight_paid_registration & save_reservation_receipt (SHA-256 attachment binding)
CREATE OR REPLACE FUNCTION public.preflight_paid_registration(
  p_team_name TEXT,
  p_track_id TEXT,
  p_problem_code TEXT,
  p_team_size INT,
  p_members JSONB,
  p_utr_number TEXT,
  p_reservation_token TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_receipt_sha256 TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_ev RECORD;
  v_win JSONB;
  v_val JSONB;
  v_clean_utr TEXT := TRIM(COALESCE(p_utr_number, ''));
  v_clean_key TEXT := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
  v_res_token TEXT := NULLIF(UPPER(TRIM(COALESCE(p_reservation_token, ''))), '');
  v_clean_sha TEXT := NULLIF(LOWER(TRIM(COALESCE(p_receipt_sha256, ''))), '');
  v_existing_team RECORD;
  v_dup_team_id TEXT;
  v_res_row public.checkout_reservations%ROWTYPE;
  v_teams_count INT := 0;
  v_other_holds INT := 0;
  v_max_cap INT := 60;
BEGIN
  PERFORM pg_advisory_xact_lock(74218932);

  IF v_clean_key IS NOT NULL THEN
    SELECT * INTO v_existing_team FROM public.teams WHERE idempotency_key = v_clean_key LIMIT 1;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'ok', true,
        'already_completed', true,
        'team_id', v_existing_team.team_id,
        'team_name', v_existing_team.team_name,
        'track_id', v_existing_team.track_id,
        'problem_code', v_existing_team.problem_code,
        'academic_tier', v_existing_team.academic_tier,
        'fee_per_member', COALESCE(v_existing_team.fee_per_member, 500),
        'total_fee', COALESCE(v_existing_team.total_fee, 1500),
        'payment_token', v_existing_team.secret_passcode,
        'utr_number', v_existing_team.utr_number,
        'existing_receipt_sha256', v_existing_team.receipt_sha256
      );
    END IF;
  END IF;

  IF v_res_token IS NOT NULL THEN
    SELECT * INTO v_res_row FROM public.checkout_reservations WHERE reservation_token = v_res_token LIMIT 1;
  END IF;

  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
  v_max_cap := COALESCE(v_ev.max_teams_cap, 60);

  IF COALESCE(v_ev.round2_payment_open, false) = false THEN
    RETURN jsonb_build_object('ok', false, 'status_code', 403, 'code', 'EXPIRED_WITH_UTR', 'error', 'Live UPI payments are currently paused by the organizing committee.');
  END IF;

  v_win := public.get_window_status();
  IF NOT COALESCE((v_win->>'registration_open')::BOOLEAN, false) THEN
    RETURN jsonb_build_object('ok', false, 'status_code', 403, 'code', 'EXPIRED_WITH_UTR', 'error', 'Registration window is closed.');
  END IF;

  IF v_res_row.reservation_token IS NOT NULL AND (v_res_row.status = 'EXPIRED' OR (v_res_row.expires_at IS NOT NULL AND v_res_row.expires_at <= NOW())) THEN
    RETURN jsonb_build_object('ok', false, 'status_code', 409, 'code', 'EXPIRED_WITH_UTR', 'error', 'Checkout hold expired. Do not make a new payment; submit existing payment evidence for coordinator reconciliation if already transferred.');
  END IF;

  IF LENGTH(v_clean_utr) <> 12 OR v_clean_utr !~ '^[0-9]+$' THEN
    RETURN jsonb_build_object('ok', false, 'status_code', 400, 'error', 'Payment transaction reference (UTR) must be exactly 12 numeric digits.');
  END IF;

  SELECT team_id INTO v_dup_team_id
  FROM public.teams
  WHERE utr_number = v_clean_utr AND round1_status <> 'rejected'
  LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('ok', false, 'status_code', 409, 'error', 'Duplicate transaction reference: UTR ' || v_clean_utr || ' is already registered with Team ' || v_dup_team_id || '.');
  END IF;

  v_val := public._validate_and_normalize_team_draft(p_team_name, p_track_id, p_problem_code, p_team_size, p_members, v_res_token);
  IF NOT COALESCE((v_val->>'valid')::BOOLEAN, false) THEN
    RETURN jsonb_build_object('ok', false, 'status_code', 400, 'error', v_val->>'error');
  END IF;

  SELECT COUNT(*) INTO v_teams_count FROM public.teams WHERE round1_status <> 'rejected';
  SELECT COUNT(*) INTO v_other_holds
  FROM public.checkout_reservations
  WHERE status = 'PENDING'
    AND expires_at > NOW()
    AND reservation_token <> COALESCE(v_res_token, '');

  RETURN jsonb_build_object(
    'ok', true,
    'already_completed', false,
    'existing_drive_file_id', CASE
      WHEN v_res_row.utr_number = v_clean_utr
        AND (v_clean_sha IS NULL OR v_res_row.receipt_sha256 IS NULL OR v_res_row.receipt_sha256 = v_clean_sha)
      THEN v_res_row.receipt_drive_file_id
      ELSE NULL
    END,
    'existing_receipt_sha256', v_res_row.receipt_sha256,
    'fee_per_member', COALESCE(v_res_row.fee_per_member, v_ev.round2_fee_per_member, 500),
    'total_fee', COALESCE(v_res_row.total_fee, 3 * COALESCE(v_res_row.fee_per_member, v_ev.round2_fee_per_member, 500)),
    'capacity_reached', (v_teams_count + v_other_holds) >= v_max_cap
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.save_reservation_receipt(
  p_reservation_token TEXT,
  p_utr_number TEXT,
  p_drive_file_id TEXT,
  p_receipt_sha256 TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NULLIF(TRIM(COALESCE(p_reservation_token, '')), '') IS NULL THEN
    RETURN;
  END IF;
  UPDATE public.checkout_reservations
  SET utr_number = TRIM(p_utr_number),
      receipt_drive_file_id = TRIM(p_drive_file_id),
      receipt_sha256 = COALESCE(NULLIF(LOWER(TRIM(COALESCE(p_receipt_sha256, ''))), ''), receipt_sha256),
      updated_at = NOW()
  WHERE reservation_token = UPPER(TRIM(p_reservation_token))
    AND status IN ('PENDING', 'EXPIRED', 'EXPIRED_WITH_UTR');
END;
$$;

-- 5. Safe Reconciliation Logger (Never creates a team or sets verified status)
CREATE OR REPLACE FUNCTION public.log_payment_reconciliation(
  p_team_name TEXT,
  p_track_id TEXT,
  p_problem_code TEXT,
  p_members JSONB,
  p_utr_number TEXT,
  p_drive_file_id TEXT,
  p_receipt_sha256 TEXT DEFAULT NULL,
  p_reservation_token TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_clean_utr TEXT := TRIM(COALESCE(p_utr_number, ''));
  v_clean_key TEXT := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
  v_res_token TEXT := NULLIF(UPPER(TRIM(COALESCE(p_reservation_token, ''))), '');
  v_clean_sha TEXT := NULLIF(LOWER(TRIM(COALESCE(p_receipt_sha256, ''))), '');
  v_ev RECORD;
  v_existing public.checkout_reservations%ROWTYPE;
BEGIN
  PERFORM pg_advisory_xact_lock(74218932);
  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;

  IF v_clean_key IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.checkout_reservations
    WHERE idempotency_key = v_clean_key AND status = 'EXPIRED_WITH_UTR'
    LIMIT 1;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', true,
        'reconciliation_logged', true,
        'seat_confirmed', false,
        'is_paid_verified', false,
        'utr_number', v_existing.utr_number,
        'message', 'Payment reconciliation evidence already recorded for UTR ' || COALESCE(v_existing.utr_number, v_clean_utr) || '.'
      );
    END IF;
  END IF;

  IF v_res_token IS NOT NULL THEN
    UPDATE public.checkout_reservations
    SET status = 'EXPIRED_WITH_UTR',
        utr_number = v_clean_utr,
        receipt_drive_file_id = COALESCE(NULLIF(TRIM(p_drive_file_id), ''), receipt_drive_file_id),
        receipt_sha256 = COALESCE(v_clean_sha, receipt_sha256),
        draft_payload = jsonb_build_object(
          'team_name', TRIM(p_team_name),
          'track_id', TRIM(p_track_id),
          'problem_code', TRIM(p_problem_code),
          'members', p_members,
          'reason', COALESCE(p_reason, 'Reconciliation evidence submitted')
        ),
        updated_at = NOW()
    WHERE reservation_token = v_res_token;
  END IF;

  IF NOT FOUND THEN
    INSERT INTO public.checkout_reservations (
      reservation_token, idempotency_key, member_emails, member_phones,
      draft_payload, utr_number, receipt_drive_file_id, receipt_sha256,
      fee_per_member, total_fee, status, expires_at
    ) VALUES (
      'REC-' || UPPER(SUBSTRING(ENCODE(gen_random_bytes(5), 'hex') FROM 1 FOR 10)),
      v_clean_key,
      ARRAY(SELECT LOWER(TRIM(m->>'email')) FROM jsonb_array_elements(COALESCE(p_members, '[]'::JSONB)) m),
      ARRAY(SELECT RIGHT(REGEXP_REPLACE(COALESCE(m->>'phone', ''), '[^0-9]', '', 'g'), 10) FROM jsonb_array_elements(COALESCE(p_members, '[]'::JSONB)) m),
      jsonb_build_object('team_name', TRIM(p_team_name), 'track_id', TRIM(p_track_id), 'problem_code', TRIM(p_problem_code), 'members', p_members, 'reason', COALESCE(p_reason, 'Reconciliation evidence submitted')),
      v_clean_utr,
      NULLIF(TRIM(p_drive_file_id), ''),
      v_clean_sha,
      COALESCE(v_ev.round2_fee_per_member, 500),
      3 * COALESCE(v_ev.round2_fee_per_member, 500),
      'EXPIRED_WITH_UTR',
      NOW()
    )
    ON CONFLICT (idempotency_key) DO UPDATE SET
      status = 'EXPIRED_WITH_UTR',
      utr_number = EXCLUDED.utr_number,
      receipt_drive_file_id = COALESCE(EXCLUDED.receipt_drive_file_id, public.checkout_reservations.receipt_drive_file_id),
      receipt_sha256 = COALESCE(EXCLUDED.receipt_sha256, public.checkout_reservations.receipt_sha256),
      draft_payload = EXCLUDED.draft_payload,
      updated_at = NOW();
  END IF;

  INSERT INTO public.admin_audit_logs (actor_email, action, details)
  VALUES (
    'system:checkout_reconciliation',
    'EXPIRED_OR_FULL_UTR_RECONCILIATION',
    jsonb_build_object(
      'team_name', TRIM(p_team_name),
      'utr', v_clean_utr,
      'drive_file_id', p_drive_file_id,
      'receipt_sha256', v_clean_sha,
      'reservation_token', v_res_token
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'idempotent_replay', false,
    'reconciliation_logged', true,
    'seat_confirmed', false,
    'is_paid_verified', false,
    'utr_number', v_clean_utr,
    'message', 'Payment evidence for UTR ' || v_clean_utr || ' recorded for coordinator reconciliation.'
  );
END;
$$;

-- 6. Upgrade complete_paid_registration (historical fee snapshot, city/state, receipt_sha256)
CREATE OR REPLACE FUNCTION public.complete_paid_registration(
  p_team_name TEXT,
  p_track_id TEXT,
  p_problem_code TEXT,
  p_team_size INT,
  p_members JSONB,
  p_ppt_passcode_plain TEXT,
  p_utr_number TEXT,
  p_screenshot_url TEXT,
  p_drive_file_id TEXT DEFAULT NULL,
  p_reservation_token TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_receipt_sha256 TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_ev RECORD;
  v_win JSONB;
  v_val JSONB;
  v_res_row public.checkout_reservations%ROWTYPE;
  v_seq_val INT;
  v_team_id TEXT;
  v_r2_passcode TEXT;
  v_passcode_hash TEXT;
  v_clean_utr TEXT := TRIM(COALESCE(p_utr_number, ''));
  v_clean_key TEXT := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
  v_res_token TEXT := NULLIF(UPPER(TRIM(COALESCE(p_reservation_token, ''))), '');
  v_clean_sha TEXT := NULLIF(LOWER(TRIM(COALESCE(p_receipt_sha256, ''))), '');
  v_existing_team RECORD;
  v_dup_team_id TEXT;
  v_teams_count INT := 0;
  v_other_holds INT := 0;
  v_max_cap INT := 60;
  v_fee_per_member INT := 500;
  v_total_fee INT := 1500;
  v_computed_tier TEXT;
  v_final_screenshot_url TEXT;
  v_member JSONB;
  v_member_level TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(74218932);

  IF v_clean_key IS NOT NULL THEN
    SELECT * INTO v_existing_team FROM public.teams WHERE idempotency_key = v_clean_key LIMIT 1;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', true,
        'team_id', v_existing_team.team_id,
        'team_name', v_existing_team.team_name,
        'track_id', v_existing_team.track_id,
        'problem_code', v_existing_team.problem_code,
        'academic_tier', v_existing_team.academic_tier,
        'fee_per_member', COALESCE(v_existing_team.fee_per_member, 500),
        'total_fee', COALESCE(v_existing_team.total_fee, 1500),
        'payment_token', v_existing_team.secret_passcode,
        'utr_number', v_existing_team.utr_number,
        'receipt_sha256', v_existing_team.receipt_sha256,
        'payment_status', 'PENDING_VERIFICATION',
        'message', E'Registration submitted successfully!\nYour payment evidence has been received and is awaiting verification by the organizing committee. You will receive an official confirmation email once your payment is verified.'
      );
    END IF;
  END IF;

  IF v_res_token IS NOT NULL THEN
    SELECT * INTO v_res_row FROM public.checkout_reservations WHERE reservation_token = v_res_token LIMIT 1;
  END IF;

  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
  v_max_cap := COALESCE(v_ev.max_teams_cap, 60);
  v_fee_per_member := COALESCE(v_res_row.fee_per_member, v_ev.round2_fee_per_member, 500);
  v_total_fee := COALESCE(v_res_row.total_fee, 3 * v_fee_per_member);

  IF COALESCE(v_ev.round2_payment_open, false) = false THEN
    RETURN jsonb_build_object('success', false, 'status_code', 403, 'code', 'EXPIRED_WITH_UTR', 'error', 'Live UPI payments are currently paused by the organizing committee.');
  END IF;

  v_win := public.get_window_status();
  IF NOT COALESCE((v_win->>'registration_open')::BOOLEAN, false) THEN
    RETURN jsonb_build_object('success', false, 'status_code', 403, 'code', 'EXPIRED_WITH_UTR', 'error', 'Registration window is currently closed.');
  END IF;

  IF v_res_row.reservation_token IS NOT NULL AND (v_res_row.status = 'EXPIRED' OR (v_res_row.expires_at IS NOT NULL AND v_res_row.expires_at <= NOW())) THEN
    RETURN jsonb_build_object('success', false, 'status_code', 409, 'code', 'EXPIRED_WITH_UTR', 'error', 'Checkout hold expired before completion.');
  END IF;

  IF LENGTH(v_clean_utr) <> 12 OR v_clean_utr !~ '^[0-9]+$' THEN
    RETURN jsonb_build_object('success', false, 'status_code', 400, 'error', 'Payment transaction reference (UTR) must be exactly 12 numeric digits.');
  END IF;

  IF NULLIF(TRIM(COALESCE(p_screenshot_url, '')), '') IS NULL AND NULLIF(TRIM(COALESCE(p_drive_file_id, '')), '') IS NULL THEN
    RETURN jsonb_build_object('success', false, 'status_code', 400, 'error', 'Payment screenshot proof is required to complete registration.');
  END IF;

  SELECT team_id INTO v_dup_team_id
  FROM public.teams
  WHERE utr_number = v_clean_utr AND round1_status <> 'rejected'
  LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('success', false, 'status_code', 409, 'error', 'Duplicate transaction reference: UTR ' || v_clean_utr || ' was already submitted by Team ' || v_dup_team_id || '.');
  END IF;

  v_val := public._validate_and_normalize_team_draft(p_team_name, p_track_id, p_problem_code, p_team_size, p_members, v_res_token);
  IF NOT COALESCE((v_val->>'valid')::BOOLEAN, false) THEN
    RETURN jsonb_build_object('success', false, 'status_code', 400, 'error', v_val->>'error');
  END IF;
  v_computed_tier := v_val->>'academic_tier';

  UPDATE public.checkout_reservations
  SET status = 'EXPIRED', updated_at = NOW()
  WHERE status = 'PENDING' AND expires_at <= NOW();

  SELECT COUNT(*) INTO v_teams_count FROM public.teams WHERE round1_status <> 'rejected';
  SELECT COUNT(*) INTO v_other_holds
  FROM public.checkout_reservations
  WHERE status = 'PENDING'
    AND expires_at > NOW()
    AND reservation_token <> COALESCE(v_res_token, '');

  IF (v_teams_count + v_other_holds) >= v_max_cap THEN
    RETURN jsonb_build_object(
      'success', false,
      'status_code', 409,
      'code', 'EXPIRED_WITH_UTR',
      'error', 'All ' || v_max_cap || ' team seats have now been claimed. Use reconciliation confirmation to log your UTR (' || v_clean_utr || ') for manual coordinator review.'
    );
  END IF;

  v_seq_val := nextval('public.vtx2_team_seq');
  v_team_id := 'VTX2-' || CASE WHEN v_seq_val < 1000 THEN LPAD(v_seq_val::TEXT, 3, '0') ELSE v_seq_val::TEXT END;
  v_r2_passcode := UPPER(SUBSTRING(ENCODE(gen_random_bytes(4), 'hex') FROM 1 FOR 6));
  v_passcode_hash := crypt(UPPER(TRIM(COALESCE(NULLIF(p_ppt_passcode_plain, ''), v_r2_passcode))), gen_salt('bf', 8));

  v_final_screenshot_url := CASE
    WHEN NULLIF(TRIM(COALESCE(p_drive_file_id, '')), '') IS NOT NULL
      THEN '/api/admin/action?op=file&teamId=' || v_team_id || '&fileId=' || TRIM(p_drive_file_id)
    ELSE TRIM(p_screenshot_url)
  END;

  INSERT INTO public.teams (
    team_id, team_name, track_id, problem_code, academic_tier, team_size,
    fee_per_member, total_fee,
    secret_passcode, ppt_passcode_hash, round1_status, is_shortlisted,
    shortlisted_at, payment_deadline, utr_number, payment_screenshot_url,
    round2_receipt_drive_file_id, receipt_sha256, is_paid_verified, idempotency_key, gas_sync_status
  ) VALUES (
    v_team_id, TRIM(p_team_name), TRIM(p_track_id), TRIM(p_problem_code), v_computed_tier, 3,
    v_fee_per_member, v_total_fee,
    v_r2_passcode, v_passcode_hash, 'pending', true,
    NOW(), NULL, v_clean_utr, v_final_screenshot_url,
    NULLIF(TRIM(p_drive_file_id), ''), v_clean_sha, false, v_clean_key, 'pending'
  );

  FOR v_member IN SELECT * FROM jsonb_array_elements(p_members)
  LOOP
    v_member_level := COALESCE(NULLIF(TRIM(v_member->>'level'), ''), 'UG');
    INSERT INTO public.members (
      team_id, role, name, email, phone, gender,
      college_name, college_city, college_state,
      department, year_of_study, level, degree, roll_no, organisation, designation
    ) VALUES (
      v_team_id,
      COALESCE(v_member->>'role', 'member'),
      COALESCE(NULLIF(TRIM(v_member->>'full_name'), ''), NULLIF(TRIM(v_member->>'name'), ''), 'Participant'),
      LOWER(TRIM(COALESCE(v_member->>'email', ''))),
      RIGHT(REGEXP_REPLACE(COALESCE(v_member->>'phone', ''), '[^0-9]', '', 'g'), 10),
      COALESCE(NULLIF(TRIM(v_member->>'gender'), ''), 'Not Specified'),
      CASE WHEN LOWER(v_member_level) = 'working professional' THEN NULL ELSE NULLIF(TRIM(COALESCE(v_member->>'college_name', '')), '') END,
      CASE WHEN LOWER(v_member_level) = 'working professional' THEN NULL ELSE NULLIF(TRIM(COALESCE(v_member->>'college_city', '')), '') END,
      CASE WHEN LOWER(v_member_level) = 'working professional' THEN NULL ELSE NULLIF(TRIM(COALESCE(v_member->>'college_state', '')), '') END,
      CASE WHEN LOWER(v_member_level) = 'working professional' THEN NULL ELSE NULLIF(TRIM(COALESCE(v_member->>'department', '')), '') END,
      CASE WHEN LOWER(v_member_level) = 'working professional' THEN NULL ELSE NULLIF(TRIM(COALESCE(v_member->>'year_of_study', '')), '') END,
      v_member_level,
      NULLIF(TRIM(COALESCE(v_member->>'degree', '')), ''),
      NULLIF(TRIM(COALESCE(v_member->>'roll_no', '')), ''),
      NULLIF(TRIM(COALESCE(v_member->>'organisation', '')), ''),
      NULLIF(TRIM(COALESCE(v_member->>'designation', '')), '')
    );
  END LOOP;

  IF v_res_token IS NOT NULL THEN
    UPDATE public.checkout_reservations
    SET status = 'COMPLETED',
        completed_team_id = v_team_id,
        utr_number = v_clean_utr,
        receipt_drive_file_id = COALESCE(NULLIF(TRIM(p_drive_file_id), ''), receipt_drive_file_id),
        receipt_sha256 = COALESCE(v_clean_sha, receipt_sha256),
        receipt_url = v_final_screenshot_url,
        updated_at = NOW()
    WHERE reservation_token = v_res_token;
  END IF;

  INSERT INTO public.sync_jobs (job_type, team_id, status, payload_summary)
  VALUES ('REGISTER_SYNC', v_team_id, 'PENDING', jsonb_build_object('team_id', v_team_id, 'team_name', TRIM(p_team_name), 'utr', v_clean_utr));

  RETURN jsonb_build_object(
    'success', true,
    'idempotent_replay', false,
    'team_id', v_team_id,
    'team_name', TRIM(p_team_name),
    'track_id', TRIM(p_track_id),
    'problem_code', TRIM(p_problem_code),
    'academic_tier', v_computed_tier,
    'fee_per_member', v_fee_per_member,
    'total_fee', v_total_fee,
    'payment_token', v_r2_passcode,
    'utr_number', v_clean_utr,
    'receipt_sha256', v_clean_sha,
    'payment_status', 'PENDING_VERIFICATION',
    'message', E'Registration submitted successfully!\nYour payment evidence has been received and is awaiting verification by the organizing committee. You will receive an official confirmation email once your payment is verified.'
  );
END;
$$;

-- 7. Harden Legacy Recovery RPCs
CREATE OR REPLACE FUNCTION public.verify_round2_gatekeeper(p_team_id TEXT, p_passcode TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_team RECORD;
  v_ev RECORD;
  v_fee_per_head INT := 500;
  v_is_legacy BOOLEAN := false;
BEGIN
  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
  IF FOUND THEN
    v_fee_per_head := COALESCE(v_ev.round2_fee_per_member, 500);
  END IF;

  SELECT * INTO v_team
  FROM public.teams
  WHERE UPPER(team_id) = UPPER(TRIM(p_team_id))
    AND UPPER(secret_passcode) = UPPER(TRIM(p_passcode))
    AND round1_status <> 'rejected';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Invalid Team ID or recovery token, or team registration was rejected.');
  END IF;

  IF NOT COALESCE(v_team.is_shortlisted, false) THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Legacy payment access is not yet authorized for this team. Contact vlsireseachlab@siet.ac.in.');
  END IF;

  v_is_legacy := (v_team.idempotency_key IS NULL)
    OR (v_team.payment_deadline IS NOT NULL AND v_team.payment_deadline > NOW() AND NOT COALESCE(v_team.is_paid_verified, false));

  IF NOT v_is_legacy THEN
    RETURN jsonb_build_object(
      'valid', false,
      'is_legacy_eligible', false,
      'error', 'Team ' || v_team.team_id || ' registered via unified checkout and is not eligible for legacy recovery.'
    );
  END IF;

  IF v_team.payment_deadline IS NOT NULL AND v_team.payment_deadline <= NOW() AND NOT COALESCE(v_team.is_paid_verified, false) THEN
    RETURN jsonb_build_object(
      'valid', false,
      'is_expired', true,
      'is_legacy_eligible', true,
      'error', 'The payment deadline for Team ' || v_team.team_id || ' has expired. Contact vlsireseachlab@siet.ac.in.'
    );
  END IF;

  IF COALESCE(v_ev.round2_payment_open, false) = false THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Live UPI payments are currently paused by the organizing committee.');
  END IF;

  v_fee_per_head := COALESCE(v_team.fee_per_member, v_fee_per_head);

  RETURN jsonb_build_object(
    'valid', true,
    'is_legacy_eligible', true,
    'team_id', v_team.team_id,
    'team_name', v_team.team_name,
    'team_size', v_team.team_size,
    'fee_per_member', v_fee_per_head,
    'total_fee', COALESCE(v_team.total_fee, v_team.team_size * v_fee_per_head),
    'is_paid_verified', v_team.is_paid_verified,
    'submitted_utr', v_team.utr_number,
    'payment_deadline', v_team.payment_deadline
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_round2_payment(
  p_team_id TEXT,
  p_passcode TEXT,
  p_utr_number TEXT,
  p_screenshot_url TEXT,
  p_drive_file_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_team RECORD;
  v_ev RECORD;
  v_clean_utr TEXT := TRIM(COALESCE(p_utr_number, ''));
  v_dup_team_id TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(74218932);

  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
  IF COALESCE(v_ev.round2_payment_open, false) = false THEN
    RETURN jsonb_build_object('success', false, 'error', 'Live UPI payments are currently paused by the organizing committee.');
  END IF;

  SELECT * INTO v_team
  FROM public.teams
  WHERE UPPER(team_id) = UPPER(TRIM(p_team_id))
    AND UPPER(secret_passcode) = UPPER(TRIM(p_passcode))
    AND is_shortlisted = true
    AND round1_status <> 'rejected';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid credentials or payment access not granted.');
  END IF;

  IF COALESCE(v_team.is_paid_verified, false) = true THEN
    RETURN jsonb_build_object('success', false, 'error', 'Payment for Team ' || v_team.team_id || ' has already been verified. Duplicate uploads are locked.');
  END IF;

  IF v_team.payment_deadline IS NOT NULL AND v_team.payment_deadline <= NOW() THEN
    RETURN jsonb_build_object('success', false, 'error', 'The granted legacy payment deadline has expired for Team ' || v_team.team_id || '.');
  END IF;

  IF LENGTH(v_clean_utr) <> 12 OR v_clean_utr !~ '^[0-9]+$' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Payment transaction reference (UTR) must be 12 digits.');
  END IF;

  SELECT team_id INTO v_dup_team_id
  FROM public.teams
  WHERE utr_number = v_clean_utr AND team_id <> v_team.team_id AND round1_status <> 'rejected'
  LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Duplicate UTR: already registered with Team ' || v_dup_team_id || '.');
  END IF;

  UPDATE public.teams
  SET utr_number = v_clean_utr,
      payment_screenshot_url = p_screenshot_url,
      round2_receipt_drive_file_id = COALESCE(p_drive_file_id, round2_receipt_drive_file_id),
      is_paid_verified = false,
      updated_at = NOW()
  WHERE team_id = v_team.team_id;

  INSERT INTO public.sync_jobs (job_type, team_id, status, payload_summary)
  VALUES ('STATUS_SHEET_SYNC', v_team.team_id, 'PENDING', jsonb_build_object('team_id', v_team.team_id, 'utr', v_clean_utr));

  RETURN jsonb_build_object(
    'success', true,
    'message', E'Registration submitted successfully!\nYour payment evidence has been received and is awaiting verification by the organizing committee. You will receive an official confirmation email once your payment is verified.'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.recover_team_identity(
  p_email TEXT,
  p_phone TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_email TEXT := LOWER(TRIM(COALESCE(p_email, '')));
  v_phone TEXT := RIGHT(REGEXP_REPLACE(COALESCE(p_phone, ''), '[^0-9]', '', 'g'), 10);
  v_team RECORD;
  v_ev RECORD;
  v_is_legacy BOOLEAN := false;
BEGIN
  IF v_email = '' OR LENGTH(v_phone) < 10 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Both registered email and 10-digit mobile number are required.');
  END IF;

  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;

  SELECT t.team_id, t.team_name, t.track_id, t.problem_code, t.team_size, t.secret_passcode,
         t.is_shortlisted, t.is_paid_verified, t.utr_number, t.payment_deadline, t.round1_status,
         t.idempotency_key, t.fee_per_member, t.total_fee
  INTO v_team
  FROM public.members m
  JOIN public.teams t ON t.team_id = m.team_id
  WHERE LOWER(TRIM(m.email)) = v_email
    AND RIGHT(REGEXP_REPLACE(m.phone, '[^0-9]', '', 'g'), 10) = v_phone
    AND t.round1_status <> 'rejected'
  ORDER BY t.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'No active team found matching both that email and phone number.');
  END IF;

  v_is_legacy := (v_team.idempotency_key IS NULL)
    OR (v_team.payment_deadline IS NOT NULL AND v_team.payment_deadline > NOW() AND NOT COALESCE(v_team.is_paid_verified, false));

  RETURN jsonb_build_object(
    'success', true,
    'team_id', v_team.team_id,
    'team_name', v_team.team_name,
    'track_id', v_team.track_id,
    'problem_code', v_team.problem_code,
    'team_size', v_team.team_size,
    'fee_per_member', COALESCE(v_team.fee_per_member, v_ev.round2_fee_per_member, 500),
    'total_fee', COALESCE(v_team.total_fee, v_team.team_size * COALESCE(v_team.fee_per_member, v_ev.round2_fee_per_member, 500)),
    'payment_token', CASE WHEN v_team.is_shortlisted AND v_is_legacy THEN v_team.secret_passcode ELSE NULL END,
    'is_legacy_eligible', v_is_legacy,
    'is_shortlisted', v_team.is_shortlisted,
    'is_paid_verified', v_team.is_paid_verified,
    'submitted_utr', v_team.utr_number,
    'payment_deadline', v_team.payment_deadline
  );
END;
$$;

-- 8. Admin Controls: Grant Access (with hours + cap guard), Verify/Update Status (with cap guard), Event State (clean clock reset)
CREATE OR REPLACE FUNCTION public.admin_grant_payment_access(
  p_team_id TEXT,
  p_hours INT DEFAULT 36
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_team RECORD;
  v_existing RECORD;
  v_ev RECORD;
  v_active_count INT := 0;
  v_max_cap INT := 60;
  v_deadline TIMESTAMPTZ := NOW() + MAKE_INTERVAL(hours => GREATEST(1, LEAST(720, COALESCE(p_hours, 36))));
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  PERFORM pg_advisory_xact_lock(74218932);
  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
  v_max_cap := COALESCE(v_ev.max_teams_cap, 60);

  SELECT * INTO v_existing FROM public.teams WHERE UPPER(team_id) = UPPER(TRIM(p_team_id));
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Team not found.');
  END IF;

  IF v_existing.round1_status = 'rejected' THEN
    SELECT COUNT(*) INTO v_active_count FROM public.teams WHERE round1_status <> 'rejected';
    IF v_active_count >= v_max_cap THEN
      RETURN jsonb_build_object('success', false, 'error', 'Cannot restore rejected team: max ' || v_max_cap || '-team capacity already reached.');
    END IF;
  END IF;

  UPDATE public.teams
  SET is_shortlisted = true,
      shortlisted_at = COALESCE(shortlisted_at, NOW()),
      payment_deadline = v_deadline,
      fee_per_member = COALESCE(fee_per_member, v_ev.round2_fee_per_member, 500),
      total_fee = COALESCE(total_fee, COALESCE(team_size, 3) * COALESCE(fee_per_member, v_ev.round2_fee_per_member, 500)),
      round1_status = CASE WHEN round1_status = 'rejected' THEN 'pending' ELSE round1_status END,
      updated_at = NOW()
  WHERE team_id = v_existing.team_id
  RETURNING * INTO v_team;

  INSERT INTO public.admin_audit_logs (actor_email, action, target_team_id, details)
  VALUES (
    COALESCE(auth.jwt()->>'email', 'service_role'),
    'GRANT_PAYMENT_ACCESS',
    v_team.team_id,
    jsonb_build_object('hours', COALESCE(p_hours, 36), 'payment_deadline', v_deadline)
  );

  INSERT INTO public.sync_jobs (job_type, team_id, status, payload_summary)
  VALUES ('STATUS_SHEET_SYNC', v_team.team_id, 'PENDING', jsonb_build_object('team_id', v_team.team_id, 'event', 'PAYMENT_ACCESS_GRANTED'));

  RETURN jsonb_build_object(
    'success', true,
    'team_id', v_team.team_id,
    'is_shortlisted', true,
    'payment_deadline', v_team.payment_deadline
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_verify_round2_payment(
  p_team_id TEXT,
  p_verified BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_existing RECORD;
  v_team RECORD;
  v_ev RECORD;
  v_active_count INT := 0;
  v_max_cap INT := 60;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  PERFORM pg_advisory_xact_lock(74218932);
  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
  v_max_cap := COALESCE(v_ev.max_teams_cap, 60);

  SELECT * INTO v_existing FROM public.teams WHERE UPPER(team_id) = UPPER(TRIM(p_team_id));
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Team not found.');
  END IF;

  IF p_verified AND v_existing.round1_status = 'rejected' THEN
    SELECT COUNT(*) INTO v_active_count FROM public.teams WHERE round1_status <> 'rejected';
    IF v_active_count >= v_max_cap THEN
      RETURN jsonb_build_object('success', false, 'error', 'Cannot verify/restore rejected team: max ' || v_max_cap || '-team capacity is already full.');
    END IF;
  END IF;

  UPDATE public.teams
  SET is_paid_verified = p_verified,
      round1_status = CASE WHEN p_verified THEN 'shortlisted' ELSE 'pending' END,
      is_shortlisted = true,
      fee_per_member = COALESCE(fee_per_member, v_ev.round2_fee_per_member, 500),
      total_fee = COALESCE(total_fee, COALESCE(team_size, 3) * COALESCE(fee_per_member, v_ev.round2_fee_per_member, 500)),
      updated_at = NOW()
  WHERE team_id = v_existing.team_id
  RETURNING team_id, is_paid_verified, round1_status, fee_per_member, total_fee INTO v_team;

  INSERT INTO public.admin_audit_logs (actor_email, action, target_team_id, details)
  VALUES (
    COALESCE(auth.jwt()->>'email', 'service_role'),
    CASE WHEN p_verified THEN 'VERIFY_PAYMENT_CONFIRMED' ELSE 'MARK_PAYMENT_PENDING' END,
    v_team.team_id,
    jsonb_build_object('is_paid_verified', p_verified)
  );

  INSERT INTO public.sync_jobs (job_type, team_id, status, payload_summary)
  VALUES ('STATUS_SHEET_SYNC', v_team.team_id, 'PENDING', jsonb_build_object('team_id', v_team.team_id, 'event', CASE WHEN p_verified THEN 'CONFIRMED' ELSE 'PENDING_VERIFICATION' END));

  RETURN jsonb_build_object(
    'success', true,
    'team_id', v_team.team_id,
    'is_paid_verified', v_team.is_paid_verified,
    'round1_status', v_team.round1_status,
    'fee_per_member', v_team.fee_per_member,
    'total_fee', v_team.total_fee
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_team_status(
  p_team_id TEXT,
  p_status TEXT,
  p_is_shortlisted BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_team RECORD;
  v_ev RECORD;
  v_active_count INT := 0;
  v_max_cap INT := 60;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  PERFORM pg_advisory_xact_lock(74218932);
  SELECT * INTO v_ev FROM public.event_state WHERE id = 1;
  v_max_cap := COALESCE(v_ev.max_teams_cap, 60);

  SELECT * INTO v_team FROM public.teams WHERE UPPER(team_id) = UPPER(TRIM(p_team_id));
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Team not found.');
  END IF;

  IF v_team.round1_status = 'rejected' AND p_status <> 'rejected' THEN
    SELECT COUNT(*) INTO v_active_count FROM public.teams WHERE round1_status <> 'rejected';
    IF v_active_count >= v_max_cap THEN
      RETURN jsonb_build_object('success', false, 'error', 'Cannot restore team from rejected: max ' || v_max_cap || '-team capacity is already filled.');
    END IF;
  END IF;

  UPDATE public.teams
  SET round1_status = p_status,
      is_shortlisted = p_is_shortlisted,
      is_paid_verified = CASE WHEN p_status = 'rejected' THEN false ELSE is_paid_verified END,
      updated_at = NOW()
  WHERE team_id = v_team.team_id;

  INSERT INTO public.admin_audit_logs (actor_email, action, target_team_id, details)
  VALUES (
    COALESCE(auth.jwt()->>'email', 'service_role'),
    'UPDATE_TEAM_STATUS',
    v_team.team_id,
    jsonb_build_object('status', p_status, 'is_shortlisted', p_is_shortlisted)
  );

  INSERT INTO public.sync_jobs (job_type, team_id, status, payload_summary)
  VALUES ('STATUS_SHEET_SYNC', v_team.team_id, 'PENDING', jsonb_build_object('team_id', v_team.team_id, 'event', p_status));

  RETURN jsonb_build_object(
    'success', true,
    'team_id', v_team.team_id,
    'round1_status', p_status,
    'is_shortlisted', p_is_shortlisted
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_event_state(
  p_round1_open BOOLEAN DEFAULT NULL,
  p_ppt_submission_open BOOLEAN DEFAULT NULL,
  p_round2_payment_open BOOLEAN DEFAULT NULL,
  p_round2_fee_per_member INT DEFAULT NULL,
  p_is_clock_public BOOLEAN DEFAULT NULL,
  p_clock_state TEXT DEFAULT NULL,
  p_live_announcement_text TEXT DEFAULT NULL,
  p_ppt_deadline_override TEXT DEFAULT NULL,
  p_registration_override TEXT DEFAULT NULL,
  p_ppt_window_end TIMESTAMPTZ DEFAULT NULL,
  p_registration_deadline TIMESTAMPTZ DEFAULT NULL,
  p_clock_start_timestamp TIMESTAMPTZ DEFAULT NULL,
  p_clock_end_timestamp TIMESTAMPTZ DEFAULT NULL,
  p_max_teams_cap INT DEFAULT NULL,
  p_payment_reservation_minutes INT DEFAULT NULL,
  p_clear_clock_timestamps BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_ev RECORD;
  v_should_clear_clock BOOLEAN := COALESCE(p_clear_clock_timestamps, false) OR (p_clock_state = 'STOPPED');
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  UPDATE public.event_state
  SET round1_open = COALESCE(p_round1_open, round1_open),
      ppt_submission_open = COALESCE(p_ppt_submission_open, ppt_submission_open),
      round2_payment_open = COALESCE(p_round2_payment_open, round2_payment_open),
      round2_fee_per_member = COALESCE(p_round2_fee_per_member, round2_fee_per_member),
      is_clock_public = COALESCE(p_is_clock_public, is_clock_public),
      clock_state = COALESCE(p_clock_state, clock_state),
      live_announcement_text = COALESCE(p_live_announcement_text, live_announcement_text),
      ppt_deadline_override = COALESCE(p_ppt_deadline_override, ppt_deadline_override),
      registration_override = COALESCE(p_registration_override, registration_override),
      ppt_window_end = COALESCE(p_ppt_window_end, ppt_window_end),
      registration_deadline = COALESCE(p_registration_deadline, registration_deadline),
      clock_start_timestamp = CASE WHEN v_should_clear_clock THEN NULL ELSE COALESCE(p_clock_start_timestamp, clock_start_timestamp) END,
      clock_end_timestamp = CASE WHEN v_should_clear_clock THEN NULL ELSE COALESCE(p_clock_end_timestamp, clock_end_timestamp) END,
      max_teams_cap = COALESCE(p_max_teams_cap, max_teams_cap),
      payment_reservation_minutes = COALESCE(p_payment_reservation_minutes, payment_reservation_minutes),
      updated_at = NOW()
  WHERE id = 1
  RETURNING * INTO v_ev;

  INSERT INTO public.admin_audit_logs (actor_email, action, details)
  VALUES (
    COALESCE(auth.jwt()->>'email', 'service_role'),
    'UPDATE_EVENT_STATE',
    jsonb_build_object(
      'round1_open', v_ev.round1_open,
      'round2_payment_open', v_ev.round2_payment_open,
      'registration_override', v_ev.registration_override,
      'max_teams_cap', v_ev.max_teams_cap,
      'payment_reservation_minutes', v_ev.payment_reservation_minutes,
      'clock_state', v_ev.clock_state
    )
  );

  RETURN to_jsonb(v_ev);
END;
$$;

-- 9. Coordinator Roster, Sync Job Claim & Attendance Persistence RPCs
CREATE OR REPLACE FUNCTION public.get_coordinator_roster()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_roster JSONB;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  SELECT jsonb_agg(
    jsonb_build_object(
      'team_id', t.team_id,
      'team_name', t.team_name,
      'track_id', t.track_id,
      'problem_code', t.problem_code,
      'academic_tier', t.academic_tier,
      'team_size', t.team_size,
      'fee_per_member', COALESCE(t.fee_per_member, 500),
      'total_fee', COALESCE(t.total_fee, COALESCE(t.team_size, 3) * COALESCE(t.fee_per_member, 500)),
      'round1_status', t.round1_status,
      'is_shortlisted', t.is_shortlisted,
      'secret_passcode', t.secret_passcode,
      'ppt_pdf_drive_url', t.ppt_pdf_drive_url,
      'ppt_drive_file_id', t.ppt_drive_file_id,
      'ppt_file_name', t.ppt_file_name,
      'ppt_file_size_bytes', t.ppt_file_size_bytes,
      'ppt_page_count', t.ppt_page_count,
      'ppt_current_version', COALESCE(t.ppt_current_version, 0),
      'ppt_receipt_id', t.ppt_receipt_id,
      'extracted_slide_text', t.extracted_slide_text,
      'ppt_submitted_at', t.ppt_submitted_at,
      'shortlisted_at', t.shortlisted_at,
      'payment_deadline', t.payment_deadline,
      'utr_number', t.utr_number,
      'payment_screenshot_url', t.payment_screenshot_url,
      'round2_receipt_drive_file_id', t.round2_receipt_drive_file_id,
      'receipt_sha256', t.receipt_sha256,
      'is_paid_verified', t.is_paid_verified,
      'idempotency_key', t.idempotency_key,
      'gas_sync_status', COALESCE(t.gas_sync_status, 'pending'),
      'gas_last_error', t.gas_last_error,
      'drive_folder_url', t.drive_folder_url,
      'created_at', t.created_at,
      'members', (
        SELECT jsonb_agg(
          jsonb_build_object(
            'role', m.role,
            'full_name', m.name,
            'name', m.name,
            'email', m.email,
            'phone', m.phone,
            'gender', m.gender,
            'college_name', COALESCE(m.college_name, ''),
            'college_city', COALESCE(m.college_city, ''),
            'college_state', COALESCE(m.college_state, ''),
            'level', COALESCE(m.level, 'UG'),
            'degree', COALESCE(m.degree, ''),
            'department', COALESCE(m.department, ''),
            'year_of_study', COALESCE(m.year_of_study, ''),
            'roll_no', COALESCE(m.roll_no, ''),
            'organisation', COALESCE(m.organisation, ''),
            'designation', COALESCE(m.designation, '')
          ) ORDER BY (m.role = 'leader') DESC
        )
        FROM public.members m
        WHERE m.team_id = t.team_id
      )
    ) ORDER BY t.created_at DESC
  ) INTO v_roster
  FROM public.teams t;

  RETURN COALESCE(v_roster, '[]'::JSONB);
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_due_sync_jobs(p_limit INT DEFAULT 5)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_claimed JSONB := '[]'::JSONB;
  v_job RECORD;
  v_team RECORD;
  v_members JSONB;
  v_backoff_secs INT;
BEGIN
  FOR v_job IN
    SELECT *
    FROM public.sync_jobs
    WHERE status IN ('PENDING', 'FAILED')
      AND job_type IN ('REGISTER_SYNC', 'STATUS_SHEET_SYNC', 'DELETE_SHEET_SYNC')
      AND attempts < max_attempts
      AND next_retry_at <= v_now
      AND (claimed_at IS NULL OR claimed_at < v_now - INTERVAL '90 seconds')
    ORDER BY next_retry_at ASC, created_at ASC
    LIMIT GREATEST(1, LEAST(10, p_limit))
    FOR UPDATE SKIP LOCKED
  LOOP
    v_backoff_secs := LEAST(21600, (30 * POWER(4, LEAST(v_job.attempts, 4)))::INT);

    UPDATE public.sync_jobs
    SET claimed_at = v_now,
        last_attempt_at = v_now,
        attempts = attempts + 1,
        next_retry_at = v_now + MAKE_INTERVAL(secs => v_backoff_secs),
        updated_at = v_now
    WHERE id = v_job.id;

    SELECT * INTO v_team FROM public.teams WHERE team_id = v_job.team_id;
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'role', m.role,
        'full_name', m.name,
        'name', m.name,
        'email', m.email,
        'phone', m.phone,
        'gender', m.gender,
        'college_name', COALESCE(m.college_name, ''),
        'college_city', COALESCE(m.college_city, ''),
        'college_state', COALESCE(m.college_state, ''),
        'level', COALESCE(m.level, 'UG'),
        'degree', COALESCE(m.degree, ''),
        'department', COALESCE(m.department, ''),
        'year_of_study', COALESCE(m.year_of_study, ''),
        'organisation', COALESCE(m.organisation, ''),
        'designation', COALESCE(m.designation, '')
      ) ORDER BY (m.role = 'leader') DESC
    ), '[]'::JSONB) INTO v_members
    FROM public.members m
    WHERE m.team_id = v_job.team_id;

    v_claimed := v_claimed || jsonb_build_object(
      'id', v_job.id,
      'job_type', v_job.job_type,
      'team_id', v_job.team_id,
      'attempts', v_job.attempts + 1,
      'team', CASE WHEN v_team.team_id IS NOT NULL THEN jsonb_build_object(
        'team_id', v_team.team_id,
        'team_name', v_team.team_name,
        'track_id', v_team.track_id,
        'problem_code', v_team.problem_code,
        'academic_tier', v_team.academic_tier,
        'fee_per_member', COALESCE(v_team.fee_per_member, 500),
        'total_fee', COALESCE(v_team.total_fee, 1500),
        'is_shortlisted', v_team.is_shortlisted,
        'is_paid_verified', v_team.is_paid_verified,
        'utr_number', v_team.utr_number,
        'round1_status', v_team.round1_status,
        'payment_deadline', v_team.payment_deadline
      ) ELSE NULL END,
      'members', v_members
    );
  END LOOP;

  RETURN v_claimed;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_attendance()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_map JSONB := '{}'::JSONB;
  v_row RECORD;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  FOR v_row IN SELECT * FROM public.team_attendance
  LOOP
    v_map := jsonb_set(
      v_map,
      ARRAY[v_row.team_id],
      jsonb_build_object(
        'checkin', v_row.checkin,
        'audit1', v_row.audit1,
        'audit2', v_row.audit2,
        'members', COALESCE(v_row.members, '{}'::JSONB),
        'updated_at', v_row.updated_at
      )
    );
  END LOOP;

  RETURN v_map;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_upsert_attendance(
  p_team_id TEXT,
  p_attendance JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_clean_team TEXT := UPPER(TRIM(COALESCE(p_team_id, '')));
  v_row public.team_attendance%ROWTYPE;
BEGIN
  IF NOT public.is_authorized_coordinator() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Authorized coordinator account required.';
  END IF;

  INSERT INTO public.team_attendance (
    team_id, checkin, audit1, audit2, members, updated_by, updated_at
  ) VALUES (
    v_clean_team,
    COALESCE((p_attendance->>'checkin')::BOOLEAN, false),
    COALESCE((p_attendance->>'audit1')::BOOLEAN, false),
    COALESCE((p_attendance->>'audit2')::BOOLEAN, false),
    COALESCE(p_attendance->'members', '{}'::JSONB),
    COALESCE(auth.jwt()->>'email', 'service_role'),
    NOW()
  )
  ON CONFLICT (team_id) DO UPDATE SET
    checkin = EXCLUDED.checkin,
    audit1 = EXCLUDED.audit1,
    audit2 = EXCLUDED.audit2,
    members = EXCLUDED.members,
    updated_by = EXCLUDED.updated_by,
    updated_at = NOW()
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'success', true,
    'team_id', v_row.team_id,
    'attendance', jsonb_build_object(
      'checkin', v_row.checkin,
      'audit1', v_row.audit1,
      'audit2', v_row.audit2,
      'members', v_row.members,
      'updated_at', v_row.updated_at
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_reset_team_sequence(p_next_val INT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_target INT;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied. Service role required.';
  END IF;

  SELECT GREATEST(
    COALESCE(p_next_val, 1),
    COALESCE((SELECT MAX((regexp_match(team_id, '(\d+)$'))[1]::INT) FROM public.teams), 1)
  ) INTO v_target;

  PERFORM setval('public.vtx2_team_seq', v_target, true);
  RETURN jsonb_build_object('success', true, 'vtx2_team_seq', v_target);
END;
$$;

-- 10. Explicit Privileges
REVOKE ALL ON FUNCTION public.reserve_checkout_slot(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_checkout_slot(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.preflight_paid_registration(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.preflight_paid_registration(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT, TEXT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.save_reservation_receipt(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_reservation_receipt(TEXT, TEXT, TEXT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.log_payment_reconciliation(TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_payment_reconciliation(TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.complete_paid_registration(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_paid_registration(TEXT, TEXT, TEXT, INT, JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.admin_grant_payment_access(TEXT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_grant_payment_access(TEXT, INT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_verify_round2_payment(TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_verify_round2_payment(TEXT, BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_update_team_status(TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_team_status(TEXT, TEXT, BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_update_event_state(BOOLEAN, BOOLEAN, BOOLEAN, INT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, INT, INT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_event_state(BOOLEAN, BOOLEAN, BOOLEAN, INT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, INT, INT, BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_coordinator_roster() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_coordinator_roster() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_get_attendance() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_attendance() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_upsert_attendance(TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_attendance(TEXT, JSONB) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_reset_team_sequence(INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reset_team_sequence(INT) TO service_role;

COMMIT;
