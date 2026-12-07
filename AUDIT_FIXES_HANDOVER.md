# VELTRAXX 2.0 — Audit Remediation & Verification Handover

- **Review Branch:** `fix/audit-remediation`
- **Base Commit (`main`):** `9a7b97d` (`fix(register): fix college selection, custom college entry & academic dropdowns in MemberCard`)
- **Workspace Policy Compliance:** Zero pushes to `origin`, zero commits/merges to `main`, zero production deploys, zero production SQL executions or data writes, zero GAS deployments, and zero participant emails/messages sent. All 5 pre-existing untracked owner files remain completely untouched.

---

## 1. Review Batch Commit Chain

1. **`16d8512` — Batch 1 (`fix(batch-1): harden registration form, checkout lifecycle, receipt validation, and legacy recovery`)**
   - Registration form (`CollegeSearchSelect`, `MemberCard`, `RegisterPage`, `academics.js`), checkout/retry lifecycle (`PaymentCheckoutPanel`, `receiptImage.js`, `Round2ConfirmPage`, `supabaseClient.js`), server endpoints (`api/_lib/supabaseAdmin.js`, `api/register.js`, `api/round2/upload-receipt.js`), and hardening test #20.
2. **`f3e9728` — Batch 2 (`fix(batch-2): coordinator portal, sync/drive cleanup, historical fees, and SQL 014 migrations`)**
   - Additive SQL migration & rollbacks (`backend_sql/014_audit_remediation.sql`, `backend_sql/014_rollback.sql`, `backend_sql/012_rollback.sql`), coordinator dashboard & exports (`TrackerPage.jsx`, `api.js`, `confirmationEmail.js`, `exportRoster.js`), Google Apps Script & sync/Drive/admin API (`Code.gs`, `gasClient.js`, `googleDrive.js`, `api/admin/action.js`, `.github/workflows/sync-drain.yml`), backup/restore scripts (`backup_supabase.mjs`, `restore_supabase.mjs`), and hardening test #21.
3. **`64811ad` — Batch 3 (`fix(batch-3): public pages live state, single-owner SEO, lazy scroll, gallery mapping, and dead file cleanup`)**
   - Public pages & SEO (`FaqSection.jsx`, `ScrollManager.jsx`, `SeoHead.jsx`, `seoData.js`, `NotFoundPage.jsx`, `AboutNationalExposure.jsx`, `publicApi.js`, `HeroSection.jsx`, `LiveArenaBanner.jsx`, `Navbar.jsx`), deletion of unused orphaned `ChallengeSection.jsx` and `PaymentStep.jsx`, and hardening test #22.
4. **`157abdd` — E2E Runtime Fixes (`fix(e2e): define isUnifiedMode in checkout panel and fix React attendance upsert timing`)**
   - Defined `isUnifiedMode` inside `PaymentCheckoutPanel.jsx` and computed `nextEntry` synchronously in `TrackerPage.jsx` before React state scheduling so `adminUpsertAttendance` persists every toggle reliably.

---

## 2. File Change Inventory (`9a7b97d..HEAD`)

### Modified (33 files)
- `.github/workflows/sync-drain.yml`
- `api/_lib/gasClient.js`
- `api/_lib/googleDrive.js`
- `api/_lib/supabaseAdmin.js`
- `api/admin/action.js`
- `api/register.js`
- `api/round2/upload-receipt.js`
- `backend_sql/012_rollback.sql`
- `google_apps_script/Code.gs`
- `scripts/backup_supabase.mjs`
- `scripts/restore_supabase.mjs`
- `src/components/FaqSection.jsx`
- `src/components/HeroSection.jsx`
- `src/components/LiveArenaBanner.jsx`
- `src/components/Navbar.jsx`
- `src/components/ScrollManager.jsx`
- `src/components/about/AboutNationalExposure.jsx`
- `src/components/common/SeoHead.jsx`
- `src/components/register/CollegeSearchSelect.jsx`
- `src/components/register/MemberCard.jsx`
- `src/components/register/PaymentCheckoutPanel.jsx`
- `src/data/academics.js`
- `src/data/seoData.js`
- `src/lib/api.js`
- `src/lib/confirmationEmail.js`
- `src/lib/exportRoster.js`
- `src/lib/publicApi.js`
- `src/lib/supabaseClient.js`
- `src/pages/NotFoundPage.jsx`
- `src/pages/RegisterPage.jsx`
- `src/pages/Round2ConfirmPage.jsx`
- `src/pages/TrackerPage.jsx`
- `tests/hardening.test.mjs`

