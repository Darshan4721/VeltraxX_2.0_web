# VELTRAXX 2.0 — Performance Optimization Handover Report

> **Status:** Stages A–E & Phase 7 Complete Locally on `perf/opt` — Production Frozen on `b0e4af5`

## 1. Frozen Production Baseline (Verified Untouched)
- **Approved Production Git Commit:** `b0e4af503bd291b2068d51a541df0899a12f078b` (`main` & `origin/main`)
- **Commit Message:** `chore(downloads): publish official single-round _v2 Rulebook and Problem Statements PDFs`
- **Vercel Production Deployment ID:** `dpl_EEBFtYgZb6u4eiN32vMnnoAypJw8` (`target: production`, `readyState: READY`, `regions: ["iad1"]`)
- **Production URL:** `https://veltrax-x-2-0-web.vercel.app`
- **Production Integrity Verification:**
  - Read-only production HTTP & Supabase verification observed `/` (`HTTP 200`, `22,940 B`), `/register` (`HTTP 200`, `8,253 B`), active script `/assets/index-bnETKsbO.js` (single-round format, Track 05, `_beyond_silicon` links, all 4 student coordinators), `/downloads/VELTRAXX_2.0_Problem_Statements_v2.pdf` (`HTTP 200`, `1,082,937 B`, `28 pages`), `/downloads/VELTRAXX_2.0_Rulebook_v2.pdf` (`HTTP 200`, `991,107 B`, `5 pages`), `GET /api/admin/action` (`401`), `GET /api/register` (`405`), and Supabase `Veltraxx_2.0` (`ap-northeast-1`, `active_teams: 3, verified_teams: 3, track05_teams: 0`).
  - Zero production pushes, merges, database mutations, PDF edits, UI copy edits, or Vercel deployments were made during local optimization.

## 2. Local Optimization Branch & Checkpoint Commits
- **Local Branch:** `perf/opt` (strictly local; NOT pushed to `origin`, NOT merged into `main`)
- **Checkpoint Commit Chain on `perf/opt`:**
  1. `1cf0a26` — `perf(stage-a): pin Vercel Hobby region to hnd1 (Tokyo) per preview benchmark`
  2. `b265416` — `perf(stage-b): remove blocking backlog sync drains from overview & registration`
  3. `fba227e` — `perf(stage-c): remove 1s TrackerPage re-render loop, memoize roster/emails, cache receipts & skip redundant auth checks`
  4. `28efcc3` — `perf(stage-d): split 1.11MB bundle (lazy xlsx/mockTeams/publicApi), add cache headers, hero preload & trim polling`
  5. `abe28c2` — `perf(stage-e): isolate countdowns, memoize MemberCard & convert tilt hover to rAF refs`
  6. `7b105c4` — `test(phase-7): add Stage B/C/D/E regression contracts and Excel workbook test`

## 3. Completed Stages (Local `perf/opt`)
- **Stage A — Vercel Region Optimization (`vercel.json`):**
  - Empirically benchmarked identical 3-hop read-only workloads against live Tokyo Supabase across Vercel Preview regions (`perf/stage-a-bench` deleted locally and remotely):
    - `hnd1` (Tokyo): `n=5` warm median **`712.7 ms`** (`77.5 ms` inside lambda), `n=10` warm validation **`522.3 ms` p50** (`70.8 ms` inside lambda, `27.4 ms` per DB hop).
    - `sin1` (Singapore): `n=5` warm median **`936.5 ms`** (`399.7 ms` inside lambda).
    - `bom1` (Mumbai): `n=5` warm median **`1,257.5 ms`** (`800.0 ms` inside lambda).
  - Pinned `"regions": ["hnd1"]` locally in `vercel.json` (kept local until weekend freeze lifts).
