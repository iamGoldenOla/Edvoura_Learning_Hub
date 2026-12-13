import http from 'http';
import { createClient } from '@supabase/supabase-js';
import { expect, test, type Page } from '@playwright/test';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl.startsWith('http://127.0.0.1:') && !supabaseUrl.startsWith('http://localhost:')) {
  throw new Error(`Refusing to run local E2E tests against non-local Supabase URL: ${supabaseUrl}`);
}
if (!anonKey || !serviceRoleKey) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY in environment');
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const RUN_ID = process.env.LOCAL_E2E_RUN_ID || `${Date.now()}`;
const TEST_PASS = 'SynthTestPass!2026';

async function findAuthUserByEmail(email: string) {
  const { data: profileRow } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .eq('email', email.toLowerCase())
    .maybeSingle();

  if (profileRow?.id) {
    const { data: userRes, error: userErr } = await supabaseAdmin.auth.admin.getUserById(profileRow.id);
    if (!userErr && userRes?.user) {
      return userRes.user;
    }
  }

  const { data, error } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 });
  if (error) throw error;
  return data.users.find((u) => (u.email || '').toLowerCase() === email.toLowerCase()) ?? null;
}

async function signupViaUi(
  page: Page,
  opts: {
    role: 'Student' | 'Parent' | 'Tutor';
    fullName: string;
    email: string;
    password: string;
    studentGrade?: string;
    parentChildDraft?: { name: string; grade: string };
  },
) {
  await page.goto('/signup');
  await page.getByRole('button', { name: new RegExp(`^${opts.role}`, 'i') }).click();
  await page.getByRole('button', { name: /continue/i }).click();

  await page.getByPlaceholder('Enter your full name').fill(opts.fullName);
  await page.getByPlaceholder('you@example.com').fill(opts.email);
  await page.getByPlaceholder('Minimum 6 characters').fill(opts.password);
  await page.getByPlaceholder('Re-enter your password').fill(opts.password);
  await page.getByRole('button', { name: /continue/i }).click();

  if (opts.role === 'Student' && opts.studentGrade) {
    await page.locator('select[name="grade"]').selectOption(opts.studentGrade);
  }

  if (opts.role === 'Parent' && opts.parentChildDraft) {
    await page.getByPlaceholder("Enter child's name").fill(opts.parentChildDraft.name);
    await page.locator('form select').nth(1).selectOption(opts.parentChildDraft.grade);
  }

  await page.getByRole('button', { name: /save and go to dashboard/i }).click();

  // UniqueCodeVerificationGate modal appears with generated pass code
  await expect(page.getByText('Your Security Access Code')).toBeVisible({ timeout: 60_000 });
  const codeText = (await page.locator('p.font-mono').first().innerText()).trim();
  const expectedPrefix =
    opts.role === 'Parent' ? 'PAR-' : opts.role === 'Tutor' ? 'TUT-' : 'EDV-';
  expect(codeText.startsWith(expectedPrefix)).toBeTruthy();

  // Wrong code is rejected by the modal gate
  await page.locator('input[placeholder^="Paste or type:"]').fill('WRONG-CODE-0000');
  await page.getByRole('button', { name: /verify code & enter dashboard/i }).click();
  await expect(page.getByText(/code does not match/i)).toBeVisible();

  // Exact code unlocks the role dashboard
  await page.locator('input[placeholder^="Paste or type:"]').fill(codeText);
  await page.getByRole('button', { name: /verify code & enter dashboard/i }).click();

  return codeText;
}