### Added (3 implementation files + this handover)
- `backend_sql/014_audit_remediation.sql`
- `backend_sql/014_rollback.sql`
- `src/lib/receiptImage.js`
- `AUDIT_FIXES_HANDOVER.md`

### Deleted (2 unused files)
- `src/components/ChallengeSection.jsx` (confirmed zero imports across `src/`, `api/`, `scripts/`, `tests/`)
- `src/components/register/PaymentStep.jsx` (confirmed zero imports across `src/`, `api/`, `scripts/`, `tests/`)

### Preserved Untouched (5 pre-existing untracked owner files)
- `GooglePay_QR.png`
- `VELTRAXX_2.0_Problem_Statements_v2.pdf`
- `VELTRAXX_2.0_Rulebook_v2.pdf`
- `VELTRAXX_SINGLE_ROUND_MASTER_PLAN.md`
- `google_apps_script/backuped_file-thats-uploaded-to-drive.gs`

---

## 3. Complete Disposition Matrix (Items #1–#28 & First-Audit Additions)

| Audit Item | Category & Scope | Disposition | Verification & Notes |
| --- | --- | --- | --- |
| **#1** | Checkout hold expiry, open/resume status refresh, payment vs reconciliation separation | **Fixed Defect** | Separated `canMakeNewTransfer` vs `reconciliationOptIn`; live `getWindowStatus()` refresh on open, resume, and submit; controlled `EXPIRED_WITH_UTR` reconciliation path (`log_payment_reconciliation`) does not confirm seat or verify payment. Verified in tests #2, #20 & Chrome CDP. |
| **#2** | Custom college entry & `CollegeSearchSelect` functional state updates | **Fixed Defect** | Functional updates across level, degree, department, and college handlers (`commitMember` in `MemberCard.jsx`); tested listed, first-time custom, replace custom, no-results `Enter`, and mode switching in real Chrome CDP. |
| **#3** | City & State custom-college contract | **Fixed Defect** | Required for custom colleges client- and server-side, validated inline, round-tripped in checkout draft, persisted to `members.college_city` & `members.college_state` via SQL `014`, exported in CSV/XLSX cols 13–14, and rendered in GAS sheet. |
| **#4** | Working-professional leader impossible inheritance & unified academic profile resolution | **Fixed Defect** | `resolveMemberAcademicProfile` in `src/data/academics.js` disables `same_college` / `same_academics` when leader is Working Professional, exposes student inputs for teammates, unifies tier preview + payload, and renders compatible custom department drafts. Verified in tests #1, #20 & Chrome CDP. |
| **#5** | Receipt byte binding, corrupted image rejection, size/format errors & Drive hash reuse | **Fixed Defect** | Added `src/lib/receiptImage.js` (`prepareReceiptImageFile` canvas resize under 2 MB with readable evidence) + server container/EOF validation (`IHDR`/`IEND`, `FF D9`, WebP RIFF) + SHA-256 `receipt_sha256` binding (`api/round2/upload-receipt.js`). Verified in test #20 & Chrome CDP. |
| **#6** | Inline field errors, focus movement to first invalid field, and error summary | **Fixed Defect** | Inline field error messages + element IDs across `CollegeSearchSelect` / `MemberCard` / `RegisterPage`, `autoExpand` on validation error, and focus movement to first invalid input / accessible alert summary. Verified in Chrome CDP. |
| **#7** | Phone entry, `+91` paste, duplicate checks & server normalization | **Fixed Defect** | Shared `normalizeIndianPhone` used in `MemberCard` input, `RegisterPage` duplicate check, and server normalization in `api/register.js` + `api/round2/upload-receipt.js`. Verified in test #20 & Chrome CDP. |
| **#8** | Track & problem statement validation + URL param/draft precedence | **Fixed Defect** | Validates `(track_id, problem_code)` pairs client-side and server-side; explicit URL `?track=...&problem=...` applies cleanly alongside saved drafts. Verified in test #20. |
| **#9** | Confirmation screen reflects accepted snapshot | **Fixed Defect** | Success view in `RegisterPage.jsx` renders from `accepted_snapshot` returned by server rather than mutable draft form state. Verified in Chrome CDP. |
| **#10** | Read/write request parsing (`req.body`) & dynamic byte-limit messages | **Fixed Defect** | `readJsonBody` returns proper 400/413 with parsed fallback; `readBinaryBody` reports actual byte limit dynamically. Verified in test #20. |
| **#11** | Server retry idempotency (`EXPIRED_WITH_UTR`, lost response, interrupted upload, duplicate key) | **Fixed Defect** | `preflight_paid_registration`, `complete_paid_registration`, and `log_payment_reconciliation` handle replay idempotently by `idempotency_key` / `reservation_token` without creating duplicate teams or discarding UTR proof. Verified in test #2, #13, #20. |
| **#12** | Legacy recovery route (`/round2-confirm`) scoping & verified duplicate upload lock | **Fixed Defect** | Normalized phone lookup (`normalizeIndianPhone`), restricted via `verify_round2_gatekeeper` (`is_legacy_eligible`), read-only Verified view hides QR when `is_paid_verified`, uses `submitted_utr ?? utr_number`, rejects duplicate upload with HTTP 409. Verified in test #20. |
| **#13** | Tracker Roster Reject/Restore button polarity & Modal availability in Payment Ledger | **Fixed Defect** | Fixed inverted `!isRejected` label on Reject action and moved Unified Inspect Registration & Receipt Modal outside `ROUND1` tab so `View Image` in `ROUND2` works directly. Verified in Chrome CDP. |
| **#14** | Tracker receipt modal race condition & server-gated payment verification toggle | **Fixed Defect** | Added `receiptLoadSeqRef` stale-response guard + error short-circuit; `verifyingTeamId` gates `togglePaidVerified` on server confirmation before unlocking verified Gmail drafts. Verified in code & test #21. |
| **#15** | Leader-first member ordering across UI, emails, CSV/XLSX & GAS | **Fixed Defect** | Added `sortTeamMembersLeaderFirst` used across `TrackerPage.jsx`, `confirmationEmail.js`, `exportRoster.js`, and `api/admin/action.js`. Verified in test #21. |
| **#16** | Historical fee preservation (`fee_per_member`, `total_fee`), dynamic cap labels, & Gmail URL truncation guard | **Fixed Defect** | Persisted fee snapshots on `teams` and `checkout_reservations` (`014`), rendered historical totals in `TrackerPage` & `confirmationEmail.js`, enforced cap checks on restore, and added `gmailUrlTruncated` safe fallback when URL > 2000 chars. Verified in tests #15, #21 & Chrome CDP. |
| **#17** | Production/preview environment shield & local mock toggle parity | **Fixed Defect** | Fixed `isPreviewDeployment` (`vercelEnv === 'production'`, `VITE_USE_MOCK`, `VITE_ALLOW_PREVIEW_WRITES`) + server `assertServerWritable` across admin/cron routes. Verified in tests #14, #20, #21. |
| **#18** | Attendance check-in persistence & clock reset clearing stale timestamps | **Fixed Defect** | Added `team_attendance` table + RLS + `admin_get_attendance` / `admin_upsert_attendance` RPCs + API routes + persistent mock store + Confirmed-only toggle + fixed React state-updater timing (`157abdd`); `STOPPED` clears `clock_start_timestamp` & `clock_end_timestamp`. Verified in test #21 & Chrome CDP. |
| **#19** | CSV/XLSX export parity (blank year, Working Prof fields, City/State columns) | **Fixed Defect** | `exportRoster.js` and `TrackerPage.jsx` CSV match on 15 columns (`[0..12]` unchanged, `[13..14]` City/State), blank missing student years, and clean Working Professional org/designation fallback to DB columns. Verified in test #21. |
| **#20** | GAS webhook response validation, HMAC comparison, standalone spreadsheet error, & row sync | **Fixed Defect** | `gasClient.js` requires `{ success: true }` JSON (rejecting HTTP 200 HTML login pages) and clears `claimed_at` on skipped jobs; `Code.gs` uses constant-time compare, errors when row/spreadsheet missing, quotes numeric text safely, handles Working Prof + City/State, and adds `delete_team`. Verified in test #21. *(Live GAS deploy pending owner approval.)* |
| **#21** | Google Drive folder race deduplication, fallback receipt cleanup & partial delete failure reporting | **Fixed Defect** | `googleDrive.js` coalesces concurrent `ensureChildFolder` via `inflightFolders`, invalidates cache on delete, scans fallback `99_Private_Finance_And_PII` / `UTR_<utr>`, tracks `failedIds`, and `delete_team` purges completed `checkout_reservations` and returns HTTP 502 on partial Drive failures without dropping DB record. Verified in test #21. |
| **#22** | SQL `014` additive schema, overload cleanup, RLS policies, & non-destructive `012`/`014` rollbacks | **Fixed Defect / Risk Hardened** | Added `014_audit_remediation.sql` + `014_rollback.sql` and cleaned `012_rollback.sql` missing drops without breaking Test #8 assertions. Verified via contract test #21. *(Live DB migration pending owner approval.)* |
| **#23** | Backup & Restore scripts table parity + sequence sync + migration archive exclusion | **Fixed Defect** | Added `team_attendance` to `backup_supabase.mjs`, excluded `012+` from pre-012 archive copy (`!/^01[2-9]_/`), added `checkout_reservations`, `admin_audit_logs`, `team_attendance` & `admin_reset_team_sequence` call to `restore_supabase.mjs`. Verified in test #21. |
| **#24** | Helpdesk faculty contact emails missing in `FaqSection.jsx` | **Fixed Defect** | Passed `email={faculty.email}` (and `email={student.email}`) to `ContactActionGroup` so faculty coordinators without phone numbers have working `mailto:` actions. Verified in test #22 & Chrome CDP. |
| **#25** | Lazy-route hash scrolling & focus management (`ScrollManager.jsx`), off-home Navbar pill, & short mobile drawer scroll | **Fixed Defect** | `ScrollManager` uses `MutationObserver` + polling fallback for `<Suspense>` anchors and focuses scrolled target; `Navbar` navigates `/#pipeline` off-home and adds `overflow-y-auto` on mobile drawer. Verified in test #22 & Chrome CDP. |
| **#26** | Duplicate SEO head tags (`SeoHead.jsx`) & `/404` `noindex` coverage (`NotFoundPage.jsx`) | **Fixed Defect** | Made `SeoHead` single-owner DOM mutator (eliminates duplicate `<title>`, `<meta>`, `<link>` tags) and added `/404` `noindex, nofollow, noarchive` metadata (`seoData.js` + `NotFoundPage.jsx`). Verified via `npm run test:seo` (171/171) & Chrome CDP. |
| **#27** | `AboutNationalExposure` gallery lightbox index mismatch & Hero/LiveArenaBanner live status accuracy | **Fixed Defect** | Mapped lightbox index via `galleryItemsData.findIndex(g => g.src === item.image)`; added lightweight `getPublicWindowSnapshot()` to `publicApi.js` (zero Supabase SDK weight) so `HeroSection` + `LiveArenaBanner` reflect live capacity, paused/closed state, and `STOPPED`/`PAUSED` clock states accurately. Verified in test #22 & Chrome CDP. |
| **#28** | Dead code cleanup (`ChallengeSection.jsx`, `PaymentStep.jsx`) & PDF asset aliases | **Unused Code Removed / Intended Behavior Verified** | Removed orphaned `ChallengeSection.jsx` and `PaymentStep.jsx`; retained both `_v2` and unversioned PDF aliases in `public/downloads/` (required by `hardening.test.mjs` PDF hash parity test). |
| **First-Audit Additions** | Runtime `ReferenceError` in `PaymentCheckoutPanel` (`isUnifiedMode`), React deferred updater bug in `toggleAttendanceCheck`, cron preview shield & CI workflow failure swallowing | **Fixed Defect** | Caught `isUnifiedMode` and React `nextEntry` timing during real Chrome CDP E2E testing (`157abdd`); hardened `.github/workflows/sync-drain.yml` & `handleCronDrainRequest` HTTP 502/403 status handling. |