- **Stage B — Remove Blocking Backlog Sync Drains (`api/admin/action.js`, `api/round2/upload-receipt.js`, `api/team/recover.js`):**
  - Removed synchronous `drainDueSyncJobs({ limit: 3 })` from read-only `GET /api/admin/action?op=overview` (admin portal unlock & refresh).
  - Replaced full-roster RPC scan inside `op=retry_sync` with targeted single-team REST query (`teams?team_id=eq...&select=...,members(*)`).
  - Lazy-loaded `eventConfig` inside `op=init_judging_drive` only.
  - Removed trailing unrelated-backlog `drainDueSyncJobs({ limit: 2 })` from `api/round2/upload-receipt.js` and set `inlineRetries: 0` (durable `sync_jobs` captures failures for background/manual recovery).
  - Cleaned dead imports in `api/team/recover.js`.
  - **Halted per Stage B Safeguards (Requires Future DB + GAS Approval):** Full async `waitUntil` decoupling of mutation-triggered syncs (`REGISTER_SYNC`, `verify_payment`, `grant_payment_access`) — see Section 6.
- **Stage C — Admin Portal Responsiveness (`src/pages/TrackerPage.jsx`, `src/lib/api.js`):**
  - Removed dead `nowTime` 1s `setInterval` and unused `import gsap` from `TrackerPage.jsx`.
  - Memoized `filteredRound1Teams`, `activeTeamsList`, KPI metrics, and `gmailComposeUrlMap` via `useMemo`.
  - Added `receiptCacheRef` (`Map` of object URLs) for instant receipt modal re-opens (revoked cleanly on logout/unmount).
  - Skipped redundant `getLiveEventState()` on portal load when `authData?.token` is active and passed `{ skipTokenCheck: true }` to `getTrackerRoster` & `getAdminOverview`.
  - Triggered non-blocking `triggerAdminSyncDrain(activeToken)` post-unlock only when `sync_jobs` contains due `PENDING`/`FAILED` rows.
- **Stage D — Frontend Bundle Splitting, Polling & Asset Caching (`vite.config.js`, `src/lib/exportRoster.js`, `src/lib/publicApi.js`, `src/data/mockTeams.js`, `src/components/Navbar.jsx`, `src/components/LiveArenaBanner.jsx`, `src/pages/RegisterPage.jsx`, `src/components/register/PaymentCheckoutPanel.jsx`, `vercel.json`, `index.html`):**
  - Moved static SheetJS (`xlsx`) into `src/lib/exportRoster.js` (`exportRegistrationsToXLSX` dynamically `await import('xlsx')` only on Export click; pure `buildRegistrationsWorkbook` helper exported for unit testing).
  - Extracted lightweight `src/lib/publicApi.js` (`getLiveEventState`) for `LiveArenaBanner.jsx` and moved `SEED_TRACKER_TEAMS` to lazy-loaded `src/data/mockTeams.js`.
  - Configured Vite `manualChunks`: `vendor-react`, `vendor-gsap`, `vendor-supabase`.
  - Removed unused `getPublicCapacity()` fetch in `Navbar.jsx`, added `document.visibilityState === 'hidden'` pause + `60s` idle / `15s` active polling intervals in `LiveArenaBanner.jsx`, passed `initialWindowStatus` from `RegisterPage.jsx` to `PaymentCheckoutPanel.jsx`, and skipped duplicate `fileOrBlobToDataUrl` conversion when `payment_screenshot_url` is already a Data URL.
  - Added `Cache-Control: public, max-age=31536000, immutable` for `/assets/(.*)` in `vercel.json` and Supabase `preconnect` + media-matched hero WebP preloads in `index.html`.