test.describe('Edvoura baseline working flows against local Docker Supabase', () => {
  const parentEmail = `synth.parent.${RUN_ID}@edvoura.test`;
  const existingChildEmail = `synth.student.${RUN_ID}@edvoura.test`;
  const addedWardEmail = `synth.ward.${RUN_ID}@edvoura.test`;
  const tutorEmail = `synth.tutor.${RUN_ID}@edvoura.test`;
  const quickPupilName = `Synth QuickPupil ${RUN_ID.slice(-4)}`;

  let studentCode = '';
  let tutorCode = '';

  const capturedEmails: Array<{
    status: number;
    authHeader: string;
    payload: { from?: string; to?: string[]; subject?: string; html?: string };
  }> = [];
  let emailStubServer: http.Server | null = null;

  test.beforeAll(async () => {
    emailStubServer = http.createServer((req, res) => {
      if (req.method === 'POST' && req.url === '/emails') {
        let raw = '';
        req.on('data', (chunk) => {
          raw += chunk;
        });
        req.on('end', () => {
          try {
            const payload = JSON.parse(raw || '{}');
            const lowerTo = (payload.to || []).map((addr: string) => String(addr).toLowerCase());
            const shouldHang = lowerTo.some((addr: string) => addr.includes('resendhang'));
            if (shouldHang) {
              capturedEmails.push({
                status: 0,
                authHeader: String(req.headers.authorization || ''),
                payload,
              });
              const hangTimer = setTimeout(() => {
                if (!res.writableEnded) {
                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ id: 'too-late' }));
                }
              }, 25_000);
              req.on('close', () => clearTimeout(hangTimer));
              return;
            }
            const shouldFail = lowerTo.some((addr: string) => addr.includes('resendfail'));
            const status = shouldFail ? 500 : 200;
            capturedEmails.push({
              status,
              authHeader: String(req.headers.authorization || ''),
              payload,
            });
            res.writeHead(status, { 'Content-Type': 'application/json' });
            if (shouldFail) {
              res.end(JSON.stringify({ message: 'Simulated Resend outage' }));
            } else {
              res.end(JSON.stringify({ id: `local-email-${capturedEmails.length}` }));
            }
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: String(err) }));
          }
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise<void>((resolve, reject) => {
      emailStubServer!.once('error', reject);
      emailStubServer!.listen(15499, '127.0.0.1', () => resolve());
    });

    await fetch(`${supabaseUrl}/auth/v1/health`).catch(() => {});
    await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1 }).catch(() => {});
  });

  test.afterAll(async () => {
    if (emailStubServer) {
      await new Promise<void>((resolve) => emailStubServer!.close(() => resolve()));
      emailStubServer = null;
    }
  });

  test('1. Student signup with EDV code gate, DB sync, and login code verification', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    studentCode = await signupViaUi(page, {
      role: 'Student',
      fullName: 'Synthetic Student One',
      email: existingChildEmail,
      password: TEST_PASS,
      studentGrade: '7',
    });

    await page.waitForURL('**/dash/student**');
    await expect(page.locator('body')).toContainText(/Synthetic Student One|Welcome/i);

    const user = await findAuthUserByEmail(existingChildEmail);
    expect(user).toBeTruthy();

    const [{ data: profile }, { data: roles }, { data: studentProfile }] = await Promise.all([
      supabaseAdmin.from('profiles').select('id, email, full_name').eq('id', user!.id).single(),
      supabaseAdmin.from('user_roles').select('role, revoked_at').eq('user_id', user!.id),
      supabaseAdmin.from('student_profiles').select('user_id, grade_level_id').eq('user_id', user!.id).single(),
    ]);

    expect(profile?.email).toBe(existingChildEmail);
    expect(roles?.some((r) => r.role === 'student' && !r.revoked_at)).toBeTruthy();
    expect(studentProfile?.user_id).toBe(user!.id);

    // Fresh context verifies /login code gate
    const loginCtx = await browser.newContext();
    const loginPage = await loginCtx.newPage();
    await loginPage.goto('/login');

    await loginPage.locator('input[name="email"]').fill(existingChildEmail);
    await loginPage.locator('input[name="uniqueCode"]').fill('EDV-WRONG-0000');
    await loginPage.locator('input[name="password"]').fill(TEST_PASS);
    await loginPage.getByRole('button', { name: /sign in/i }).click();
    await expect(loginPage.getByText(/invalid unique security pass code/i)).toBeVisible();

    await loginPage.locator('input[name="uniqueCode"]').fill(studentCode);
    await loginPage.locator('input[name="password"]').fill(TEST_PASS);
    await loginPage.getByRole('button', { name: /sign in/i }).click();
    await loginPage.waitForURL('**/dash/student**');

    await loginCtx.close();
    await context.close();
  });

  test('2. Parent signup -> code gate -> add ward & link existing child in /dash/parent/children', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    const parentCode = await signupViaUi(page, {
      role: 'Parent',
      fullName: 'Synthetic Parent One',
      email: parentEmail,
      password: TEST_PASS,
      parentChildDraft: { name: 'Signup Meta Child', grade: '5' },
    });
    expect(parentCode.startsWith('PAR-')).toBeTruthy();

    const parentWelcomeEmail = capturedEmails.find(
      (entry) =>
        entry.status === 200 &&
        entry.payload.to?.some((addr) => addr.toLowerCase() === parentEmail.toLowerCase()),
    );
    expect(parentWelcomeEmail).toBeTruthy();
    expect(parentWelcomeEmail!.payload.subject).toContain('Parent Security Pass Code');
    expect(parentWelcomeEmail!.payload.html || '').toContain(parentCode);

    await page.waitForURL('**/dash/parent**');
    await expect(page.getByText(/Welcome, Synthetic Parent One/i)).toBeVisible();

    const parentUser = await findAuthUserByEmail(parentEmail);
    expect(parentUser).toBeTruthy();
    expect(Array.isArray(parentUser!.user_metadata?.parent_children)).toBeTruthy();

    const [{ data: parentRoles }, { data: parentProfile }, { data: linksAfterSignup }] = await Promise.all([
      supabaseAdmin.from('user_roles').select('role').eq('user_id', parentUser!.id),
      supabaseAdmin.from('parent_profiles').select('user_id').eq('user_id', parentUser!.id).single(),
      supabaseAdmin.from('parent_student_links').select('*').eq('parent_user_id', parentUser!.id),
    ]);

    expect(parentRoles?.some((r) => r.role === 'parent')).toBeTruthy();
    expect(parentProfile?.user_id).toBe(parentUser!.id);
    // Phase F1: signup auto-provisions parent_student_links for wards supplied during registration
    expect(linksAfterSignup?.length ?? 0).toBe(1);

    // Add a new ward on /dash/parent/children
    await page.goto('/dash/parent/children');
    await page.getByLabel('Child full name').fill('Synthetic Added Ward');
    await page.getByLabel('Child email (optional)').fill(addedWardEmail);
    await page.getByRole('button', { name: /save children/i }).click();
    await expect(page.getByText('Child added successfully.')).toBeVisible();

    // Link existing student created in Test 1
    await page.getByLabel('Child existing email').fill(existingChildEmail);
    await page.getByRole('button', { name: /link existing child by email/i }).click();
    await expect(page.getByText('Existing child linked successfully.')).toBeVisible();

    const { data: linksAfterAdd } = await supabaseAdmin
      .from('parent_student_links')
      .select('student_user_id, is_active')
      .eq('parent_user_id', parentUser!.id);
    expect(linksAfterAdd?.length).toBe(3);

    // Verify /dash/parent renders linked wards immediately via parent_student_links
    await page.goto('/dash/parent');
    await expect(page.getByText(/Signup Meta Child/i).first()).toBeVisible();

    await context.close();
  });

  test('3a. Tutor signup with TUT code gate and login code verification', async ({ browser }) => {
    // A. Tutor signs up and lands on /dash/tutor
    const tutorCtx = await browser.newContext();
    const tutorPage = await tutorCtx.newPage();

    tutorCode = await signupViaUi(tutorPage, {
      role: 'Tutor',
      fullName: 'Synthetic Tutor One',
      email: tutorEmail,
      password: TEST_PASS,
    });
    expect(tutorCode.startsWith('TUT-')).toBeTruthy();
    await tutorPage.waitForURL('**/dash/tutor**');

    const tutorUser = await findAuthUserByEmail(tutorEmail);
    expect(tutorUser).toBeTruthy();
    const { data: tutorProfile } = await supabaseAdmin
      .from('tutor_profiles')
      .select('user_id, approval_status')
      .eq('user_id', tutorUser!.id)
      .single();
    // Phase F1: new self-signup tutors start 'pending' until admin approval
    expect(tutorProfile?.approval_status).toBe('pending');
    await expect(tutorPage.getByText(/Your tutor profile is awaiting admin approval/i)).toBeVisible();

    // Pending tutors cannot create assignments via RPC until approved
    const pendingClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: true },
    });
    await pendingClient.auth.signInWithPassword({ email: tutorEmail, password: TEST_PASS });
    const blockedAssign = await pendingClient.rpc('create_tutor_assignment', {
      assignment_title: 'Blocked Pending Test',
      subject_name: 'Mathematics',
      grade_level_code: 'grade_7',
    });
    expect(blockedAssign.error).toBeTruthy();
    expect(blockedAssign.error!.message).toContain('Tutor approval required');

    // Approve tutor for downstream assignment/grading tests & verify hold banner clears
    await supabaseAdmin
      .from('tutor_profiles')
      .update({ approval_status: 'approved' })
      .eq('user_id', tutorUser!.id);
    await tutorPage.reload();
    await expect(tutorPage.getByText(/Your tutor profile is awaiting admin approval/i)).toHaveCount(0);

    // Verify tutor can also log back in via /login with TUT code
    const tutorReloginCtx = await browser.newContext();
    const tutorReloginPage = await tutorReloginCtx.newPage();
    await tutorReloginPage.goto('/login');
    await tutorReloginPage.locator('input[name="email"]').fill(tutorEmail);
    await tutorReloginPage.locator('input[name="uniqueCode"]').fill(tutorCode);
    await tutorReloginPage.locator('input[name="password"]').fill(TEST_PASS);
    await tutorReloginPage.getByRole('button', { name: /sign in/i }).click();
    await tutorReloginPage.waitForURL('**/dash/tutor**');
    await tutorReloginCtx.close();
    await tutorCtx.close();
  });

  test('3b. Tutor assignment creation -> student submission -> tutor grading', async ({ browser }) => {
    test.slow();
    const tutorCtx = await browser.newContext();
    const tutorPage = await tutorCtx.newPage();
    let activeTutorEmail = tutorEmail;
    let activeTutorCode = tutorCode || ((await findAuthUserByEmail(tutorEmail))?.user_metadata?.unique_code as string | undefined) || '';
    if (!activeTutorCode) {
      activeTutorEmail = `synth.tutor.3b.${RUN_ID}@edvoura.test`;
      activeTutorCode = await signupViaUi(tutorPage, {
        role: 'Tutor',
        fullName: 'Synthetic Tutor ThreeB',
        email: activeTutorEmail,
        password: TEST_PASS,
      });
    } else {
      await tutorPage.goto('/login');
      await tutorPage.locator('input[name="email"]').fill(activeTutorEmail);
      await tutorPage.locator('input[name="uniqueCode"]').fill(activeTutorCode);
      await tutorPage.locator('input[name="password"]').fill(TEST_PASS);
      await tutorPage.getByRole('button', { name: /sign in/i }).click();
    }
    await tutorPage.waitForURL('**/dash/tutor**');

    const studentCtx = await browser.newContext();
    const studentPage = await studentCtx.newPage();
    if (!studentCode) {
      const student3bEmail = `synth.student.3b.${RUN_ID}@edvoura.test`;
      await signupViaUi(studentPage, {
        role: 'Student',
        fullName: 'Synthetic Student ThreeB',
        email: student3bEmail,
        password: TEST_PASS,
        studentGrade: '7',
      });
      await studentPage.waitForURL('**/dash/student**');
    }

    // B. Tutor creates a Grade 7 Mathematics assignment on /dash/tutor/builder
    const assignmentTitle = `Synthetic Algebra Mission ${RUN_ID}`;
    await tutorPage.goto('/dash/tutor/builder');
    const newAssignmentBtn = tutorPage.getByRole('button', { name: /new assignment/i });
    if (await newAssignmentBtn.isVisible().catch(() => false)) {
      await newAssignmentBtn.click();
    }
    await tutorPage.getByPlaceholder('Assignment title').fill(assignmentTitle);
    const subjectSelect = tutorPage.locator('select').filter({ has: tutorPage.locator('option[value="Mathematics"]') }).first();
    const gradeSelect = tutorPage.locator('select').filter({ has: tutorPage.locator('option[value="grade_7"]') }).first();
    await subjectSelect.waitFor({ state: 'visible' });
    await gradeSelect.waitFor({ state: 'visible' });
    // Wait for initial loadBuilderData() hydration to populate default subject/grade before overriding
    await expect(subjectSelect).not.toHaveValue('');
    await expect(gradeSelect).not.toHaveValue('');
    await subjectSelect.selectOption('Mathematics');
    await gradeSelect.selectOption('grade_7');
    await expect(subjectSelect).toHaveValue('Mathematics');
    await expect(gradeSelect).toHaveValue('grade_7');
    await tutorPage.getByPlaceholder('Instructions for students').fill('Solve 2x + 4 = 10 cleanly.');
    await tutorPage.getByRole('button', { name: /publish assignment/i }).click();
    await expect(tutorPage.getByText(/Assignment published and shared with/i).first()).toBeVisible();

    // C. Student signs in (if using Test 1 student), sees assignment, and submits response (+ storage upload)
    if (studentCode) {
      await studentPage.goto('/login');
      await studentPage.locator('input[name="email"]').fill(existingChildEmail);
      await studentPage.locator('input[name="uniqueCode"]').fill(studentCode);
      await studentPage.locator('input[name="password"]').fill(TEST_PASS);
      await studentPage.getByRole('button', { name: /sign in/i }).click();
      await studentPage.waitForURL('**/dash/student**');
    }

    await studentPage.goto('/dash/student/assignments');
    const card = studentPage.locator('article', { hasText: assignmentTitle });
    await expect(card).toBeVisible();
    await card.getByPlaceholder(/add a short answer or note/i).fill('x equals 3');
    await card.locator('input[type="file"]').setInputFiles({
      name: 'synthetic-work.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n% synthetic test payload\n'),
    });
    await card.getByRole('button', { name: /submit assignment/i }).click();
    await expect(studentPage.locator('article', { hasText: assignmentTitle })).toContainText(/submitted/i, { timeout: 120_000 });

    // D. Tutor grades the submission on /dash/tutor/grading
    await tutorPage.goto('/dash/tutor/grading');
    await expect(tutorPage.getByText(assignmentTitle)).toBeVisible();
    await tutorPage.getByPlaceholder('e.g. 95').first().fill('92');
    await tutorPage.getByPlaceholder('Great job on...').first().fill('Great algebraic steps.');
    await tutorPage.getByRole('button', { name: /save grade/i }).first().click();
    await expect(tutorPage.getByText('Submission graded successfully.')).toBeVisible();

    // E. Student verifies Completed tab shows score & feedback
    await studentPage.reload();
    await studentPage.getByRole('tab', { name: /completed/i }).click();
    const gradedCard = studentPage.locator('article', { hasText: assignmentTitle });
    await expect(gradedCard).toBeVisible();
    await expect(gradedCard).toContainText('Score 92%');
    await expect(gradedCard).toContainText('Great algebraic steps.');

    await studentCtx.close();
    await tutorCtx.close();
  });

  test('4. Tutor Roster Quick-Onboard pupil flow & Phase 0 access guard check', async ({ browser, request }) => {
    // Phase 0 endpoints remain locked
    const onboardRes = await request.post('/api/admin/onboard-pupils');
    expect(onboardRes.status()).toBe(403);
    const deleteChildRes = await request.post('/api/compliance/delete-child-data', { data: {} });
    expect(deleteChildRes.status()).toBe(401);

    // Authenticated tutor uses QuickAddPupilModal on /dash/tutor/roster
    const tutorCtx = await browser.newContext();
    const tutorPage = await tutorCtx.newPage();
    let activeTutorEmail = tutorEmail;
    let activeTutorCode = tutorCode;
    if (!activeTutorCode) {
      activeTutorEmail = `synth.tutor.4.${RUN_ID}@edvoura.test`;
      activeTutorCode = await signupViaUi(tutorPage, {
        role: 'Tutor',
        fullName: 'Synthetic Tutor Four',
        email: activeTutorEmail,
        password: TEST_PASS,
      });
    } else {
      await tutorPage.goto('/login');
      await tutorPage.locator('input[name="email"]').fill(activeTutorEmail);
      await tutorPage.locator('input[name="uniqueCode"]').fill(activeTutorCode);
      await tutorPage.locator('input[name="password"]').fill(TEST_PASS);
      await tutorPage.getByRole('button', { name: /sign in/i }).click();
    }
    await tutorPage.waitForURL('**/dash/tutor**');

    await tutorPage.goto('/dash/tutor/schedule');
    await tutorPage.getByRole('button', { name: /\+ Add New Pupil/i }).click();

    const emailCountBeforeOptB = capturedEmails.length;
    const modal = tutorPage
      .locator('div.fixed')
      .filter({ hasText: /Add New Pupil & Set Meet Link|Pupil Onboarded Successfully!/ });
    await modal.getByPlaceholder(/Titomi Lawson/i).fill(quickPupilName);
    await modal.locator('select').first().selectOption('3');
    // Option B: no parent email supplied
    await modal.getByPlaceholder(/meet\.google\.com/i).fill('https://meet.google.com/syn-thet-ic1');
    await modal.getByRole('button', { name: /save & link google meet room/i }).click();

    await expect(modal.getByText('Pupil Onboarded Successfully!')).toBeVisible();
    await expect(
      modal.getByText(/No real parent email supplied\. Share the one-time setup link below directly\./i),
    ).toBeVisible();
    expect(capturedEmails.length).toBe(emailCountBeforeOptB);

    const setupLinkInput = modal.getByLabel('One-time set-password link');
    await expect(setupLinkInput).toBeVisible();
    const pupilSetupLink = await setupLinkInput.inputValue();
    expect(pupilSetupLink).toContain('/auth/callback?token_hash=');
    expect(pupilSetupLink).toContain('type=recovery');

    await modal.getByRole('button', { name: /^done$/i }).click();
    await expect(modal).toBeHidden();

    const { data: onboardedProfile } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email')
      .eq('full_name', quickPupilName)
      .single();
    expect(onboardedProfile).toBeTruthy();

    const { data: sp } = await supabaseAdmin
      .from('student_profiles')
      .select('personal_meet_url')
      .eq('user_id', onboardedProfile!.id)
      .single();
    expect(sp?.personal_meet_url).toBe('https://meet.google.com/syn-thet-ic1');

    // Option B end-to-end: pupil opens one-time link, sets password on /reset-password, and signs in
    const pupilNewPass = 'PupilCustomPass!2026';
    const pupilCtx = await browser.newContext();
    const pupilPage = await pupilCtx.newPage();
    await pupilPage.goto(pupilSetupLink);
    await pupilPage.waitForURL('**/reset-password**');
    await pupilPage.locator('input[name="password"]').fill(pupilNewPass);
    await pupilPage.locator('input[name="confirmPassword"]').fill(pupilNewPass);
    await pupilPage.getByRole('button', { name: /update password/i }).click();
    await expect(pupilPage.getByText(/Your password has been updated/i)).toBeVisible();

    await pupilPage.goto('/login');
    await pupilPage.locator('input[name="email"]').fill(onboardedProfile!.email);
    await pupilPage.locator('input[name="uniqueCode"]').fill(`EDV-QUICK-${RUN_ID.slice(-4)}`);
    await pupilPage.locator('input[name="password"]').fill(pupilNewPass);
    await pupilPage.getByRole('button', { name: /sign in/i }).click();
    await pupilPage.waitForURL('**/dash/student**');

    await pupilCtx.close();
    await tutorCtx.close();
  });

  test('5. Quick-Onboard Option A sends one-time setup links when real parent email is supplied', async ({ browser }) => {
    const optAPupilName = `Synth OptA Pupil ${RUN_ID.slice(-4)}`;
    const realParentEmail = `synth.opta.parent.${RUN_ID}@example.com`;
    const tutorCtx = await browser.newContext();
    const tutorPage = await tutorCtx.newPage();

    let activeTutorEmail = tutorEmail;
    let activeTutorCode = tutorCode;
    if (!activeTutorCode) {
      activeTutorEmail = `synth.tutor.5.${RUN_ID}@edvoura.test`;
      activeTutorCode = await signupViaUi(tutorPage, {
        role: 'Tutor',
        fullName: 'Synthetic Tutor Five',
        email: activeTutorEmail,
        password: TEST_PASS,
      });
    } else {
      await tutorPage.goto('/login');
      await tutorPage.locator('input[name="email"]').fill(activeTutorEmail);
      await tutorPage.locator('input[name="uniqueCode"]').fill(activeTutorCode);
      await tutorPage.locator('input[name="password"]').fill(TEST_PASS);
      await tutorPage.getByRole('button', { name: /sign in/i }).click();
    }
    await tutorPage.waitForURL('**/dash/tutor**');

    await tutorPage.goto('/dash/tutor/schedule');
    await tutorPage.getByRole('button', { name: /\+ Add New Pupil/i }).click();

    const modal = tutorPage
      .locator('div.fixed')
      .filter({ hasText: /Add New Pupil & Set Meet Link|Pupil Onboarded Successfully!/ });
    await modal.getByPlaceholder(/Titomi Lawson/i).fill(optAPupilName);
    await modal.locator('select').first().selectOption('4');
    await modal.getByPlaceholder('parent@gmail.com').fill(realParentEmail);
    await modal.getByPlaceholder(/meet\.google\.com/i).fill('https://meet.google.com/opt-aone-123');
    await modal.getByRole('button', { name: /save & link google meet room/i }).click();

    await expect(modal.getByText('Pupil Onboarded Successfully!')).toBeVisible();
    await expect(modal.getByText(`One-time setup email sent to ${realParentEmail}.`)).toBeVisible();

    const dispatched = capturedEmails.find((entry) =>
      entry.payload.to?.some((addr) => addr.toLowerCase() === realParentEmail.toLowerCase()),
    );
    expect(dispatched).toBeTruthy();
    expect(dispatched!.authHeader).toBe('Bearer re_local_test_key');
    expect(dispatched!.payload.subject).toContain(optAPupilName);

    const html = dispatched!.payload.html || '';
    const linkMatches = [...html.matchAll(/href="(http[^"]+\/auth\/callback\?[^"]+)"/g)].map((m) =>
      m[1].replace(/&amp;/g, '&'),
    );
    expect(linkMatches.length).toBe(2);

    const { data: onboardedOptA } = await supabaseAdmin
      .from('profiles')
      .select('id, email')
      .eq('full_name', optAPupilName)
      .single();
    expect(onboardedOptA).toBeTruthy();

    const { data: links } = await supabaseAdmin
      .from('parent_student_links')
      .select('parent_user_id, student_user_id')
      .eq('student_user_id', onboardedOptA!.id);
    expect(links?.length).toBe(1);

    // Parent clicks emailed setup link and sets a password
    const parentCtx = await browser.newContext();
    const parentPage = await parentCtx.newPage();
    await parentPage.goto(linkMatches[1]);
    await parentPage.waitForURL('**/reset-password**');
    await parentPage.locator('input[name="password"]').fill('ParentCustomPass!2026');
    await parentPage.locator('input[name="confirmPassword"]').fill('ParentCustomPass!2026');
    await parentPage.getByRole('button', { name: /update password/i }).click();
    await expect(parentPage.getByText(/Your password has been updated/i)).toBeVisible();

    await parentCtx.close();
    await tutorCtx.close();
  });

  test('6. Phase 0b: sync_current_user_membership role lock, attach_assignment_asset guard, and anon REVOKEs', async () => {
    const createUserClient = () =>
      createClient(supabaseUrl, anonKey, {
        auth: { autoRefreshToken: false, persistSession: true },
      });

    // (anon) Unauthenticated calls to revoked public RPCs must fail
    const unauthClient = createUserClient();
    const [anonSync, anonAttach, anonCreateAssign, anonTriggerRpc] = await Promise.all([
      unauthClient.rpc('sync_current_user_membership'),
      unauthClient.rpc('attach_assignment_asset', {
        target_assignment_id: '00000000-0000-0000-0000-000000000000',
        object_path: 'assignments/fake/file.pdf',
      }),
      unauthClient.rpc('create_tutor_assignment', {
        assignment_title: 'Unauth',
        subject_name: 'Mathematics',
        grade_level_code: 'grade_7',
      }),
      unauthClient.rpc('handle_new_auth_user'),
    ]);
    expect(anonSync.error).toBeTruthy();
    expect(anonAttach.error).toBeTruthy();
    expect(anonCreateAssign.error).toBeTruthy();
    expect(anonTriggerRpc.error).toBeTruthy();

    // (a) signUp with role super_admin must NEVER grant admin or super_admin
    const escClient = createUserClient();
    const escEmail = `synth.phase0b.super.${RUN_ID}@edvoura.test`;
    const escSignUp = await escClient.auth.signUp({
      email: escEmail,
      password: TEST_PASS,
      options: { data: { role: 'super_admin', full_name: 'Synth Super Attempt' } },
    });
    expect(escSignUp.error).toBeNull();
    const escUserId = escSignUp.data.user!.id;
    if (!escSignUp.data.session) {
      await supabaseAdmin.auth.admin.updateUserById(escUserId, { email_confirm: true });
      const signInRes = await escClient.auth.signInWithPassword({ email: escEmail, password: TEST_PASS });
      expect(signInRes.error).toBeNull();
      expect(signInRes.data.session?.access_token).toBeTruthy();
    }
    const escSync = await escClient.rpc('sync_current_user_membership');
    expect(escSync.error).toBeNull();
    expect(escSync.data?.role).toBe('student');

    const [{ data: escRoles }, { data: escAdminProf }] = await Promise.all([
      supabaseAdmin.from('user_roles').select('role').eq('user_id', escUserId),
      supabaseAdmin.from('admin_profiles').select('user_id').eq('user_id', escUserId),
    ]);
    expect(escRoles?.map((r) => r.role)).toEqual(['student']);
    expect(escAdminProf?.length ?? 0).toBe(0);

    // (b) signUp as student, then updateUser({ data: { role: 'tutor' } }) -> role stays student
    const mutClient = createUserClient();
    const mutEmail = `synth.phase0b.mut.${RUN_ID}@edvoura.test`;
    const mutSignUp = await mutClient.auth.signUp({
      email: mutEmail,
      password: TEST_PASS,
      options: { data: { role: 'student', full_name: 'Synth Mutate Student' } },
    });
    expect(mutSignUp.error).toBeNull();
    const mutUserId = mutSignUp.data.user!.id;
    if (!mutSignUp.data.session) {
      await supabaseAdmin.auth.admin.updateUserById(mutUserId, { email_confirm: true });
      const signInRes = await mutClient.auth.signInWithPassword({ email: mutEmail, password: TEST_PASS });
      expect(signInRes.error).toBeNull();
      expect(signInRes.data.session?.access_token).toBeTruthy();
    }
    const firstSync = await mutClient.rpc('sync_current_user_membership');
    expect(firstSync.error).toBeNull();
    expect(firstSync.data?.role).toBe('student');

    const upd = await mutClient.auth.updateUser({ data: { role: 'tutor' } });
    expect(upd.error).toBeNull();
    await mutClient.auth.refreshSession();

    const secondSync = await mutClient.rpc('sync_current_user_membership');
    expect(secondSync.error).toBeNull();
    expect(secondSync.data?.role).toBe('student');

    const [{ data: mutRoles }, { data: mutTutorProf }] = await Promise.all([
      supabaseAdmin.from('user_roles').select('role').eq('user_id', mutUserId),
      supabaseAdmin.from('tutor_profiles').select('user_id').eq('user_id', mutUserId),
    ]);
    expect(mutRoles?.map((r) => r.role)).toEqual(['student']);
    expect(mutTutorProf?.length ?? 0).toBe(0);

    // Also prove attach_assignment_asset rejects student caller
    const studentAttach = await mutClient.rpc('attach_assignment_asset', {
      target_assignment_id: '00000000-0000-0000-0000-000000000000',
      object_path: 'assignments/fake/hack.pdf',
    });
    expect(studentAttach.error).toBeTruthy();

    // (c) Existing users (admin / parent / tutor) keep their roles even if metadata is changed
    const existingAdminEmail = `synth.phase0b.admin.${RUN_ID}@edvoura.test`;
    const createdAdmin = await supabaseAdmin.auth.admin.createUser({
      email: existingAdminEmail,
      password: TEST_PASS,
      email_confirm: true,
      user_metadata: { full_name: 'Synth Existing Admin', role: 'admin' },
    });
    expect(createdAdmin.error).toBeNull();
    const existingAdminId = createdAdmin.data.user!.id;
    await supabaseAdmin.from('user_roles').upsert({ user_id: existingAdminId, role: 'admin' });
    await supabaseAdmin.from('admin_profiles').upsert({ user_id: existingAdminId });

    const adminClient = createUserClient();
    const adminLogin = await adminClient.auth.signInWithPassword({
      email: existingAdminEmail,
      password: TEST_PASS,
    });
    expect(adminLogin.error).toBeNull();
    await adminClient.auth.updateUser({ data: { role: 'student' } });
    await adminClient.auth.refreshSession();
    const adminSync = await adminClient.rpc('sync_current_user_membership');
    expect(adminSync.error).toBeNull();
    expect(adminSync.data?.role).toBe('admin');

    const { data: adminRolesAfter } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', existingAdminId);
    expect(adminRolesAfter?.map((r) => r.role)).toEqual(['admin']);
  });

  test('7. Parent signup succeeds cleanly even when Resend email dispatch fails', async ({ browser }) => {
    const failParentEmail = `synth.parent.resendfail.${RUN_ID}@edvoura.test`;
    const context = await browser.newContext();
    const page = await context.newPage();

    const failCode = await signupViaUi(page, {
      role: 'Parent',
      fullName: 'Synthetic Parent ResendFail',
      email: failParentEmail,
      password: TEST_PASS,
      parentChildDraft: { name: 'Resilience Child', grade: '4' },
    });
    expect(failCode.startsWith('PAR-')).toBeTruthy();
    await page.waitForURL('**/dash/parent**');

    const failedAttempt = capturedEmails.find(
      (entry) =>
        entry.status === 500 &&
        entry.payload.to?.some((addr) => addr.toLowerCase() === failParentEmail.toLowerCase()),
    );
    expect(failedAttempt).toBeTruthy();

    await context.close();
  });

  test('8. Parent signup is not delayed by a hanging Resend endpoint (4s timeout)', async ({ browser }) => {
    const hangParentEmail = `synth.parent.resendhang.${RUN_ID}@edvoura.test`;
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('/signup');
    await page.getByRole('button', { name: /^Parent/i }).click();
    await page.getByRole('button', { name: /continue/i }).click();
    await page.getByPlaceholder('Enter your full name').fill('Synthetic Parent HangTest');
    await page.getByPlaceholder('you@example.com').fill(hangParentEmail);
    await page.getByPlaceholder('Minimum 6 characters').fill(TEST_PASS);
    await page.getByPlaceholder('Re-enter your password').fill(TEST_PASS);
    await page.getByRole('button', { name: /continue/i }).click();
    await page.getByPlaceholder("Enter child's name").fill('Hang Child');
    await page.locator('form select').nth(1).selectOption('4');

    const startedAt = Date.now();
    await page.getByRole('button', { name: /save and go to dashboard/i }).click();
    await expect(page.getByText('Your Security Access Code')).toBeVisible({ timeout: 20_000 });
    const elapsedMs = Date.now() - startedAt;
    expect(elapsedMs).toBeLessThan(18_000);

    const codeText = (await page.locator('p.font-mono').first().innerText()).trim();
    expect(codeText.startsWith('PAR-')).toBeTruthy();
    await page.locator('input[placeholder^="Paste or type:"]').fill(codeText);
    await page.getByRole('button', { name: /verify code & enter dashboard/i }).click();
    await page.waitForURL('**/dash/parent**');

    const hangAttempt = capturedEmails.find(
      (entry) =>
        entry.status === 0 &&
        entry.payload.to?.some((addr) => addr.toLowerCase() === hangParentEmail.toLowerCase()),
    );
    expect(hangAttempt).toBeTruthy();

    await context.close();
  });

  test('9. Revoked user sees clean access-removed message on login and /dash instead of unhandled error', async ({ browser }) => {
    const revokedEmail = `synth.phase0b.revoked.${RUN_ID}@edvoura.test`;
    const revokedCode = `EDV-REV-${RUN_ID.slice(-4)}`;
    const created = await supabaseAdmin.auth.admin.createUser({
      email: revokedEmail,
      password: TEST_PASS,
      email_confirm: true,
      user_metadata: { full_name: 'Synth Revoked User', role: 'student', unique_code: revokedCode },
    });
    expect(created.error).toBeNull();
    const revokedId = created.data.user!.id;

    await supabaseAdmin.from('profiles').upsert({
      id: revokedId,
      email: revokedEmail,
      full_name: 'Synth Revoked User',
    });
    await supabaseAdmin.from('user_roles').upsert({
      user_id: revokedId,
      role: 'student',
      revoked_at: new Date().toISOString(),
    });

    // Direct RPC rejects cleanly with Account access removed
    const directClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: true },
    });
    await directClient.auth.signInWithPassword({ email: revokedEmail, password: TEST_PASS });
    const syncRes = await directClient.rpc('sync_current_user_membership');
    expect(syncRes.error).toBeTruthy();
    expect(syncRes.error!.message).toContain('Account access removed');

    // UI login shows clean message instead of unhandled error
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.locator('input[name="email"]').fill(revokedEmail);
    await page.locator('input[name="uniqueCode"]').fill(revokedCode);
    await page.locator('input[name="password"]').fill(TEST_PASS);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/Your account access has been removed/i)).toBeVisible();

    await ctx.close();
  });

  test('10. Tutor builder preserves user-selected subject and grade while loadBuilderData is still in flight', async ({ browser }) => {
    const tutorCtx = await browser.newContext();
    const tutorPage = await tutorCtx.newPage();

    let activeEmail = tutorEmail;
    let activeCode = tutorCode;
    if (!activeCode) {
      activeEmail = `synth.tutor.10.${RUN_ID}@edvoura.test`;
      activeCode = await signupViaUi(tutorPage, {
        role: 'Tutor',
        fullName: 'Synthetic Tutor Ten',
        email: activeEmail,
        password: TEST_PASS,
      });
    } else {
      await tutorPage.goto('/login');
      await tutorPage.locator('input[name="email"]').fill(activeEmail);
      await tutorPage.locator('input[name="uniqueCode"]').fill(activeCode);
      await tutorPage.locator('input[name="password"]').fill(TEST_PASS);
      await tutorPage.getByRole('button', { name: /sign in/i }).click();
    }
    await tutorPage.waitForURL('**/dash/tutor**');

    let studentProfilesResolved = false;
    // Isolate the UI hydration race from the known slow assignments/quizzes RLS query
    await tutorPage.route('**/rest/v1/assignments*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await tutorPage.route('**/rest/v1/quizzes*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await tutorPage.route('**/rest/v1/student_profiles*', async (route) => {
      await new Promise((r) => setTimeout(r, 2500));
      studentProfilesResolved = true;
      await route.continue();
    });

    await tutorPage.goto('/dash/tutor/builder');
    const newAssignmentBtn = tutorPage.getByRole('button', { name: /new assignment/i });
    if (await newAssignmentBtn.isVisible().catch(() => false)) {
      await newAssignmentBtn.click();
    }

    const subjectSelect = tutorPage.locator('select').filter({ has: tutorPage.locator('option[value="Mathematics"]') }).first();
    const gradeSelect = tutorPage.locator('select').filter({ has: tutorPage.locator('option[value="grade_7"]') }).first();
    await subjectSelect.waitFor({ state: 'visible' });
    await gradeSelect.waitFor({ state: 'visible' });

    // Select while student_profiles (and therefore loadBuilderData tail) is still in flight
    expect(studentProfilesResolved).toBeFalsy();
    await subjectSelect.selectOption('Mathematics');
    await gradeSelect.selectOption('grade_7');
    await expect(subjectSelect).toHaveValue('Mathematics');
    await expect(gradeSelect).toHaveValue('grade_7');

    // Wait for loadBuilderData to finish completely and verify it did NOT overwrite user selection
    await expect.poll(() => studentProfilesResolved, { timeout: 15_000 }).toBeTruthy();
    await tutorPage.waitForTimeout(500);
    await expect(subjectSelect).toHaveValue('Mathematics');
    await expect(gradeSelect).toHaveValue('grade_7');

    await tutorCtx.close();
  });

  test('11. Contact inquiry persists to lead_captures and /api/inquiries enforces admin auth', async ({ browser, request }) => {
    const unauthGet = await request.get('/api/inquiries');
    expect(unauthGet.status()).toBe(401);

    const inquiryEmail = `synth.lead.${RUN_ID}@example.com`;
    const postRes = await request.post('/api/inquiries', {
      data: {
        fullName: 'Synthetic Inquiry Parent',
        email: inquiryEmail,
        phone: '+2348000000001',
        country: 'Nigeria',
        subject: 'Grade 5 Assessment Inquiry',
        message: 'Looking for both 1-on-1 and Group Assembly classes.',
      },
    });
    expect(postRes.status()).toBe(200);
    const postJson = await postRes.json();
    expect(postJson.success).toBeTruthy();

    const { data: leadRow } = await supabaseAdmin
      .from('lead_captures')
      .select('id, email, subject_topic')
      .eq('email', inquiryEmail)
      .single();
    expect(leadRow?.subject_topic).toBe('Grade 5 Assessment Inquiry');

    // Non-admin student session receives 403 on GET /api/inquiries
    if (studentCode) {
      const studentCtx = await browser.newContext();
      const studentPage = await studentCtx.newPage();
      await studentPage.goto('/login');
      await studentPage.locator('input[name="email"]').fill(existingChildEmail);
      await studentPage.locator('input[name="uniqueCode"]').fill(studentCode);
      await studentPage.locator('input[name="password"]').fill(TEST_PASS);
      await studentPage.getByRole('button', { name: /sign in/i }).click();
      await studentPage.waitForURL('**/dash/student**');

      const studentGetRes = await studentPage.request.get('/api/inquiries');
      expect(studentGetRes.status()).toBe(403);
      await studentCtx.close();
    }
  });

  test('12. Student signup class_format persists and School Assembly + Key-Stage Peer Rooms enforce safety boundaries', async ({ browser }) => {
    const fmtStudentEmail = `synth.group.student.${RUN_ID}@edvoura.test`;
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    await page.goto('/signup?role=student&grade=5');
    await page.getByRole('button', { name: /^Student/i }).click();
    await page.getByRole('button', { name: /continue/i }).click();
    await page.getByPlaceholder('Enter your full name').fill('Synthetic Group Learner');
    await page.getByPlaceholder('you@example.com').fill(fmtStudentEmail);
    await page.getByPlaceholder('Minimum 6 characters').fill(TEST_PASS);
    await page.getByPlaceholder('Re-enter your password').fill(TEST_PASS);
    await page.getByRole('button', { name: /continue/i }).click();

    await expect(page.locator('select[name="grade"]')).toHaveValue('5');
    await page.getByRole('button', { name: /Group Classes/i }).click();
    await page.getByRole('button', { name: /save and go to dashboard/i }).click();

    await expect(page.getByText('Your Security Access Code')).toBeVisible({ timeout: 60_000 });
    const fmtCode = (await page.locator('p.font-mono').first().innerText()).trim();
    await page.locator('input[placeholder^="Paste or type:"]').fill(fmtCode);
    await page.getByRole('button', { name: /verify code & enter dashboard/i }).click();
    await page.waitForURL('**/dash/student**');

    await expect(page.getByText(/Format:\s*Group Classes/i)).toBeVisible();

    // School Assembly weekly pledge persistence across reload
    await page.goto('/dash/student/assembly');
    await expect(page.getByText(/Enrollment Mode:\s*Group Classes/i)).toBeVisible();
    await page.getByRole('button', { name: /Commit to This Value/i }).first().click();
    await page.waitForTimeout(600);
    await page.reload();
    await expect(page.getByText(/Pledged for This Week/i).first()).toBeVisible();

    // Key-Stage Peer Game Rooms: create KS2 room & block cross-KS (KS4) code
    await page.goto('/dash/student/games/rooms');
    await expect(page.getByText(/Peer Game Rooms \(KS2\)/i)).toBeVisible();
    await page.getByRole('button', { name: /Post to KS2 Lobby/i }).click();
    await expect(page.getByText(/Open KS2 Classmate Rooms/i)).toBeVisible();

    await page.getByPlaceholder(/e\.g\. EDV-KS2-/i).fill('EDV-KS4-CROSS');
    await page.getByRole('button', { name: /Validate Key Stage & Join Room/i }).click();
    await expect(page.getByText(/Safety Lock: That invite is locked to KS4/i)).toBeVisible();

    await ctx.close();
  });

  test('13. Track 2 E2E: No standalone sports pages, two-student Realtime peer room sync, and tutor Assembly -> student hall', async ({ browser, request }) => {
    test.setTimeout(480_000);
    // 1. Verify Football Pitch and Basketball Court do NOT have separate /campus/* pages
    const pitchPageRes = await request.get('/campus/sports-pitch');
    expect(pitchPageRes.status()).toBe(404);
    const courtPageRes = await request.get('/campus/basketball-court');
    expect(courtPageRes.status()).toBe(404);

    // Verify homepage shows them as live campus attractions without /campus/sports-* links
    const homeCtx = await browser.newContext();
    const homePage = await homeCtx.newPage();
    await homePage.goto('/');
    await expect(homePage.locator('a[href="/campus/sports-pitch"], a[href="/campus/basketball-court"]')).toHaveCount(0);
    await expect(homePage.getByRole('button', { name: /Football Pitch & Athletics Track/i })).toBeAttached();
    await expect(homePage.getByRole('button', { name: /Campus Basketball Court/i })).toBeAttached();
    await homeCtx.close();

    // 2. Two signed-in Grade 5 (KS2) students syncing live in the same Peer Game Room
    const peerAEmail = `synth.peer.a.${RUN_ID}@edvoura.test`;
    const peerBEmail = `synth.peer.b.${RUN_ID}@edvoura.test`;
    const assemblyTutorEmail = `synth.assembly.tutor.${RUN_ID}@edvoura.test`;

    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await signupViaUi(pageA, {
      role: 'Student',
      fullName: 'SynthPeerA Learner',
      email: peerAEmail,
      password: TEST_PASS,
      studentGrade: '5',
    });
    await pageA.waitForURL('**/dash/student**');

    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await signupViaUi(pageB, {
      role: 'Student',
      fullName: 'SynthPeerB Learner',
      email: peerBEmail,
      password: TEST_PASS,
      studentGrade: '5',
    });
    await pageB.waitForURL('**/dash/student**');

    await pageA.goto('/dash/student/games/rooms');
    await pageA.getByRole('button', { name: /Post to KS2 Lobby/i }).click();
    await expect(pageA.getByText(/Published live to KS2 lobby/i)).toBeVisible();
    await pageA.getByRole('link', { name: /Enter Room/i }).click();
    await pageA.waitForURL('**/dash/student/games/millionaire?challenge=**');

    const sharedChallengeUrl = pageA.url();
    const challengeCode = new URL(sharedChallengeUrl).searchParams.get('challenge');
    expect(challengeCode).toBeTruthy();

    // Second Grade 5 student sees A's open KS2 room in the lobby and joins it
    await pageB.goto('/dash/student/games/rooms');
    await expect(pageB.getByText(challengeCode!)).toBeVisible({ timeout: 15_000 });
    await pageB.getByRole('link', { name: new RegExp(`Enter room ${challengeCode}`, 'i') }).click();
    await pageB.waitForURL(`**/dash/student/games/millionaire?challenge=${challengeCode}**`);

    await expect(pageA.getByText(`Live Room ${challengeCode}`)).toBeVisible();
    await expect(pageB.getByText(`Live Room ${challengeCode}`)).toBeVisible();
    await expect(pageA.getByText(/SynthPeerA/)).toBeVisible({ timeout: 15_000 });
    await expect(pageB.getByText(/SynthPeerB/)).toBeVisible({ timeout: 15_000 });

    // Host Student A closes the room from the lobby and confirms persistence
    await pageA.goto('/dash/student/games/rooms');
    await expect(pageA.getByText(challengeCode!)).toBeVisible();
    await pageA.getByRole('button', { name: new RegExp(`Close room ${challengeCode}`, 'i') }).click();
    await expect(pageA.getByText(challengeCode!)).toHaveCount(0);

    // 3. Tutor schedules a "School Assembly & Values" slot -> Student sees it in /dash/student/assembly
    const tutorCtx = await browser.newContext();
    const tutorPage = await tutorCtx.newPage();
    await signupViaUi(tutorPage, {
      role: 'Tutor',
      fullName: 'Tutor Assembly Lead',
      email: assemblyTutorEmail,
      password: TEST_PASS,
    });
    await tutorPage.waitForURL('**/dash/tutor**');

    const tutorUser = await findAuthUserByEmail(assemblyTutorEmail);
    expect(tutorUser).toBeTruthy();
    await supabaseAdmin
      .from('tutor_profiles')
      .update({ approval_status: 'approved' })
      .eq('user_id', tutorUser!.id);

    await tutorPage.goto('/dash/tutor/schedule');
    await tutorPage.getByRole('button', { name: /School Assembly & Values/i }).click();

    const { data: grade5Row } = await supabaseAdmin
      .from('grade_levels')
      .select('id')
      .eq('code', 'grade_5')
      .single();
    expect(grade5Row?.id).toBeTruthy();
    await tutorPage.locator('select[name="gradeLevelId"]').selectOption(grade5Row!.id);

    const uniqueAssemblyTopic = `Integrity Check ${RUN_ID.slice(-4)}`;
    await tutorPage.locator('input[name="title"]').fill(uniqueAssemblyTopic);

    const start = new Date(Date.now() + 2 * 3600 * 1000);
    const end = new Date(Date.now() + 3 * 3600 * 1000);
    const toLocalDt = (d: Date) => {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    await tutorPage.locator('input[name="scheduledStartAt"]').fill(toLocalDt(start));
    await tutorPage.locator('input[name="scheduledEndAt"]').fill(toLocalDt(end));
    await tutorPage.getByRole('button', { name: /Publish to Dashboard/i }).click();
    await tutorPage.waitForURL('**/dash/tutor/schedule?created=1**');

    // Verify Student A (Grade 5) sees the Assembly slot + tutor attribution inside School Assembly Hall
    await pageA.goto('/dash/student/assembly');
    await expect(pageA.getByText(`School Assembly: ${uniqueAssemblyTopic}`)).toBeVisible({ timeout: 15_000 });
    await expect(pageA.getByText(/Hosted by Tutor Assembly Lead/i).first()).toBeVisible();

    await tutorCtx.close();
    await ctxB.close();
    await ctxA.close();
  });
});
