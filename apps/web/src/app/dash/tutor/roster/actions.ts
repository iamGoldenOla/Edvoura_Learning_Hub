'use server';

import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';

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

  revalidatePath('/dash/tutor/roster');
  revalidatePath('/dash/student/live');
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

    // If parent email provided, link parent
    if (parentEmail && parentEmail.includes('@')) {
      const { data: parentProfiles } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', parentEmail.trim().toLowerCase())
        .limit(1);

      let parentId = parentProfiles?.[0]?.id;

      if (!parentId) {
        const { data: newParent } = await supabaseAdmin.auth.admin.createUser({
          email: parentEmail.trim().toLowerCase(),
          password: generateOneTimePassword(),
          email_confirm: true,
          user_metadata: {
            role: 'parent',
            onboarding_password_reset_required: true,
          },
        });
        if (newParent?.user) {
          parentId = newParent.user.id;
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

    revalidatePath('/dash/tutor/roster');
    revalidatePath('/dash/tutor/lesson-notes');
    revalidatePath('/dash/student/live');
    revalidatePath('/dash/tutor/schedule');

    return {
      success: true,
      studentUserId,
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
