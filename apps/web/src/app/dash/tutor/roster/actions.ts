'use server';

import crypto from 'crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { sendDirectEmail } from '@/lib/sendEmail';
import { notifyStudentsAndGuardians } from '@/lib/notifications/dispatch';

async function requireTutorOrAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Unauthorized: authentication required');
  }

  const { data: roleRows, error: roleError } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .is('revoked_at', null);

  if (roleError) {
    throw new Error('Failed to verify caller role');
  }

  const allowed = (roleRows ?? []).some((row) =>
    row.role === 'tutor' || row.role === 'admin' || row.role === 'super_admin'
  );

  if (!allowed) {
    throw new Error('Forbidden: tutor or admin role required');
  }

  return { supabase, user };
}

function generateOneTimePassword(): string {
  return crypto.randomBytes(24).toString('base64url');
}

async function resolveRequestOrigin(): Promise<string> {
  try {
    const hdrs = await headers();
    const origin = hdrs.get('origin');
    if (origin && /^https?:\/\//i.test(origin)) {
      return origin.replace(/\/+$/, '');
    }
    const host = hdrs.get('x-forwarded-host') || hdrs.get('host');
    if (host) {
      const proto =
        hdrs.get('x-forwarded-proto') ||
        (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
      return `${proto}://${host}`.replace(/\/+$/, '');
    }
  } catch {
    // Fall back to configured site URL outside active request headers
  }
  const fallback =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3000';
  return fallback.replace(/\/+$/, '');
}

async function generateOneTimeSetupLink(email: string, origin: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: 'recovery',
    email,
  });

  if (error || !data?.properties) {
    console.error('[PUPIL SETUP LINK ERROR]', error?.message || 'Missing link properties');
    return null;
  }

  if (data.properties.hashed_token) {
    return `${origin}/auth/callback?token_hash=${encodeURIComponent(
      data.properties.hashed_token,
    )}&type=recovery&next=${encodeURIComponent('/reset-password')}`;
  }

  return data.properties.action_link || null;
}

