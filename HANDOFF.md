# Edvoura Learning Hub — Engineering & Security Handoff

## 1. Git Branches & Stack

All security & bug-fix work sits on stacked branches off `main` (`ae8f649429a48f481ca3974b5580ac9c892b071e`). Nothing has been pushed to or merged into `main`.

1. **`main`** (`ae8f649429a48f481ca3974b5580ac9c892b071e`) — Production branch. Untouched.
2. **`sec/phase-0-emergency-hotfix`** (`3f0af44be7ce7d9cb1c27123097dd328c4478e7b`, pushed to `origin`)
   - Branched from `main`.
   - Locks unauthenticated destructive/admin API routes (`/api/admin/onboard-pupils`, `/api/compliance/delete-child-data`), fail-closes Paystack webhook signature verification (`/api/billing/webhook/paystack`, `/api/webhooks/paystack`), strips hardcoded keys from `apps/web/scripts/security-phase0-probe.mjs` and `.env.example`, and enforces role/code guards in `/addy/auth`, `/me/auth`, `/eddy/auth`, `/signup/actions.ts`, and `/dash/tutor/roster/actions.ts`.
3. **`sec/phase-0b`** (`1c674c365653d2411ca83aa821ecf857d2fee896`, pushed to `origin`)
   - Stacked on `sec/phase-0-emergency-hotfix`.
   - Adds `supabase/migrations/20261205120000_phase0b_harden_membership_and_rpcs.sql` + rollback (`supabase/rollbacks/20261205120000_phase0b_harden_membership_and_rpcs_rollback.sql`): locks `sync_current_user_membership()` so `user_roles` is the sole source of truth once assigned (and raises `'Account access removed'` for revoked users), hardens `attach_assignment_asset()`, and revokes `anon`/`PUBLIC` `EXECUTE` on 11 `public.*` RPCs (`handle_new_auth_user()` also revoked from `authenticated`).
   - Adds non-blocking parent welcome email with 4s `AbortController` timeout + 4.5s race guard (`sendEmail.ts`, `signup/actions.ts`), clean `"Your account access has been removed. Please contact Edvoura Support."` handling (`app-context.ts`, `login/actions.ts`), auth callback & tutor quick-onboard hardening, and the local Playwright test harness (`apps/web/playwright.local.config.ts`, `apps/web/e2e/working-flows.local.spec.ts`).
4. **`sec/phase-0c`** (stacked on `sec/phase-0b`, pushed to `origin`)
   - Adds `.gitignore` rules for `test-results/` and `playwright-report/` and untracks stale `apps/web/test-results/` files.
   - Adds `supabase/migrations/20261205130000_phase0c_fix_assignment_and_grading_rpcs.sql` + rollback (`supabase/rollbacks/20261205130000_phase0c_fix_assignment_and_grading_rpcs_rollback.sql`): fixes PL/pgSQL OUT-parameter / column ambiguity in `create_tutor_assignment`, `submit_student_assignment`, and `grade_student_submission` using `ON CONFLICT ON CONSTRAINT`.
   - Fixes `apps/web/src/lib/app-context.ts` by removing `.neq('status', 'offline_resource')` (invalid `public.assignment_status` enum value that broke `/dash/student/assignments`).
   - Fixes `apps/web/src/app/dash/tutor/builder/page.tsx` hydration race (`setFormSubject` / `setFormGradeCode` functional updates) + adds Test 10; updates `playwright.local.config.ts` to read local Supabase keys from environment variables.
5. **`feat/school-homepage`** (stacked on `sec/phase-0c`, pushed to `origin`)
   - Step 2 (`0507c39`): Implements Track 2 Step 2 (Level 1 2D Neo-Brutalist School Homepage) with zero edits to protected paths.
   - Step 3: Adds `three` + `@types/three`, lazy-loaded `SchoolBackdrop3D.tsx` (`next/dynamic` `ssr: false`), WebGL/reduced-motion/device-memory capability gate, and `Lite (2D)` / `Full (3D)` toggle in `SchoolSheets.tsx`.

---

## 2. Production Live State vs Pending Rollout