- **Stage E — Runtime Render & Animation Optimization (`src/hooks/useStageTiltRefs.js`, `src/components/HeroSection.jsx`, `src/components/register/PaymentCheckoutPanel.jsx`, `src/components/register/MemberCard.jsx`, `src/pages/RegisterPage.jsx`, `src/components/TimelineSection.jsx`, `src/components/Navbar.jsx`, `src/index.css`, `src/pages/OurDepartmentPage.jsx`, `src/components/about/Tilt3DCard.jsx`, `src/components/TwoStagePipeline.jsx`, `src/components/PrizeSection.jsx`, `src/components/ChallengeSection.jsx`):**
  - Isolated 1s countdown timers into `HeroCountdown` and `CheckoutHoldCountdown` leaf components.
  - Wrapped `MemberCard` in `React.memo` with stable `useCallback` (`handleMemberChange`) in `RegisterPage.jsx` (`leaderData` passed only for non-leader cards).
  - Extracted shared `useStageTiltRefs` hook (`requestAnimationFrame` + direct DOM `style.transform`, clearing `willChange` on leave) for `TwoStagePipeline.jsx` & `ChallengeSection.jsx`, and applied the same zero-re-render pattern to `PrizeSection.jsx` and `Tilt3DCard.jsx`.
  - Batched DOM geometry reads before transform writes in `TimelineSection.jsx`, debounced `Navbar.jsx` `resize` listener (`100ms`, `{ passive: true }`), removed `.rules-grid .pop-card *` wildcard GPU layer promotion in `src/index.css`, and removed duplicate hash scroll timer in `OurDepartmentPage.jsx`.

## 4. Measured Before / After Verification (Phase 7)
> **Scope Note:** Browser measurements on `https://veltrax-x-2-0-web.vercel.app/` (`b0e4af5`) reflect live Vercel Edge CDN network RTT (`~150-200 ms`), whereas `http://127.0.0.1:4173/` (`perf/opt`) runs locally (`~1-5 ms` loopback RTT). Bundle byte counts, chunk separation, CLS, DOM errors, and interaction state checks are direct apples-to-apples comparisons; backend and Excel workbook checks ran via Node unit tests and mocked external adapters with zero production writes.

| Metric | Baseline (`main` `b0e4af5`) | Optimized (`perf/opt` `7b105c4`) | Change / Notes |
| --- | --- | --- | --- |
| Vite production build time | `9.39s` (`vite build` total) | `4.38s` (`vite build` + prerender) | Faster modular chunking |
| Eager `/` JS bundle (minified / decoded) | `1,106,739 B` (`1,107.17 kB`) single `index-bnETKsbO.js` | `566,047 B` (`566.05 kB`) across `index` (`224.23 kB`) + `vendor-react` (`267.57 kB`) + `vendor-gsap` (`74.24 kB`) | **`-48.9%`** decoded JS on `/` |
| Eager `/` JS transferred (gzip / encoded) | `338,744 B` (app chunk) + `9,699 B` Vercel scripts | `169,738 B` (`169.74 kB`) across 3 split chunks | **`-49.9%`** app JS transfer on `/` |
| Lazy chunks NOT fetched on `/` | Monolithic (`xlsx` + `supabase` + `mockTeams` inside main bundle) | `xlsx` (`429.52 kB`), `vendor-supabase` (`228.75 kB`), `AboutLightbox` (`137.14 kB`), `TrackerPage` (`90.68 kB`), `RegisterPage` (`60.61 kB`), `mockTeams` (`7.81 kB`) | `xlsx` deferred strictly until Export click |
| Desktop `/` CLS & Long Tasks | CLS `0.0053`, `2` long tasks (`173 ms`, `51 ms`) | CLS `0.0043`, `1` long task (`170 ms`) | Zero console/page errors (`0`) |
| Mobile `390x844` cold load (`/`) | Not separately baselined cold | `FCP 188 ms`, `LCP 264 ms`, `CLS 0`, `0` overflow (`390<=390`), `0` errors | Clean mobile drawer toggle |
| `/about`, `/register`, `/tracker` CDP checks | Production frozen | Zero console/page errors, zero horizontal overflow, Track 05 selector expands notice, `Tilt3DCard` + `PrizeSection` + `TwoStagePipeline` rAF hover transform activate & reset cleanly | Zero write/submit requests sent |
| Unit & Hardening Suite (`node --test`) | `15` passing baseline tests | **`18 / 18` passing** (`tests/hardening.test.mjs`) | Covers lazy `.xlsx` workbook, Stage B/C/D/E contracts |
| Technical SEO Suite (`npm run test:seo`) | `171 / 171` passing | **`171 / 171` passing** across Tiers 1–4 | Prerendered 7 static routes intact |

