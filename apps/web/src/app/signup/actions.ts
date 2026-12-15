'use server'

import { createClient as createAdminSupabaseClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { sendDirectEmail } from '@/lib/sendEmail'
import { normalizeClassFormat } from '@/lib/school/classFormat'
import { type FormState } from '../login/actions'
import { assignLearnerToPod } from '@/lib/pods/autoAssign'
import { getKeyStage } from '@/lib/school/keyStage'
import {
  generateCleanUniqueCode,
  generateFriendlyWardEmail,
  normalizeLoginEmailInput,
} from '@/lib/auth/childCredentials'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

async function sendParentSignupWelcomeEmailNonBlocking(params: {
  role: string
  email: string
  fullName: string
  uniqueCode: string
}) {
  if (params.role !== 'parent') return
  try {
    const safeName = escapeHtml((params.fullName || 'Parent').trim())
    const safeCode = escapeHtml(params.uniqueCode)
    await Promise.race([
      sendDirectEmail({
        to: params.email,
        subject: 'Welcome to Edvoura Learning Hub — Your Parent Security Pass Code',
        html: [
          `<p>Hello <strong>${safeName}</strong>,</p>`,
          `<p>Welcome to Edvoura Learning Hub! Your parent portal account has been created.</p>`,
          `<p><strong>Your Security Pass Code:</strong> <code style="font-size:16px;padding:4px 8px;background:#f1f5f9;border-radius:6px;">${safeCode}</code></p>`,
          `<p>Keep this pass code safe — you will need it each time you sign in to your Parent Dashboard.</p>`,
        ].join('\n'),
        timeoutMs: 4000,
      }),
      new Promise((resolve) => setTimeout(resolve, 4500)),
    ])
  } catch (err) {
    console.warn('[PARENT SIGNUP EMAIL NON-BLOCKING ERROR]', err)
  }
}

function getAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!serviceKey || !url) return null
  return createAdminSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