- **LIVE in production today:**
  - Code: `main` (`ae8f649`). None of `sec/phase-0-emergency-hotfix`, `sec/phase-0b`, or `sec/phase-0c` are merged.
  - Database (`xynawxgiwekfxzymvobk`): pre-Phase 0b/0c schema plus manual SQL Editor fixes listed in Section 3.
- **PENDING rollout order (strict DB-before-code where noted):**
  1. Merge PR for **`sec/phase-0-emergency-hotfix`** → `main` (code-only; no migration dependency).
  2. Back up production DB, then apply **`supabase/migrations/20261205120000_phase0b_harden_membership_and_rpcs.sql`** in Supabase SQL Editor and verify `anon_exec = false` on all 11 RPCs.
  3. Merge PR for **`sec/phase-0b`** → `main`.
  4. Apply **`supabase/migrations/20261205130000_phase0c_fix_assignment_and_grading_rpcs.sql`** in Supabase SQL Editor.
  5. Merge PR for **`sec/phase-0c`** → `main`.
  6. *(Later, separate migration)* Apply `lead_captures` table migration (idempotent, `service_role` insert only, admin read/update via `private.current_user_is_admin()`).

---

## 3. Database Steps Already Applied Manually in Production SQL Editor

- **(a)** `REVOKE` `anon` `EXECUTE` on `public.attach_assignment_asset` and `public.sync_current_user_membership`.
- **(b)** Loop revoking `anon` `EXECUTE` on all `public` `SECURITY DEFINER` functions.
- **(c)** Admin role revocations applied manually on `public.user_roles`.
- *(Note: `20261205120000_phase0b_harden_membership_and_rpcs.sql` is idempotent with those revokes via `CREATE OR REPLACE FUNCTION` and `REVOKE ALL ... FROM public, anon`.)*

---

## 4. Local Test Setup (Docker Replica + Playwright)

- **Local Docker stack (`edvoura_local`):**
  - `edvoura_supabase_kong` (`127.0.0.1:15421` → `8000`)
  - `edvoura_supabase_db` (`127.0.0.1:15422` → `5432`, schema-only + catalog tables `grade_bands`, `grade_levels`, `subjects`; zero production user data)
  - `edvoura_supabase_mailpit` (`127.0.0.1:15424` → `8025`)
  - `edvoura_supabase_auth`, `edvoura_supabase_rest`, `edvoura_supabase_storage`