## 5. Modified Files (`main..perf/opt` — 26 Files)
- Backend / Config: `vercel.json`, `vite.config.js`, `index.html`, `api/admin/action.js`, `api/round2/upload-receipt.js`, `api/team/recover.js`
- Frontend Lib / Data / Hooks: `src/lib/api.js`, `src/lib/exportRoster.js`, `src/lib/publicApi.js`, `src/data/mockTeams.js`, `src/hooks/useStageTiltRefs.js`, `src/index.css`
- Frontend Pages & Components: `src/pages/RegisterPage.jsx`, `src/pages/TrackerPage.jsx`, `src/pages/OurDepartmentPage.jsx`, `src/components/Navbar.jsx`, `src/components/HeroSection.jsx`, `src/components/LiveArenaBanner.jsx`, `src/components/TwoStagePipeline.jsx`, `src/components/ChallengeSection.jsx`, `src/components/PrizeSection.jsx`, `src/components/TimelineSection.jsx`, `src/components/about/Tilt3DCard.jsx`, `src/components/register/MemberCard.jsx`, `src/components/register/PaymentCheckoutPanel.jsx`
- Tests & Docs: `tests/hardening.test.mjs`, `PERFORMANCE_OPTIMIZATION_HANDOVER.md`

## 6. External Infrastructure Changes Requiring Future Authorization
1. **Stage B Async Mutation Decoupling (`waitUntil`) Safeguards:**
   - Extend Postgres `sync_jobs_status_check` to include `'SUPERSEDED'`, mark older `PENDING`/`FAILED` jobs for the same `team_id` superseded in `admin_verify_round2_payment` / `admin_grant_payment_access`, and return `sync_job_id` directly from `complete_paid_registration`.
   - Update Google Apps Script (`Code.gs`) to store/compare a monotonic `teamUpdatedAtMs` watermark per team row (rejecting out-of-order stale payloads) before moving `REGISTER_SYNC` / `STATUS_SHEET_SYNC` into Vercel `waitUntil`.
2. **Deferred High-Risk Optimizations (Explicitly Excluded):**
   - SQL migration 014 (`rpc` / schema changes), local JWT verification replacing Supabase Auth `getUser`, flattening Drive `UTR_<12digits>` subfolders, client-side screenshot compression, binary multipart upload refactor, removing raw unused images in `public/images/`, paid infrastructure, and SSR hydration (`hydrateRoot`).

## 7. Resume & Deployment Checklist (When Weekend Registration Freeze Lifts)
1. Review `git log main..perf/opt` and `git diff main..perf/opt`.
2. Deploy `perf/opt` to a Vercel Preview environment first and verify:
   - `hnd1` region latency on preview API routes (`POST /api/register`, `GET /api/admin/action?op=overview`).
   - Coordinator Portal login, receipt modal preview caching, `.xlsx` export click downloading `VELTRAXX_2.0_Management_Roster_YYYY-MM-DD.xlsx`, and live `POST /api/round2/upload-receipt` in a safe staging test.
3. Only when approved, merge `perf/opt` into `main` (`git checkout main && git merge --ff-only perf/opt` or PR) and push to `origin/main` to deploy to Production.

## 8. Rollback Instructions
- **Production:** Already untouched on `b0e4af5` (`dpl_EEBFtYgZb6u4eiN32vMnnoAypJw8`). Zero rollback needed.
- **Local:** Switch cleanly back to the frozen baseline anytime with `git checkout main`. Preserved untracked files in workspace (`GooglePay_QR.png`, root `_v2.pdf` copies, `VELTRAXX_SINGLE_ROUND_MASTER_PLAN.md`, `google_apps_script/backuped_file-thats-uploaded-to-drive.gs`) were untouched on `perf/opt`.