---

## 4. Migration Order & Rollback Runbook (For Owner Execution When Approved)

> **CRITICAL:** Do NOT run database migrations or production deployments without explicit Owner sign-off and a fresh backup (`node scripts/backup_supabase.mjs`).

1. **Pre-Migration Backup:**
   - Run `node scripts/backup_supabase.mjs` to capture pre-`014` snapshot locally outside the git repo.
2. **Apply Migration (`backend_sql/014_audit_remediation.sql`):**
   - Execute `backend_sql/014_audit_remediation.sql` in the target Supabase SQL Editor (additive columns, `team_attendance` table + RLS, upgraded RPCs with null-only fee backfill).
3. **Deploy Backend/Frontend & GAS Together:**
   - Merge/deploy updated Vite frontend, Vercel serverless handlers (`api/`), and `google_apps_script/Code.gs` (note `delete_team` action and `SPREADSHEET_ID` / `DRIVE_PARENT_FOLDER_ID` script property support).
   - Ensure GitHub Actions repository secrets (`CRON_SECRET`) and variables (`SYNC_ENDPOINT_URL`) are configured if scheduled sync drain workflow is enabled.
4. **Non-Destructive Rollback (if ever required):**
   - Execute `backend_sql/014_rollback.sql` (preserves all `teams`, `members`, `utr_number`, historical fee snapshots, and `team_attendance` data while dropping `014` RPC functions cleanly), then re-apply `012_single_round_conversion.sql` and `013_fix_checkout_record_and_admin_overload.sql` to restore prior RPC signatures.
   - Use `backend_sql/012_rollback.sql` only if rolling back the `012` single-round conversion cleanly.