- **Required environment variable names (never commit values):**
  - Build: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - Playwright (`apps/web/playwright.local.config.ts`): `LOCAL_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `LOCAL_SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`), optional `LOCAL_SUPABASE_URL`
- **Commands (from `apps/web`):**
  ```powershell
  npx next build
  npx playwright test -c playwright.local.config.ts --reporter=list
  ```

---

## 5. Open Decisions & Known Issues

1. **Tutor builder race:** Fixed on `sec/phase-0c` in `apps/web/src/app/dash/tutor/builder/page.tsx` and covered by Test 10.
2. **Slow RLS helper functions (`current_user_has_role` → `current_user_is_admin`):** `EXPLAIN (ANALYZE, BUFFERS)` on the local replica (15 classes, 837 `class_enrollments`) showed `6396.604 ms` / `14,390` buffer hits due to unwrapped `auth.uid()` / `private.current_user_is_admin()` calls and `classes` → `class_enrollments` RLS re-entry invoking `private.can_access_class(class_id)` per row. Proposal prepared (subselect `(select auth.uid())` / `(select private.current_user_is_admin())`, `STABLE SECURITY DEFINER` enrollment set helper, partial index on `user_roles (user_id, role) WHERE revoked_at IS NULL`); not yet applied anywhere.
3. **`lead_captures` table missing in production:** Contact-form inquiries currently email without persisting to DB; approved for a separate future migration.
4. **Tutor auto-approval:** `sync_current_user_membership()` currently grants `approval_status = 'approved'` on self-signup; planned for F1 to grandfather existing tutors and gate `/dash/tutor` + assignment RPCs on approval.
5. **`user_metadata` trust:** Hardened for roles on `sec/phase-0b` (`user_roles` is sole source of truth after initial assignment).
6. **Wards at signup:** Not yet created during parent signup; planned for F1 by reusing `addChildAction`.
7. **Pricing / Stripe wording:** `PROJECT_RULES.md` line 63 and `apps/web/src/app/pricing/page.tsx` FAQ still reference Stripe/Flutterwave alongside Paystack, whereas `ARCHITECTURE_DECISIONS.md` (ADR-009) standardizes on Paystack.
8. **Unverifiable claims on marketing site:** Flagged for owner review (`"boost retention by 40%"`, `"300,000+ practice questions"`, `"top 3% tutor network"`, `"1,860+ K-12 learning pathways"`, `"7,298 illustrated words"`, `"50% to 70% lower"`, and sample testimonials).

---

## 6. School Homepage (Track 2 — Step 2 & Step 3 Built & Pushed)

- **Branch & status:** `feat/school-homepage` (branched from `sec/phase-0c`). Both Step 2 (Level 1 — 2D) and Step 3 (Level 2 — opt-in 3D) are built, verified, committed, and pushed to `origin` for Vercel preview.
- **What is built:**
  - **Level 1 (2D):** `globals.css` (`12 --gem-*` vars), `lib/school/grades.ts`, `SchoolBackdrop2D.tsx`, `GradeBuildingsRow.tsx`, `GradeDetailPanel.tsx`, `SchoolSheets.tsx`, `app/page.tsx`.
  - **Level 2 (3D):**
    - `apps/web/package.json` & `pnpm-lock.yaml`: Pinned `three` (`0.187.0`) and `@types/three` (`0.187.0`) and synced `pnpm-lock.yaml` so `pnpm install --frozen-lockfile` passes on Vercel CI.
    - `apps/web/src/lib/school/grades.ts`: Maps all 12 verified `public.grade_levels` (`grade_1`–`grade_12`) to individual Grade Buildings with master-plan coordinates and `/dash?grade=grade_N` destinations, plus `CAMPUS_FACILITIES` distinguishing operational routes from planned (`Technology & Coding Lab`, `Cafeteria`).
    - `apps/web/src/components/school/SchoolBackdrop3D.tsx`: Contemporary biophilic/civic 3D campus — vast rolling hillside terrain, entrance roundabout & Main Gatehouse, Explorer Village green-roof pavilions (`Grades 1–3`), Builder Quadrangle twin-tower terracotta halls with arched glass & 3 cantilevered balconies (`Grades 4–6`), Achiever Academy piloti-lifted glass curtain-wall towers with terraced green roofs & solar arrays (`Grades 7–12`), elevated Sky-Oculus Admin Pavilion, curved terracotta Library rotunda, Lake + wooden arch bridge, sunken red 400m athletics track + basketball court + swimming pool + green turf pitch + stadium floodlights, moving school buses & parent cars, 18 articulated walking students, drifting clouds, sweeping `CatmullRomCurve3` scroll camera, `renderer.domElement`-bound raycasting, visibility/off-screen pause, and `< 30fps` 3s fallback.
    - `apps/web/src/components/school/SchoolBackdrop2D.tsx`: Full 2D Isometric World (`HTML5 <canvas>`) with modern flat green-roof architectural decks, lake, sunken red athletics track + swimming pool, perimeter asphalt road with moving buses/cars, drifting clouds, walking student sprites, and scroll-linked camera pan (`2D World`).
    - `apps/web/src/components/school/CampusDirectory.tsx` & `GradeDetailPanel.tsx`: Searchable/filterable campus directory & map independent of WebGL, with `"Enter Grade N Classroom"` (`/dash?grade=grade_N` server-routed via `requireAppViewer()`).
    - `apps/web/src/components/school/SchoolGatesIntro.tsx`: Opening gates moment (max 1.5s, once per session via `sessionStorage`, visible `Skip` button, fade-only under `prefers-reduced-motion` or `Lite` mode).
    - `apps/web/src/components/school/SchoolSheets.tsx`: Compact floating left Sheet cards (`00`–`09`) leaving 60–70% of desktop viewport open for the 3D campus, right-side zoom/rotate/dusk HUD, bottom quick-jump dock, hover tooltip, and always-available `Try 3D` / `Full (3D)` toggle (disabled only when WebGL or reduced-motion blocks it).
- **Verification & Measured 3D Chunk Size:**
  - `npx tsc --noEmit`: exited `0`.
  - `npx next build` (local Supabase env): exited `0`; `/` prerendered static (`○ /`).
  - Measured 3D lazy chunk (`.next/static/chunks/0dfk-2l_6~t2w.js`, loaded only when clicking `Full (3D)`): **`551,736` bytes (`538.80 KB` raw / `135,864` bytes = `132.68 KB` gzipped)**. Initial `Lite (2D)` load fetches `0` bytes of `three`.
  - Round 2 browser verification (`next start -p 3005`): opening gates (`Skip` visible, once per session), keyboard-only `Tab` walkthrough of all 12 buildings (`G1`–`G12`) + `Enter` open + `Escape` close, `reducedMotion: 'reduce'` (`fade` intro + `3D (Reduced motion)` disabled), `0px` horizontal overflow at `360x800`, `768x1024`, and `1280x800`.
  - Lighthouse mobile on `/` (`next start -p 3005`): Performance `66`–`77`, Accessibility `91`–`95`, SEO `100` (local Windows headless Chrome; `sec/phase-0c` before baseline not separately benchmarked).
- **Protected paths (do not touch):** auth, middleware/proxy, `/dash/*`, API routes, server actions, Supabase, migrations, env vars, billing, `/signup`, `/login`, `pricing/page.tsx`, `PROJECT_RULES.md`.
- **Latest `feat/school-homepage` build & campus feature update:** Added Neo-Brutalist building nameplates, live animated football players + ball, basketball court + hoops + players, and 4 track runners orbiting the red track linked directly to `/dash/student/games`, replaced back-and-forth pedestrian paths with three unidirectional obstacle-free sidewalk/bridge circuits, tuned manual scroll camera spline to glide closely through campus and arrive at the Grand Edvoura Entrance Gate at Golden Hour with the Sign-Up arrival card, repositioned `staff-quarters` inward to `(-21.5, 0, -2)` clear of West Boulevard with an Architectural Limestone & Dark-Steel Perimeter Safety Wall + bollard barricade around road boundaries (open at Main Gate, Parking Bay, East Gate, and West Cul-de-Sac), replaced floating overlapping screen-space `WaypointPinsLayer` labels with physical double-sided 3D rooftop signage mounted on top of each building's roof (`attachComplexSign` / `attachFacilityRooftopSign` in `SchoolBackdrop3D.tsx`), upgraded `Classroom360Tour.tsx` & cutaway interiors from green chalkboard to an interactive **Google Meet / Live WebRTC 4K Smart Display** plus a rotating **3D VR & Games Discovery Pod**, updated faculty roster to **Akinola Olujobi** (`Director of Studies & Founder`), **Richard Omoniyi** (`Head of STEM & Quantitative Tutoring`), and **3plef** (`Academic & Curriculum Tutor`), and replaced cartoon hero SVGs in `SchoolBuildingHero.tsx` and `careers/page.tsx` with 5 unique architectural hero layouts (`campus-aerial-complex.jpg`, `campus-stem-pavilion.jpg`, `campus-pricing-investment.jpg`, `campus-library-rotunda.jpg`, `campus-biophilic-courtyard.jpg`, and `campus-heritage-hall.jpg`).

---

## 7. Stage 1 Merge & Phase F1 (`feat/phase-f1`)

- **Stage 1 merged to `main` (`1f5dcb339eff8dc7ea0911e63fffc651673f07ab`):** Fast-forward merged `sec/phase-0-emergency-hotfix`, `sec/phase-0b`, `sec/phase-0c`, `feat/school-homepage`, and `feat/group-assembly-signup` into `main` and pushed to `origin/main` after user confirmation.
- **Phase F1 migrations (`supabase/migrations/20261211120000`–`124500`, with matching rollbacks in `supabase/rollbacks/`):**
  1. `20261211120000_phase_f1_optimize_rls_helpers.sql`: Partial indexes on `user_roles (user_id, role) WHERE revoked_at IS NULL` and `class_enrollments (student_user_id, class_id) WHERE status = 'active'`, plus `(select auth.uid())` / `(select private.current_user_is_admin())` caching in RLS helpers.
  2. `20261211121500_phase_f1_tutor_approval_gate.sql`: Adds `private.current_user_is_approved_tutor()`, moves self-signup tutors in `sync_current_user_membership()` from `'approved'` to `'pending'` while preserving existing approved tutors, and gates `create_tutor_assignment` & `attach_assignment_asset`.
  3. `20261211123000_phase_f1_harden_lead_captures.sql`: Idempotently ensures `public.lead_captures`, removes open anon insert policy (`service_role` only), and updates admin SELECT/UPDATE policies to `(select private.current_user_is_admin())`.
  4. `20261211124500_phase_f1_assembly_and_peer_rooms.sql`: Adds `public.assembly_pledges` and Key-Stage-protected `public.peer_game_rooms` with RLS (`private.current_user_key_stage()`).
- **Phase F1 app & compliance updates:**
  - `apps/web/src/app/api/inquiries/route.ts`: Added HTML escaping in email templates and strict admin session + `user_roles` check on `GET /api/inquiries`.
  - `apps/web/src/app/signup/actions.ts` & `apps/web/src/lib/app-context.ts`: Added non-fatal `provisionParentWardsAtSignup()` to create/link wards automatically (`parent_student_links`) when parents register, and updated `getParentDashboardData()` + `getDirectBillingFromSupabase()` in `app-context.ts` to read `parent_student_links` (alongside legacy `parent_child_links`) so wards show immediately on `/dash/parent`.
  - `apps/web/src/app/dash/tutor/page.tsx`: Displays faculty approval banner when `tutor_profiles.approval_status !== 'approved'`.
  - `apps/web/src/app/api/student/assembly/pledge/route.ts` & `apps/web/src/app/api/student/games/rooms/route.ts` + client wiring in `SchoolAssemblyHall.tsx` & `PeerGameRoomsClient.tsx`.
  - `apps/web/src/app/pricing/page.tsx`, `PROJECT_RULES.md`, `apps/web/src/app/blog/page.tsx`, & `apps/web/src/app/careers/page.tsx`: Paystack FAQ/policy alignment (`ADR-009`), local `/images/campus/*` blog cards (replacing broken external Unsplash thumbnail), and neutralized `"top 3%"` claim on `/careers`.
  - `apps/web/e2e/working-flows.local.spec.ts`: Updated `Test 2` and `Test 3a` for Phase F1 parent ward auto-creation + tutor `'pending'` approval gate, and added `Test 11` (`/api/inquiries` + `lead_captures` auth guard) and `Test 12` (`class_format` + School Assembly + Key-Stage Peer Game Rooms).
  - **Track 1 Local Docker Verification & Campus Polish (post-merge):**
    - Applied all Stage 1 + Phase F1 migrations cleanly to `edvoura_local` (`edvoura_supabase_db`).
    - Fixed three 3D campus/footer visual requests in `SchoolBackdrop3D.tsx`, `grades.ts`, `Footer.tsx`, and `app/page.tsx`: live 3v3 Football passing & leg-kick animation, unburied open-air painted Basketball Court at `(17.2, 0, -40.0)` (added `'basketball-court'` to the facility generic-box skip list in `SchoolBackdrop3D.tsx`) with backboards/nets and active dribble/jump-shot players, and frosted translucent `Footer` (`transparentCampus`) on `/` so the 3D Golden-Hour campus extends behind the footer while `/pricing` and subpages keep the solid dark footer.
    - Fixed real production bug exposed by Test 12: extracted `KeyStage` / `getKeyStage()` from `'use client'` `KeyStagePeerChallengeModal.tsx` into server-safe `apps/web/src/lib/school/keyStage.ts` (previously `POST / GET /api/student/games/rooms` threw a server client-reference error and returned HTTP `401`) and switched `rooms/route.ts` to `getAppViewer()`.
    - Hardened `signup/actions.ts` (`signInWithRetry()` + clean fallback for empty/`{}` GoTrue messages) and `login/actions.ts`.
    - Verified local Docker E2E suite on `edvoura_local`: `task-15502` passed 12/13 (`1, 2, 3a, 4–12`, with `3b` interrupted at `studentPage.reload()` by Windows sleep `ERR_NETWORK_IO_SUSPENDED`), followed by `task-15526` passing 3/3 (`1, 3a, 3b` with `E2E_1_3AB_EXIT=0`). Live production `https://www.edvouralearninghub.com` previously passed read-only checks (`200`/`401`/`307`, `0` console/404 errors).

---

## 8. Phase F2 — Track 2 (`main`)

- **Pillar 1 — Live Supabase Realtime Peer Game Sync:**
  - Created `apps/web/src/components/games/PeerRoomLiveBar.tsx` (Supabase Realtime Presence + `score_update` broadcast channel `edvoura-peer-room:<roomCode>`, live sorted peer scoreboard, copy-invite shortcut, automatically activates only when `?challenge=` is present).
  - Wired `<PeerRoomLiveBar />` into `apps/web/src/components/games/GameLayout.tsx` (powers `millionaire`, `current-affairs`, `word-play`) and standalone `apps/web/src/app/dash/student/games/do-you-know/page.tsx`.
  - Added `Close` room action (`PATCH /api/student/games/rooms`) inside `apps/web/src/components/dashboards/student/PeerGameRoomsClient.tsx`.
- **Pillar 2 — Tutor-Scheduled School Assembly & Group Feed:**
  - Added a 3-mode session selector (`1-on-1 Coaching`, `Group Cohort`, `School Assembly & Values`) in `apps/web/src/components/tutor/TutorScheduleSlotForm.tsx` and server normalization (`School Assembly:` title prefix normalization + group target enforcement + `revalidatePath('/dash/student/assembly')`) in `apps/web/src/app/dash/tutor/schedule/actions.ts`.
  - Enriched `upcomingLessons` with `tutorName` in `apps/web/src/lib/app-context.ts` and updated `apps/web/src/components/dashboards/student/SchoolAssemblyHall.tsx` to prioritize Assembly & Values sessions with host tutor attribution.
- **Pillar 3 — Paystack Billing Standardization & Audit (`ADR-009`):**
  - Replaced unauthenticated mock external gateway URLs (`Flutterwave`, `Stripe`, `Paddle`, `Razorpay`) in `apps/web/src/app/api/checkout/router/route.ts` with authenticated `getUser()` (`401` fail-closed) Paystack-only checkout routing.
  - Upgraded `apps/web/src/app/api/billing/checkout/route.ts` from `getSession()` to `getUser()`, validating `planId` (`400`), Paystack secret (`503`), and `authorization_url`.
  - Upgraded `apps/web/src/app/api/billing/webhook/paystack/route.ts` to use service-role `@supabase/supabase-js` client (`500` fail-closed when unconfigured) with null guards on `customer_code` and `reference`.
- **Verification:** `npx tsc --noEmit` (`TSC_EXIT=0`) and `node node_modules/next/dist/bin/next build --webpack` (`BUILD_EXIT=0`, 224 routes) both passed cleanly prior to pushing to `origin/main`.
- **Homepage Glassmorphic 3D Polish & Sports-on-Campus Fix (`main`):**
  - Removed standalone `/campus/sports-pitch` and `/campus/basketball-court` static pages from `apps/web/src/app/campus/[slug]/page.tsx` and updated `SchoolSheets.tsx` (`Section D` + `selectedFacility` drawer) so clicking **Football Pitch & Athletics Track** or **Campus Basketball Court** focuses directly on the live 3D campus attractions on the homepage (`SchoolBackdrop3D.tsx` unobstructed sideline camera targets added for both).
  - Upgraded the homepage header (`Navbar.tsx` when `pathname === '/'`), all 7 Campus Story Cards, HUD controls, bottom Audience Switcher, Inspection Drawers (`SchoolSheets.tsx`), and Dispatch button (`NewsletterSubscription.tsx`) with unified frosted mirror-glass surfaces (`.campus-glass-card` / `.campus-glass-tile` matching the translucent `Footer`), geometric 3D-extruded display headings (`.campus-title-3d` using `--font-heading`), and translucent beveled 3D tactile buttons (`.campus-btn-3d` / `.campus-btn-3d-gold`) defined in `apps/web/src/app/globals.css`.
  - Added Test 13 (`apps/web/e2e/working-flows.local.spec.ts`); local Docker Desktop stopped after system reboot, so full `Test 13` re-run is pending Docker restart while `npx tsc --noEmit` (`TSC_EXIT=0`) and `node node_modules/next/dist/bin/next build --webpack` (`BUILD_EXIT=0`, 222 routes with `/campus/sports-pitch` & `/campus/basketball-court` removed) passed cleanly.

---

## 9. Phase A — Sports Visibility, Parent Signup/Pass Code Fix, Child Switcher & Additive Schema (`main`)

- **Basketball Court Visibility on Default Scroll (`SchoolBackdrop3D.tsx`, `grades.ts`):**
  - Repositioned the open-air Basketball Court (`(15.6, 0, -38.5)`) directly adjacent to the Football Pitch (`(0, 0, -38.5)`) across a paved walkway and updated Section D's `camSpline[3]` (`(5.2, 13.6, -24.5)` -> `(6.2, 1.2, -38.5)`, FOV `45`) so both courts and animated players appear side by side cleanly without Science Lab occluding the court.
- **Parent Signup & Security Pass Code Bug Fixes:**
  - `apps/web/src/components/ui/SecurityPassCard.tsx`: Accepts optional `canonicalUniqueCode` so Parent & Student dashboards display the canonical `PAR-...` / `EDV-...` code instead of computing a mismatching UUID-derived key.
  - `apps/web/src/components/dashboards/ParentDashboardClient.tsx`, `apps/web/src/app/dash/parent/page.tsx`, & `apps/web/src/components/dashboards/StudentBandClientWrapper.tsx`: Replaced hardcoded `parent@edvoura.com` / `parent-user-default` props with actual viewer email, ID, and canonical `uniqueCode`.
  - `apps/web/src/app/login/actions.ts`: Removed plaintext pass code leakage on failed login; validates entered code against `user_metadata.unique_code`, `profiles.parent_unique_code`, and legacy UUID pass format for backward compatibility.
  - `apps/web/src/app/signup/actions.ts`, `apps/web/src/app/dash/parent/actions.ts`, & `apps/web/src/components/ui/UniqueCodeVerificationGate.tsx`: Validated `fullName` / password length, stopped silently swallowing `admin.createUser` errors, handled unconfirmed-email signup sessions cleanly, provisioned child pass codes + credentials cleanly at ward creation, and disabled browser autofill on `UniqueCodeVerificationGate`.
  - `apps/web/src/app/api/parent/guardian-link/verify/route.ts`: Enforced parent session auth (`401`/`403`) and switched writes from stale `guardian_links` to `public.parent_student_links`.
- **Parent -> Child Credentials & One-Click Dashboard Switcher:**
  - Updated `apps/web/src/lib/app-context.ts` (`getParentDashboardData` + `getVerifiedChildStudentDashboard`) with zero-downtime optional queries for `parent_unique_code`, and added `apps/web/src/app/dash/parent/ward/[studentId]/page.tsx` so parents can click **"Switch to [Child]'s Dashboard"** (or open from active child credentials) with strict server-side guardian verification, alongside `+ Add Another Child`.
- **Additive Phase A Database Migration (`supabase/migrations/20261213120000_phase_a_onboarding_and_learner_tracks.sql` + rollback):**
  - Adds optional columns to `public.profiles` (`phone_number`, `preferred_locale`, `parent_unique_code`) and `public.student_profiles` (`learner_track`, `skill_points`, `daily_streak`, `last_active_on`, `avatar_config`, `audio_guidance_enabled`, `preferred_pin_login`), plus `public.adult_literacy_credentials`, `public.learning_pods`, and `public.pod_members` with RLS policies. Apply this SQL in Supabase SQL Editor when ready to unlock Phase B–D persistence.
- **Verification:** `npx tsc --noEmit` (`TSC_EXIT=0`) and `node node_modules/next/dist/bin/next build --webpack` (`BUILD_EXIT=0`, 222 routes including `ƒ /dash/parent/ward/[studentId]`) passed cleanly prior to pushing to `origin/main`.



---

## 10. Phases B, C & D — Campus Visibility, 4-Track Onboarding, Webbo3 Student Hub & AI Group Tutor (`main`)

- **Step 1 — Basketball Court & GPU Blur Trim (`SchoolBackdrop3D.tsx`, `grades.ts`, `globals.css`):**
  - Moved the open-air painted **Campus Basketball Court** (`courtGroup`, players, and camera focus targets) to `(13.2, 0, -3.5)` in the open central-east campus quadrangle so it appears directly alongside the entrance/main avenues and Football Pitch.
  - Trimmed nested `backdrop-filter` blur passes on `.campus-glass-tile`, `.campus-btn-3d`, and `.campus-btn-3d-gold` (`globals.css`) to keep WebGL scrolling responsive.
- **Phase B — 4-Track Role-Based Entry & Adult Literacy Audio + 4-Digit PIN (`signup/page.tsx`, `signup/actions.ts`, `login/page.tsx`, `api/auth/adult-pin/route.ts`, `/dash/student/literacy`):**
  - Replaced Step 1 of `/signup` with the 4-track `"Who is learning today?"` selector (while preserving accessible role labels & `"Tutor Onboarding"` link for existing E2E specs):
    - **Track A (`Parent Enrolling Child`, K–12):** Preserves automatic ward provisioning + `Switch to [Child]'s Dashboard`.
    - **Track B (`Student · Exam Prep & Pods`):** Supports WAEC, NECO, GCE, JAMB, IGCSE, Cambridge, TOEFL exam track selection and auto-assigns learners into 5–10 member cohorts via `lib/pods/autoAssign.ts`.
    - **Track C (`Adult Literacy Studio`):** Features live Web Speech / `/api/tts` spoken guidance (`lib/voice/speak.ts`) and 3-field **Name + Phone + 4-Digit PIN** registration backed by `POST /api/auth/adult-pin` (`crypto.scryptSync` + `5`-attempt / `15m` lockout on `public.adult_literacy_credentials`) plus `"Phone + 4-Digit PIN"` login tab in `/login` and the oversized voice-guided **Adult Literacy Studio** (`/dash/student/literacy`).
    - **Track D (`Adult Continuing Study`):** Flexible self-service student onboarding + continuing cohort assignment.
- **Phase C & D1 — Webbo3-Inspired Dual-Mode Student Hub & Multiplayer 3D Avatars (`StudentBandClientWrapper.tsx`, `StudentSidebarNav.tsx`, `PodClassroom3D.tsx`, `NoticeBoardCarousel.tsx`, `ClassroomDoorReveal.tsx`, `ClassroomCinemaFrame.tsx`, `/api/student/pods`):**
  - Preserves all existing Explorer (`1-3`), Mission (`4-6`), and Performance (`7-12`) panels underneath while adding the Webbo3-style arrival door reveal (`ClassroomDoorReveal`), top **Dual-Mode (`1-on-1 Personal | Pod & Assembly`)** switch bar, center interactive **3D/2D `PodClassroom3D`** (vanilla `three@0.187.0` + custom GLSL ambient floor shader + 3 live wall screens `NEXT STEP`, `POD PROGRESS`, `SUBMIT` + hanging `POD LEAGUE` banner + up to 8 live Realtime Presence/Broadcast student & tutor avatars with hand-raise/emotes/chat), and right warm corkboard **`NoticeBoardCarousel`** slider.
  - Upgraded `/dash/student/live/classroom` with `ClassroomCinemaFrame` (`01 · Interactive Lesson` -> `02 · Comprehension Check`, live captions `CC`, notes scratchpad, reactions, SP counter, fullscreen/leave dock).
- **Phase D2 — Dockerized Python FastAPI AI Group Tutor & Proxy (`services/ai-tutor/*`, `docker-compose.yml`, `/api/ai/group-tutor`):**
  - Added containerized FastAPI service (`services/ai-tutor/main.py`, `Dockerfile`, `requirements.txt`, root `docker-compose.yml`) providing `/health`, `/group-tutor/turn`, `/group-tutor/quiz-grade`, and `/tts`.
  - Next.js `POST /api/ai/group-tutor` requires authenticated session (`getAppViewer()`), forwards to `AI_TUTOR_SERVICE_URL` when configured, and falls back gracefully on Vercel serverless so synchronized group tutoring & +15 SP challenges work out of the box.
- **Verification:** `python -m py_compile services/ai-tutor/main.py` (`PY_COMPILE_EXIT=0`), `npx tsc --noEmit` (`TSC_EXIT=0`), and `node node_modules/next/dist/bin/next build --webpack` (`BUILD_EXIT=0`, 225 routes generated cleanly).
