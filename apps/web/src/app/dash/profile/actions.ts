'use server';

import { createClient } from '@/utils/supabase/server';

export async function saveGeneralProfileAction(form: {
  fullName: string;
  dateOfBirth?: string;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const now = new Date().toISOString();

  await supabase.from('profiles').update({
    full_name: form.fullName.trim(),
    date_of_birth: form.dateOfBirth?.trim() || null,
    updated_at: now,
  }).eq('id', user.id);
}

export async function saveTutorProfileAction(form: {
  fullName: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  headline?: string;
  bio?: string;
  expertiseSummary?: string;
  availabilityNotes?: string;
  timezone?: string;
  tutorType?: string;
  tutorGrade?: string;
  tutorSubjects?: string;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const now = new Date().toISOString();

  // Update profiles table including phone_number
  await supabase.from('profiles').update({
    full_name: form.fullName.trim(),
    date_of_birth: form.dateOfBirth?.trim() || null,
    phone_number: form.phoneNumber?.trim() || null,
    timezone: form.timezone?.trim() || 'Africa/Lagos',
    updated_at: now,
  }).eq('id', user.id);

  // Update auth metadata
  await supabase.auth.updateUser({
    data: {
      full_name: form.fullName.trim(),
      tutor_type: form.tutorType || 'class_teacher',
      tutor_grade: form.tutorGrade || 'grade_1',
      tutor_subjects: form.tutorSubjects || 'Mathematics',
    },
  });

  // Upsert tutor_profiles
  const { error } = await supabase.from('tutor_profiles').upsert({
    user_id: user.id,
    headline: form.headline?.trim() || null,
    bio: form.bio?.trim() || null,
    expertise_summary: form.expertiseSummary?.trim() || null,
    availability_notes: form.availabilityNotes?.trim() || null,
    updated_at: now,
  }, { onConflict: 'user_id' });

  if (error) throw new Error(error.message);
}

export async function saveStudentProfileAction(form: {
  fullName: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  gradeLevelCode?: string;
  schoolName?: string;
  academicGoalNotes?: string;
  timezone?: string;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const [{ data: existingProfile }, { data: roleRows }] = await Promise.all([
    supabase
      .from('student_profiles')
      .select('grade_level_id, learner_band_id')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id),
  ]);

  const roles = (roleRows ?? []).map((r) => r.role);
  const canAdjustGrade = roles.includes('admin') || roles.includes('super_admin');

  let nextGradeLevelId = existingProfile?.grade_level_id ?? null;
  let nextBandId = existingProfile?.learner_band_id ?? null;

  if (!existingProfile || canAdjustGrade) {
    const requestedCode = form.gradeLevelCode || 'grade_1';
    const { data: gradeLevel } = await supabase
      .from('grade_levels')
      .select('id, band_id')
      .eq('code', requestedCode)
      .single();

    if (!gradeLevel) throw new Error('Invalid grade level');
    nextGradeLevelId = gradeLevel.id;
    nextBandId = gradeLevel.band_id;
  }

  const now = new Date().toISOString();

  // Update profiles table including phone_number
  await supabase.from('profiles').update({
    full_name: form.fullName.trim(),
    date_of_birth: form.dateOfBirth?.trim() || null,
    phone_number: form.phoneNumber?.trim() || null,
    timezone: form.timezone?.trim() || 'Africa/Lagos',
    updated_at: now,
  }).eq('id', user.id);

  const { error } = await supabase.from('student_profiles').upsert({
    user_id: user.id,
    grade_level_id: nextGradeLevelId,
    learner_band_id: nextBandId,
    school_name: form.schoolName?.trim() || null,
    academic_goal_notes: form.academicGoalNotes?.trim() || null,
    updated_at: now,
  }, { onConflict: 'user_id' });

  if (error) throw new Error(error.message);
}
