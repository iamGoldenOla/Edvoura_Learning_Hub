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
5. **`feat/school-homepage`** (`0507c396ec286afb2b3790ce8896459989705ede`, stacked on `sec/phase-0c`, pushed to `origin`)
   - Implements Track 2 Step 2 (Level 1 2D Neo-Brutalist School Homepage) with zero edits to protected paths.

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

## 6. School Homepage (Track 2 — Step 2 Level 1 Built, Awaiting OK for Step 3)

- **Branch & status:** `feat/school-homepage` (branched from `sec/phase-0c`). Step 2 (Level 1 — 2D) is built, verified, committed (`0507c39`), and pushed. **STOPPED here for user approval before Step 3 (Level 2 — 3D).**
- **What is built in Step 2 (Level 1):**
  - `apps/web/src/app/globals.css`: Added the 12 `--gem-*` CSS variables inside `:root`.
  - `apps/web/src/lib/school/grades.ts`: Mock 12-grade gemstone config (`SCHOOL_GRADES`, `WING_META`, `// TODO: Replace with Supabase query -> grade_levels`).
  - `apps/web/src/components/school/SchoolBackdrop2D.tsx`: Fixed 2D neo-brutalist grid/campus backdrop (`aria-hidden="true"`) driven by native `window.scrollY` (`requestAnimationFrame` `0..1`) with dusk transition at Sheet `09`.
  - `apps/web/src/components/school/GradeBuildingsRow.tsx`: 12 `<button>` gemstone buildings in DOM order with wing silhouettes, distinct crests, shared `#F7F8FC` walls, `#060E1C` borders, and mobile horizontal snap (`min-w-[144px] min-h-[156px]`, sticky wing label, `"Swipe buildings ->"`).
  - `apps/web/src/components/school/GradeDetailPanel.tsx`: Mobile bottom drawer / desktop right slide-over panel with Escape/backdrop close, Group vs One-on-One toggle + SVG classroom illustration, subjects, sample day, mock next intake, `"Enrol in <Name> (Grade N)"` (`/signup`), and `"Ask about this grade"` (`/contact`).
  - `apps/web/src/components/school/SchoolSheets.tsx` & `apps/web/src/app/page.tsx`: `#grade-N` hash sync + Sheets `00`–`09` with headline `"Walk Through the Gates. Find Your Child's Grade."`, unverifiable claims removed/neutralized, `"Sample"` badges on testimonials/tutors, and all 6 `/online-tutoring-*` corridor links preserved in Sheet `08`.
- **Step 2 Verification:**
  - `npx tsc --noEmit`: exited 0.
  - `npx next build` (local Supabase env): exited 0; `/` prerendered static (`○ /`).
  - Local Playwright E2E (`playwright.local.config.ts`): 10 passed, 1 failed (Test 3b hit `canceling statement due to statement timeout` on `/dash/tutor/builder`, pre-existing slow-RLS local DB issue unrelated to `/`; Test 10 on `/dash/tutor/builder` passed).
  - Visual & layout check on `next start -p 3005`: `0px` horizontal overflow at `360x800` (`scrollWidth: 360`) and `1280x800` (`scrollWidth: 1280`); `#grade-4` opens `Ruby` panel and sets `#grade-4` hash.
- **What is next (Step 3 — Level 2, after user OK):**
  - Install `three` + `@types/three` in `apps/web`, build lazy-loaded (`next/dynamic` `ssr: false`) 3D campus backdrop using the same `SCHOOL_GRADES` data and scroll progress `0..1`, add capability gate + Lite/Full switch, measure and report the 3D chunk size, re-run checks, update `HANDOFF.md`, commit, and push.
- **Resume instructions:**
  1. `git checkout feat/school-homepage && git pull origin feat/school-homepage`
  2. Verify `git diff --name-only sec/phase-0c...HEAD` shows no protected-path files.
  3. Install `three` and `@types/three` in `apps/web`, implement Step 3 (Level 2 3D), build & measure 3D chunk, and verify.
- **Protected paths (do not touch):** auth, middleware/proxy, `/dash/*`, API routes, server actions, Supabase, migrations, env vars, billing, `/signup`, `/login`, `pricing/page.tsx`, `PROJECT_RULES.md`.