---

## 5. Verification Evidence Observed (Local / Mock / Staging-Isolated)

All automated checks below were executed cleanly **after** the final code edit (`157abdd`):

1. **Unit & Integration Test Suite (`node --test tests/hardening.test.mjs`):**
   - **Result:** `22 passed, 0 failed` (`duration_ms: 2170.7ms`).
   - Covers: academic taxonomy, checkout hold vs paid commit, PDF validator, retired 410 endpoints, Drive concurrency & partial failure reporting, receipt byte/SHA-256 verification, global semaphore, SQL `010`/`011`/`012`/`014` & rollback contracts, GAS HTML/failure handling, concurrent registrations, team delete + reservation cleanup, confirmation emails + URL length guard, XLSX 15-col export parity, cron preview shield, backup/restore parity, and Batch 3 public/SEO/cleanup contracts.
2. **Production Build & Prerender (`npm run build`):**
   - **Result:** Passed cleanly (`vite build && node scripts/prerender.js`), generating `dist/` plus `8` static prerendered routes (`/`, `/about`, `/register`, `/privacy-policy`, `/round2-confirm`, `/submit-ppt`, `/404`, `/our_department`).
3. **4-Tier SEO & Prerender Audit (`npm run test:seo`):**
   - **Result:** `171 Passed, 0 Failed` across Tiers 1–4.