async function provisionParentWardsAtSignup(params: {
  adminClient: NonNullable<ReturnType<typeof getAdminClient>>
  parentUserId: string
  parentFullName: string
  parentChildren: Array<{ fullName: string; grade: number | null; email: string | null }>
  parentExistingChildEmails: string[]
  fallbackChildName: string | null
  fallbackChildGrade: number | null
}) {
  const { adminClient, parentUserId } = params
  const now = new Date().toISOString()

  try {
    await adminClient
      .from('parent_profiles')
      .upsert({ user_id: parentUserId, updated_at: now }, { onConflict: 'user_id' })

    const drafts =
      params.parentChildren.length > 0
        ? params.parentChildren
        : params.fallbackChildName
          ? [{ fullName: params.fallbackChildName, grade: params.fallbackChildGrade, email: null }]
          : []

    for (const child of drafts) {
      if (!child.fullName) continue
      const childGradeNum =
        child.grade && child.grade >= 1 && child.grade <= 12
          ? child.grade
          : 3
      const gradeCode = `grade_${childGradeNum}`

      const { data: gradeLevel } = await adminClient
        .from('grade_levels')
        .select('id, band_id')
        .eq('code', gradeCode)
        .maybeSingle()

      if (!gradeLevel) continue

      const normalizedProvidedEmail = child.email ? normalizeLoginEmailInput(child.email) : null
      const childEmail =
        normalizedProvidedEmail ||
        (await generateFriendlyWardEmail(adminClient, child.fullName, params.parentFullName))
      const childUniqueCode = generateCleanUniqueCode(child.fullName, 'student', childGradeNum)
      const childTempPassword = `Edv@${Math.random().toString(36).slice(2, 10)}9!`

      const { data: newChildUser, error: childErr } =
        await adminClient.auth.admin.createUser({
          email: childEmail,
          password: childTempPassword,
          email_confirm: true,
          user_metadata: {
            full_name: child.fullName,
            role: 'student',
            unique_code: childUniqueCode,
            grade_level_code: gradeCode,
            selected_grade: child.grade ?? 3,
          },
        })

      if (childErr || !newChildUser?.user) continue

      const studentUserId = newChildUser.user.id

      await adminClient.from('profiles').upsert(
        {
          id: studentUserId,
          email: childEmail,
          full_name: child.fullName,
          updated_at: now,
        },
        { onConflict: 'id' },
      )
      await adminClient
        .from('profiles')
        .update({ parent_unique_code: childUniqueCode })
        .eq('id', studentUserId)

      await adminClient.from('student_profiles').upsert(
        {
          user_id: studentUserId,
          grade_level_id: gradeLevel.id,
          learner_band_id: gradeLevel.band_id,
          created_at: now,
          updated_at: now,
        },
        { onConflict: 'user_id' },
      )

      await adminClient.from('user_roles').upsert(
        {
          user_id: studentUserId,
          role: 'student',
          granted_by_user_id: parentUserId,
          granted_at: now,
        },
        { onConflict: 'user_id,role' },
      )

      await adminClient.from('parent_student_links').upsert(
        {
          parent_user_id: parentUserId,
          student_user_id: studentUserId,
          relationship: 'guardian',
          is_primary_guardian: true,
          can_view_billing: true,
          can_view_progress: true,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
        { onConflict: 'parent_user_id,student_user_id' },
      )
    }

    for (const existingEmail of params.parentExistingChildEmails) {
      if (!existingEmail) continue
      const { data: existingProfile } = await adminClient
        .from('profiles')
        .select('id')
        .eq('email', existingEmail)
        .maybeSingle()

      if (!existingProfile || existingProfile.id === parentUserId) continue

      const { data: studentProfile } = await adminClient
        .from('student_profiles')
        .select('user_id')
        .eq('user_id', existingProfile.id)
        .maybeSingle()

      if (!studentProfile) continue

      await adminClient.from('parent_student_links').upsert(
        {
          parent_user_id: parentUserId,
          student_user_id: existingProfile.id,
          relationship: 'guardian',
          is_primary_guardian: true,
          can_view_billing: true,
          can_view_progress: true,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
        { onConflict: 'parent_user_id,student_user_id' },
      )
    }
  } catch (wardErr) {
    console.warn('[PARENT SIGNUP WARD PROVISIONING WARNING]', wardErr)
  }
}

function generateGuaranteedUniqueCode(fullName: string, role = 'student', gradeNum?: number | null): string {
  return generateCleanUniqueCode(fullName, role, gradeNum)
}

function formatAuthError(err: { message?: string | null } | null | undefined, fallback: string): string {
  const msg = (err?.message ?? '').trim();
  if (!msg || msg === '{}' || msg === '[object Object]') {
    return fallback;
  }
  return msg;
}

async function signInWithRetry(
  supabase: Awaited<ReturnType<typeof createClient>>,
  email: string,
  password: string,
) {
  const first = await supabase.auth.signInWithPassword({ email, password })
  if (!first.error) return first
  await new Promise((r) => setTimeout(r, 350))
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signup(prevState: FormState, formData: FormData): Promise<FormState> {
  try {
    const supabase = await createClient()

    const email = ((formData.get('email') as string | null) ?? '').trim().toLowerCase()
    const password = (formData.get('password') as string | null) ?? ''
    const fullName = ((formData.get('fullName') as string | null) ?? '').trim()
    const role = ((formData.get('role') as string | null) ?? '').trim().toLowerCase()
    const learnerBand = formData.get('learnerBand') as string
    const selectedGrade = formData.get('selectedGrade') as string
    const classFormat = normalizeClassFormat(formData.get('classFormat'))
    const childrenCount = formData.get('childrenCount') as string
    const childName = formData.get('childName') as string
    const childGrade = formData.get('childGrade') as string
    const parentChildrenJson = formData.get('parentChildrenJson') as string
    const parentExistingChildEmailsJson = formData.get('parentExistingChildEmailsJson') as string
    const tutorType = formData.get('tutorType') as string | null
    const tutorGrade = formData.get('tutorGrade') as string | null
    const tutorSubjects = formData.get('tutorSubjects') as string | null
    const avatarPathRaw = ((formData.get('avatarPath') as string | null) ?? '').trim()
    const avatarConfigRaw = ((formData.get('avatarConfigJson') as string | null) ?? '').trim()
    const learnerTrackRaw = ((formData.get('learnerTrack') as string | null) ?? '').trim()
    const examTrackRaw = ((formData.get('examTrack') as string | null) ?? '').trim()
    const audioGuidance = formData.get('audioGuidance') === 'true'
    const redirectTo = formData.get('redirectTo') as string | null

    if (!fullName) {
      return { error: 'Full name is required' }
    }

    if (!email || !password) {
      return { error: 'Email and password are required' }
    }

    if (password.length < 6) {
      return { error: 'Password must be at least 6 characters long' }
    }

    if (!role) {
      return { error: 'Please select a role' }
    }

    if (role !== 'student' && role !== 'parent' && role !== 'tutor') {
      return { error: 'Invalid signup role selected' }
    }

    const parsedGrade = Number.parseInt(selectedGrade, 10)
    const gradeLevelCode =
      Number.isFinite(parsedGrade) && parsedGrade >= 1 && parsedGrade <= 12
        ? `grade_${parsedGrade}`
        : null

    const inferredLearnerBand =
      parsedGrade >= 1 && parsedGrade <= 3
        ? '1-3'
        : parsedGrade >= 4 && parsedGrade <= 6
          ? '4-6'
          : parsedGrade >= 7 && parsedGrade <= 12
            ? '7-12'
            : learnerBand || null

    const parsedChildGrade = Number.parseInt(childGrade, 10)
    const childGradeLevelCode =
      Number.isFinite(parsedChildGrade) && parsedChildGrade >= 1 && parsedChildGrade <= 12
        ? `grade_${parsedChildGrade}`
        : null
    const childGradeBand =
      parsedChildGrade >= 1 && parsedChildGrade <= 3
        ? '1-3'
        : parsedChildGrade >= 4 && parsedChildGrade <= 6
          ? '4-6'
          : parsedChildGrade >= 7 && parsedChildGrade <= 12
            ? '7-12'
            : null

    let parentChildren: Array<{ fullName: string; grade: number | null; email: string | null }> = []
    if (parentChildrenJson) {
      try {
        const parsed = JSON.parse(parentChildrenJson)
        if (Array.isArray(parsed)) {
          parentChildren = parsed
            .slice(0, 4)
            .map((entry) => {
              const fullName = typeof entry?.fullName === 'string' ? entry.fullName.trim() : ''
              const numericGrade = Number.parseInt(typeof entry?.grade === 'string' ? entry.grade : '', 10)
              const emailValue = typeof entry?.email === 'string' ? entry.email.trim().toLowerCase() : ''
              return {
                fullName,
                grade: Number.isFinite(numericGrade) && numericGrade >= 1 && numericGrade <= 12 ? numericGrade : null,
                email: emailValue || null,
              }
            })
            .filter((entry) => entry.fullName.length > 0 || entry.email)
        }
      } catch {
        parentChildren = []
      }
    }

    let parentExistingChildEmails: string[] = []
    if (parentExistingChildEmailsJson) {
      try {
        const parsed = JSON.parse(parentExistingChildEmailsJson)
        if (Array.isArray(parsed)) {
          parentExistingChildEmails = parsed
            .map((value) => (typeof value === 'string' ? value.trim().toLowerCase() : ''))
            .filter((value) => value.length > 0)
            .slice(0, 4)
        }
      } catch {
        parentExistingChildEmails = []
      }
    }

    let parsedAvatarConfig: Record<string, unknown> | null = null
    if (avatarConfigRaw) {
      try {
        parsedAvatarConfig = JSON.parse(avatarConfigRaw)
      } catch {
        parsedAvatarConfig = null
      }
    }
    const safeAvatarPath = avatarPathRaw.startsWith('/images/avatars/') ? avatarPathRaw : null

    const validLearnerTracks = new Set(['k12_ward', 'exam_pod', 'adult_literacy', 'adult_continuing'])
    const normalizedLearnerTrack = validLearnerTracks.has(learnerTrackRaw) ? learnerTrackRaw : 'k12_ward'
    const examTrack = normalizedLearnerTrack === 'exam_pod' && examTrackRaw ? examTrackRaw : null

    const uniqueCode = generateGuaranteedUniqueCode(
      fullName,
      role,
      Number.isFinite(parsedGrade) ? parsedGrade : null,
    )
    const userMetadata = {
      full_name: fullName,
      role: role,
      unique_code: uniqueCode,
      avatar_path: safeAvatarPath,
      learner_band: inferredLearnerBand,
      learner_track: normalizedLearnerTrack,
      exam_track: examTrack,
      audio_guidance_enabled: audioGuidance,
      selected_grade: Number.isFinite(parsedGrade) ? parsedGrade : null,
      grade_level_code: gradeLevelCode,
      class_format: classFormat,
      parent_children_count: role === 'parent' ? childrenCount || null : null,
      parent_child_name: role === 'parent' ? childName || null : null,
      parent_child_grade: role === 'parent' && Number.isFinite(parsedChildGrade) ? parsedChildGrade : null,
      parent_child_grade_level_code: role === 'parent' ? childGradeLevelCode : null,
      parent_child_grade_band: role === 'parent' ? childGradeBand : null,
      parent_children: role === 'parent' ? parentChildren : null,
      parent_existing_child_emails: role === 'parent' ? parentExistingChildEmails : null,
      tutor_type: role === 'tutor' ? tutorType || 'class_teacher' : null,
      tutor_grade: role === 'tutor' ? tutorGrade || 'grade_1' : null,
      tutor_subjects: role === 'tutor' ? tutorSubjects || 'Mathematics' : null,
    }

    const defaultStudentRedirect =
      normalizedLearnerTrack === 'adult_literacy'
        ? '/dash/student/literacy'
        : normalizedLearnerTrack === 'exam_pod'
          ? '/dash/student/exam-prep'
          : '/dash/student'

    const targetRedirect = redirectTo && redirectTo.startsWith('/') 
      ? redirectTo 
      : (role === 'parent' ? '/dash/parent' : role === 'tutor' ? '/dash/tutor' : defaultStudentRedirect)

    const adminClient = getAdminClient()
    if (adminClient) {
      const { data: adminUserData, error: adminCreateErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: userMetadata,
      })

      if (adminCreateErr) {
        const msg = (adminCreateErr.message || '').toLowerCase()
        if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
          return { error: 'An account with this email already exists. Please sign in or reset your password.' }
        }
        return {
          error: formatAuthError(
            adminCreateErr,
            'Could not create your account right now. Please verify your email address and try again.',
          ),
        }
      }

      if (adminUserData?.user) {
        await adminClient.from('profiles').upsert(
          {
            id: adminUserData.user.id,
            email,
            full_name: fullName,
            ...(safeAvatarPath ? { avatar_path: safeAvatarPath } : {}),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' },
        )
        await adminClient
          .from('profiles')
          .update({ parent_unique_code: uniqueCode })
          .eq('id', adminUserData.user.id)

        if (role === 'parent') {
          await provisionParentWardsAtSignup({
            adminClient,
            parentUserId: adminUserData.user.id,
            parentFullName: fullName,
            parentChildren,
            parentExistingChildEmails,
            fallbackChildName: childName ? childName.trim() : null,
            fallbackChildGrade: Number.isFinite(parsedChildGrade) ? parsedChildGrade : null,
          })
        } else if (role === 'student') {
          try {
            let gradeId: string | null = null
            if (gradeLevelCode) {
              const { data: gRow } = await adminClient
                .from('grade_levels')
                .select('id')
                .ilike('code', gradeLevelCode.replace('grade_', 'G'))
                .limit(1)
                .maybeSingle()
              gradeId = gRow?.id ?? null
            }

            await adminClient
              .from('student_profiles')
              .update({
                learner_track: normalizedLearnerTrack,
                audio_guidance_enabled: audioGuidance,
                ...(parsedAvatarConfig ? { avatar_config: parsedAvatarConfig } : {}),
                skill_points: 0,
                daily_streak: 0,
                last_active_on: new Date().toISOString().slice(0, 10),
              })
              .eq('user_id', adminUserData.user.id)

            if (
              normalizedLearnerTrack === 'exam_pod' ||
              normalizedLearnerTrack === 'adult_continuing' ||
              classFormat !== '1_on_1'
            ) {
              const podTrackType =
                normalizedLearnerTrack === 'exam_pod'
                  ? 'exam_pod'
                  : normalizedLearnerTrack === 'adult_continuing'
                    ? 'adult_continuing'
                    : 'k12_group'
              const keyStage = gradeLevelCode ? getKeyStage(gradeLevelCode).keyStage : null
              await assignLearnerToPod({
                userId: adminUserData.user.id,
                fullName,
                trackType: podTrackType,
                keyStage,
                examTrack,
                gradeLevelId: gradeId,
              })
            }
          } catch (trackErr) {
            console.warn('[Signup] Learner track pod setup skipped safely:', trackErr)
          }
        }
        const signInRes = await signInWithRetry(supabase, email, password)
        if (signInRes.error) {
          return {
            error: formatAuthError(
              signInRes.error,
              'Your account was created, but automatic sign-in timed out. Please sign in with your security pass code.',
            ),
          }
        }
        await sendParentSignupWelcomeEmailNonBlocking({ role, email, fullName, uniqueCode })
        return {
          pendingVerification: true,
          fullName,
          email,
          role,
          uniqueCode,
          redirectTo: targetRedirect,
        }
      }
    }

    const { data: signUpData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: userMetadata,
      },
    })

    if (error) {
      if (error.message.toLowerCase().includes('error sending confirmation email') || error.message.toLowerCase().includes('confirmation email')) {
        const signInRes = await supabase.auth.signInWithPassword({ email, password })
        if (!signInRes.error) {
          if (role === 'parent' && adminClient && signInRes.data?.user) {
            await provisionParentWardsAtSignup({
              adminClient,
              parentUserId: signInRes.data.user.id,
              parentFullName: fullName,
              parentChildren,
              parentExistingChildEmails,
              fallbackChildName: childName ? childName.trim() : null,
              fallbackChildGrade: Number.isFinite(parsedChildGrade) ? parsedChildGrade : null,
            })
          }
          await sendParentSignupWelcomeEmailNonBlocking({ role, email, fullName, uniqueCode })
          return {
            pendingVerification: true,
            fullName,
            email,
            role,
            uniqueCode,
            redirectTo: targetRedirect,
          }
        }
      }
      return { error: formatAuthError(error, 'Authentication service is temporarily busy. Please try again.') }
    }

    if (role === 'parent' && adminClient && signUpData?.user) {
      await provisionParentWardsAtSignup({
        adminClient,
        parentUserId: signUpData.user.id,
        parentFullName: fullName,
        parentChildren,
        parentExistingChildEmails,
        fallbackChildName: childName ? childName.trim() : null,
        fallbackChildGrade: Number.isFinite(parsedChildGrade) ? parsedChildGrade : null,
      })
    }

    if (signUpData?.user && !signUpData.session) {
      await sendParentSignupWelcomeEmailNonBlocking({ role, email, fullName, uniqueCode })
      return {
        pendingVerification: true,
        fullName,
        email,
        role,
        uniqueCode,
        redirectTo: '/login',
      }
    }

    const signInRes = await signInWithRetry(supabase, email, password)
    if (signInRes.error) {
      return {
        error: formatAuthError(
          signInRes.error,
          'Account created, please confirm your email or sign in again.',
        ),
      }
    }
    await sendParentSignupWelcomeEmailNonBlocking({ role, email, fullName, uniqueCode })

    return {
      pendingVerification: true,
      fullName,
      email,
      role,
      uniqueCode,
      redirectTo: targetRedirect,
    }
  } catch (err: any) {
    if (err instanceof Error && err.message === 'NEXT_REDIRECT') {
      throw err;
    }
    console.error('Signup action error:', err)
    return {
      error: formatAuthError(
        err,
        'Authentication service is currently unavailable. Please verify your Supabase environment variables on Vercel.',
      ),
    }
  }
}