function isRealEmailAddress(raw?: string | null): raw is string {
  if (!raw) return false;
  const email = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return false;
  const domain = email.split('@')[1] || '';
  if (
    domain.endsWith('.local') ||
    domain.endsWith('.internal') ||
    domain.endsWith('.invalid') ||
    domain === 'localhost' ||
    email.startsWith('no-reply@') ||
    email.startsWith('noreply@')
  ) {
    return false;
  }
  return true;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function updateStudentPersonalLink(studentId: string, joinUrl: string, hostUrl: string) {
  const { supabase } = await requireTutorOrAdmin();

  const { error } = await supabase
    .from('student_profiles')
    .update({
      personal_meet_url: joinUrl,
      personal_meet_host_url: hostUrl,
    })
    .eq('user_id', studentId);

  if (error) {
    throw error;
  }

  await notifyStudentsAndGuardians({
    studentUserIds: [studentId],
    type: 'personal_meet_updated',
    title: 'Personal Classroom Google Meet Link Updated',
    body: joinUrl
      ? 'Your tutor updated your dedicated 1-on-1 Google Meet link.'
      : 'Your tutor updated your personal classroom link.',
    actionUrl: '/dash/student/live',
  });

  revalidatePath('/dash/tutor/roster');
  revalidatePath('/dash/student/live');
  revalidatePath('/dash/student/classes');
  revalidatePath('/dash/student');
}

export async function quickOnboardPupil(data: {
  fullName: string;
  gradeLevel: number; // 1 to 6
  meetUrl: string;
  parentEmail?: string;
  scheduleNotes?: string;
}) {
  try {
    await requireTutorOrAdmin();
    const { fullName, gradeLevel, meetUrl, parentEmail, scheduleNotes } = data;

    // Fetch matching grade level
    const { data: gradeLevels } = await supabaseAdmin
      .from('grade_levels')
      .select('id, band_id, numeric_level');

    const targetGrade = gradeLevels?.find((g) => g.numeric_level === gradeLevel) || gradeLevels?.[0];

    if (!targetGrade) {
      throw new Error('Grade level not found');
    }

    // Check if user already exists
    const sanitizedEmail = `${fullName.toLowerCase().replace(/[^a-z0-9]/g, '')}.student@edvoura.com`;

    let studentUserId: string | null = null;
    let studentCreated = false;
    let studentEmailForSetup: string | null = null;

    const { data: existingProfiles } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email')
      .ilike('full_name', `%${fullName.trim()}%`)
      .limit(1);

    if (existingProfiles && existingProfiles.length > 0) {
      studentUserId = existingProfiles[0].id;
    } else {
      // Create user in auth with cryptographically random one-time password
      const { data: newUser, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email: sanitizedEmail,
        password: generateOneTimePassword(),
        email_confirm: true,
        user_metadata: {
          full_name: fullName.trim(),
          role: 'student',
          onboarding_password_reset_required: true,
        },
      });

      if (createErr || !newUser?.user) {
        throw new Error(createErr?.message || 'Failed to create student user');
      }

      studentUserId = newUser.user.id;
      studentCreated = true;
      studentEmailForSetup = sanitizedEmail;
      await supabaseAdmin.from('user_roles').upsert({ user_id: studentUserId, role: 'student' });
    }

    // Upsert student profile
    await supabaseAdmin
      .from('student_profiles')
      .upsert({
        user_id: studentUserId,
        grade_level_id: targetGrade.id,
        learner_band_id: targetGrade.band_id,
        personal_meet_url: meetUrl.trim(),
        personal_meet_host_url: meetUrl.trim(),
        academic_goal_notes: scheduleNotes || `Grade ${gradeLevel} 1-on-1 sessions`,
        school_name: `Primary / Grade ${gradeLevel}`,
        updated_at: new Date().toISOString(),
      });

    // If real parent email provided, link parent and prepare Option A delivery
    const cleanParentEmail = isRealEmailAddress(parentEmail)
      ? parentEmail.trim().toLowerCase()
      : null;
    let parentCreated = false;

    if (cleanParentEmail) {
      const { data: parentProfiles } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', cleanParentEmail)
        .limit(1);

      let parentId = parentProfiles?.[0]?.id;

      if (!parentId) {
        const { data: newParent } = await supabaseAdmin.auth.admin.createUser({
          email: cleanParentEmail,
          password: generateOneTimePassword(),
          email_confirm: true,
          user_metadata: {
            role: 'parent',
            onboarding_password_reset_required: true,
          },
        });
        if (newParent?.user) {
          parentId = newParent.user.id;
          parentCreated = true;
          await supabaseAdmin.from('user_roles').upsert({ user_id: parentId, role: 'parent' });
          await supabaseAdmin.from('parent_profiles').upsert({ user_id: parentId });
        }
      }

      if (parentId) {
        await supabaseAdmin
          .from('parent_student_links')
          .upsert(
            {
              parent_user_id: parentId,
              student_user_id: studentUserId,
              relationship: 'guardian',
              is_primary_guardian: true,
              can_view_billing: true,
              can_view_progress: true,
            },
            { onConflict: 'parent_user_id,student_user_id' }
          );
      }
    }

    if (!studentUserId) {
      throw new Error('Student user ID could not be resolved');
    }

    const requestOrigin = await resolveRequestOrigin();
    const studentSetupLink =
      studentCreated && studentEmailForSetup
        ? await generateOneTimeSetupLink(studentEmailForSetup, requestOrigin)
        : null;

    let parentEmailStatus: {
      attempted: boolean;
      to: string | null;
      sent: boolean;
      reason: string | null;
    } = {
      attempted: false,
      to: cleanParentEmail,
      sent: false,
      reason: cleanParentEmail ? 'NO_NEW_SETUP_LINKS' : 'NO_REAL_PARENT_EMAIL',
    };

    if (cleanParentEmail && (studentSetupLink || parentCreated)) {
      const parentSetupLink = parentCreated
        ? await generateOneTimeSetupLink(cleanParentEmail, requestOrigin)
        : null;

      if (studentSetupLink || parentSetupLink) {
        const safeName = escapeHtml(fullName.trim());
        const safeMeetUrl = escapeHtml(meetUrl.trim());
        const sections: string[] = [
          `<p>Hello,</p>`,
          `<p>A learning profile for <strong>${safeName}</strong> (Grade ${Number(gradeLevel)}) has been created on Edvoura Learning Hub.</p>`,
          `<p><strong>Live Classroom Link:</strong> <a href="${safeMeetUrl}">${safeMeetUrl}</a></p>`,
        ];

        if (studentSetupLink) {
          const safeStudentLink = escapeHtml(studentSetupLink);
          const safeStudentEmail = escapeHtml(studentEmailForSetup || '');
          sections.push(
            `<p><strong>Pupil Login Email:</strong> ${safeStudentEmail}<br/>` +
              `<a href="${safeStudentLink}">Click here to set ${safeName}&apos;s one-time password</a></p>`,
          );
        }

        if (parentSetupLink) {
          const safeParentLink = escapeHtml(parentSetupLink);
          sections.push(
            `<p><strong>Parent Portal Setup:</strong> ` +
              `<a href="${safeParentLink}">Click here to set your one-time parent password</a></p>`,
          );
        }

        sections.push(
          `<p style="color:#64748b;font-size:12px;">These password setup links are single-use. If you were not expecting this message, please contact Edvoura Support.</p>`,
        );

        const emailRes = await sendDirectEmail({
          to: cleanParentEmail,
          subject: `Set up ${fullName.trim()}'s Edvoura account`,
          html: sections.join('\n'),
        });

        parentEmailStatus = {
          attempted: true,
          to: cleanParentEmail,
          sent: Boolean(emailRes.success),
          reason: emailRes.success
            ? null
            : ('reason' in emailRes && emailRes.reason) ||
              ('errorMsg' in emailRes && emailRes.errorMsg) ||
              ('error' in emailRes && emailRes.error) ||
              'SEND_FAILED',
        };
      }
    }

    revalidatePath('/dash/tutor/roster');
    revalidatePath('/dash/tutor/lesson-notes');
    revalidatePath('/dash/student/live');
    revalidatePath('/dash/tutor/schedule');

    return {
      success: true,
      studentUserId,
      studentEmail: studentEmailForSetup,
      isNewStudentAccount: studentCreated,
      studentSetupLink,
      parentEmailStatus,
      student: {
        userId: studentUserId,
        name: fullName.trim(),
        gradeName: `Grade ${gradeLevel}`,
        gradeLevelId: targetGrade.id,
        personalMeetUrl: meetUrl.trim(),
      },
    };
  } catch (err: unknown) {
    const error = err as Error;
    return { success: false, error: error.message };
  }
}