4. **Real Headless Chrome CDP End-to-End Verification (Local `vite preview` built with `VITE_USE_MOCK=true`):**
   - **Desktop (`1440x900`) & Mobile (`390x600`) Checks Passed (`ok: true`, 8 scenarios):**
     - `home_seo_single_owner_and_faculty_email`: Verified single `<title>`, `<meta name="description">`, `<link rel="canonical">`, and faculty `mailto:` link in `#faqs`.
     - `about_lightbox_index_and_offhome_lazy_hash_scroll`: Verified SEMICON India opens exact gallery item (`SEMICON India 2026 Delegation`) and `"Explore Architecture"` from `/about` navigates cleanly to `/#pipeline` with scroll.
     - `404_noindex_and_mobile_drawer_scroll`: Verified `/nonexistent-route-xyz` injects `noindex`, and short mobile drawer scrolls with `overflowY: auto`.
     - `custom_college_interactions_and_mode_switch`: Tested listed selection, no-results `Enter` custom mode prefill, editing/replacing custom college name + City/State, and switching cleanly back to list mode without leaking custom strings.
     - `validation_focus_movement`: Verified invalid form submit moves focus directly to `#team-name`.
     - `working_prof_leader_with_student_members_and_phone_norm`: Verified `+91` paste normalization, disabled Same-as-Leader switches when leader is Working Professional, and open student fields for teammates.
     - `checkout_corrupt_error_replace_and_confirmation_snapshot`: Verified corrupt PNG shows inline upload error, valid PNG preview + replacement upload succeeds, and accepted snapshot confirmation renders `₹1,500`.
     - `tracker_ledger_modal_attendance_persistence_and_clock_reset`: Verified Payment Ledger `View Image` modal opens, changing global fee to `700` preserves historical `₹1,500` on existing team row, `Desk Check-in` attendance persists across full page reload, and `RESET CLOCK` sets `clock_state: "STOPPED"` with cleared timestamps.

---

## 6. Deferred Live Actions Requiring Explicit Owner Approval

The following actions were intentionally **NOT** performed in this offline audit remediation pass:
1. Merging or pushing `fix/audit-remediation` (`157abdd` + this handover) to `main` or `origin`.
2. Executing `backend_sql/014_audit_remediation.sql` against the live production Supabase project (`krkiwilhwppqauyhwlcw`).
3. Deploying to production Vercel or configuring live Vercel / GitHub secrets (`CRON_SECRET`, `SYNC_ENDPOINT_URL`).
4. Deploying the updated `google_apps_script/Code.gs` Web App revision or testing live Google Sheets/Drive OAuth mutations against production folders.
5. Running live end-to-end tests against real UPI receipts, live bank reconciliation data, or sending any emails/messages to participants.
