'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { notifyStudentsAndGuardians } from '@/lib/notifications/dispatch';
import { requireServerActionApprovedTutorOrAdmin } from '@/lib/auth/guards';

export async function createTutorLiveSlot(formData: FormData) {
  await requireServerActionApprovedTutorOrAdmin();
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    redirect('/login');
  }

  const sessionFormat = String(formData.get('sessionFormat') ?? 'group').trim();
  const subjectId = String(formData.get('subjectId') ?? '').trim();
  const gradeLevelId = String(formData.get('gradeLevelId') ?? '').trim();
  const rawStudentId = String(formData.get('studentId') ?? '').trim();
  const studentId = sessionFormat === 'assembly' || sessionFormat === 'group' ? '' : rawStudentId;
  const rawTitle = String(formData.get('title') ?? '').trim();
  const title =
    sessionFormat === 'assembly' && !/assembly|values|moral|soft skill/i.test(rawTitle)
      ? rawTitle
        ? `School Assembly: ${rawTitle}`
        : 'School Assembly & Values Session'
      : rawTitle;
  const scheduledStartAt = String(formData.get('scheduledStartAt') ?? '').trim();
  const scheduledEndAt = String(formData.get('scheduledEndAt') ?? '').trim();
  const joinUrl = String(formData.get('joinUrl') ?? '').trim();
  const hostUrl = String(formData.get('hostUrl') ?? '').trim();

  if (!subjectId || (!studentId && !gradeLevelId) || !scheduledStartAt || !scheduledEndAt) {
    redirect('/dash/tutor/schedule?error=missing-fields');
  }

  let classId: string | undefined;

  if (studentId) {
    // 1-on-1 private lesson logic
    const { data: privateClasses } = await supabase
      .from('classes')
      .select('id')
      .eq('primary_tutor_user_id', session.user.id)
      .eq('subject_id', subjectId)
      .is('grade_level_id', null);

    if (privateClasses && privateClasses.length > 0) {
      const privateClassIds = privateClasses.map((c) => c.id);
      const { data: enrollments } = await supabase
        .from('class_enrollments')
        .select('class_id')
        .in('class_id', privateClassIds)
        .eq('student_user_id', studentId)
        .maybeSingle();

      classId = enrollments?.class_id;
    }

    if (!classId) {
      // Fetch student details, including learner band ID and name
      const { data: studentProfile } = await supabase
        .from('student_profiles')
        .select('learner_band_id')
        .eq('user_id', studentId)
        .single();

      const [{ data: sub }, { data: studentUser }] = await Promise.all([
        supabase.from('subjects').select('name').eq('id', subjectId).single(),
        supabase.from('profiles').select('full_name, email').eq('id', studentId).single(),
      ]);

      const studentName = studentUser?.full_name || studentUser?.email || 'Student';

      // Create new private 1-on-1 class
      const { data: newClass, error: createClassError } = await supabase
        .from('classes')
        .insert({
          title: `${sub?.name || 'Session'} with ${studentName}`,
          subject_id: subjectId,
          grade_level_id: null, // Avoid auto-enrollment
          grade_band_id: studentProfile?.learner_band_id,
          primary_tutor_user_id: session.user.id,
          created_by_user_id: session.user.id,
          status: 'active',
        })
        .select('id')
        .single();

      if (createClassError) {
        console.error('Failed to auto-create 1-on-1 class:', createClassError);
        redirect(`/dash/tutor/schedule?error=${encodeURIComponent('Failed to create class for 1-on-1: ' + createClassError.message)}`);
      }
      classId = newClass.id;

      // Enroll student manually to the private class
      const { error: enrollError } = await supabase
        .from('class_enrollments')
        .insert({
          class_id: classId,
          student_user_id: studentId,
          status: 'active',
        });

      if (enrollError) {
        console.error('Failed to enroll student to 1-on-1 class:', enrollError);
        redirect(`/dash/tutor/schedule?error=${encodeURIComponent('Failed to enroll student to 1-on-1: ' + enrollError.message)}`);
      }
    }

    if (joinUrl) {
      await supabase
        .from('student_profiles')
        .update({ personal_meet_url: joinUrl, personal_meet_host_url: joinUrl })
        .eq('user_id', studentId);
    }
  } else {
    // Group lesson logic (default)
    const { data: existingClass, error: classError } = await supabase
      .from('classes')
      .select('id')
      .eq('primary_tutor_user_id', session.user.id)
      .eq('subject_id', subjectId)
      .eq('grade_level_id', gradeLevelId)
      .maybeSingle();

    classId = existingClass?.id;

    if (!classId) {
      const [{ data: sub }, { data: grd }] = await Promise.all([
        supabase.from('subjects').select('name').eq('id', subjectId).single(),
        supabase.from('grade_levels').select('display_name, band_id').eq('id', gradeLevelId).single(),
      ]);

      const { data: newClass, error: createClassError } = await supabase
        .from('classes')
        .insert({
          title: `${sub?.name || 'New Class'} - ${grd?.display_name || 'All'}`,
          subject_id: subjectId,
          grade_level_id: gradeLevelId,
          grade_band_id: grd?.band_id,
          primary_tutor_user_id: session.user.id,
          created_by_user_id: session.user.id,
          status: 'active',
        })
        .select('id')
        .single();

      if (createClassError) {
        console.error('Failed to auto-create class:', createClassError);
        redirect(`/dash/tutor/schedule?error=${encodeURIComponent('Failed to create class for this subject: ' + createClassError.message)}`);
      }
      classId = newClass.id;
    }

    // Ensure target students in the selected grade (or all active students for school assembly) are enrolled so they see the live Google Meet link
    const targetStudentsQuery =
      sessionFormat === 'assembly'
        ? supabaseAdmin.from('student_profiles').select('user_id')
        : supabaseAdmin.from('student_profiles').select('user_id').eq('grade_level_id', gradeLevelId);
    const { data: targetGradeStudents } = await targetStudentsQuery;
    const enrollmentRows = (targetGradeStudents ?? []).map((row) => ({
      class_id: classId!,
      student_user_id: row.user_id,
      status: 'active',
    }));
    if (enrollmentRows.length > 0) {
      await supabaseAdmin
        .from('class_enrollments')
        .upsert(enrollmentRows, { onConflict: 'class_id,student_user_id' });
    }
  }

  const startDateObj = new Date(scheduledStartAt);
  const endDateObj = new Date(scheduledEndAt);

  if (endDateObj <= startDateObj) {
    const errorMsg = `The end time (${scheduledEndAt}) must be after the start time (${scheduledStartAt}). Note: The scheduler uses a 24-hour clock (e.g., 13:00 is 1 PM). Please verify your selection.`;
    redirect(`/dash/tutor/schedule?error=${encodeURIComponent(errorMsg)}`);
  }

  const isRecurring = formData.get('isRecurring') === 'on';
  const recurrenceWeeks = parseInt(String(formData.get('recurrenceWeeks') || '1'), 10);

  let finalJoinUrl = joinUrl || null;
  let finalHostUrl = hostUrl || null;

  const createSlot = async (start: Date, end: Date) => {
    let currentJoinUrl = finalJoinUrl;
    let currentHostUrl = finalHostUrl;

    if (!currentJoinUrl) {
      try {
        const { createGoogleMeetSession } = await import('@/lib/google-calendar');
        const meetUrls = await createGoogleMeetSession({
          title: title || 'Live Session',
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        });
        currentJoinUrl = meetUrls.joinUrl;
        currentHostUrl = meetUrls.hostUrl;
      } catch (err: any) {
        console.error('Failed to auto-generate Google Meet link via API:', err);
      }
    }

    if (!currentJoinUrl) {
      const uniqueCode = `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`;
      currentJoinUrl = `https://meet.google.com/lookup/edvoura-${uniqueCode}`;
      currentHostUrl = currentJoinUrl;
    }

    const { error } = await supabase.rpc('create_tutor_live_slot', {
      p_class_id: classId,
      p_title: title || 'Live Session',
      p_scheduled_start_at: start.toISOString(),
      p_scheduled_end_at: end.toISOString(),
      p_join_url: currentJoinUrl,
      p_host_url: currentHostUrl,
      p_provider: 'google_meet',
    });

    if (error) {
      throw new Error(error.message);
    }
  };

  try {

    const slotsToCreate = isRecurring ? recurrenceWeeks : 1;
    for (let i = 0; i < slotsToCreate; i++) {
      const start = new Date(scheduledStartAt);
      const end = new Date(scheduledEndAt);
      start.setDate(start.getDate() + i * 7);
      end.setDate(end.getDate() + i * 7);
      await createSlot(start, end);
    }

    await notifyStudentsAndGuardians({
      studentUserIds: studentId ? [studentId] : undefined,
      classId,
      type: 'live_class_scheduled',
      title: `Live Class Scheduled: ${title || 'Google Meet Session'}`,
      body: `Your tutor shared a Google Meet classroom link for ${new Date(scheduledStartAt).toLocaleString()}.`,
      actionUrl: '/dash/student/live',
    });
  } catch (err: any) {
    console.error('Error creating live slot(s):', err);
    redirect(`/dash/tutor/schedule?error=${encodeURIComponent(err.message)}`);
  }

  revalidatePath('/dash/tutor/schedule');
  revalidatePath('/dash/tutor');
  revalidatePath('/dash/student');
  revalidatePath('/dash/student/live');
  revalidatePath('/dash/student/assembly');
  redirect('/dash/tutor/schedule?created=1');
}

export async function startLesson(lessonId: string) {
  await requireServerActionApprovedTutorOrAdmin();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  // Verify tutor ownership of the lesson
  const { data: lesson } = await supabase
    .from('lessons')
    .select('title, scheduled_start_at, scheduled_end_at, class_id, tutor_user_id')
    .eq('id', lessonId)
    .single();

  if (!lesson || (lesson.tutor_user_id && lesson.tutor_user_id !== user.id)) {
    throw new Error('Lesson not found or unauthorized');
  }

  const { data: liveSession } = await supabaseAdmin
    .schema('private')
    .from('lesson_live_sessions')
    .select('join_url, host_url')
    .eq('lesson_id', lessonId)
    .maybeSingle();

  let finalHostUrl = liveSession?.host_url;

  if (!liveSession?.join_url && lesson) {
    // Check if there is a personal meet link for students in this class
    const { data: enrollments } = await supabase
      .from('class_enrollments')
      .select('student_user_id')
      .eq('class_id', lesson.class_id);

    if (enrollments && enrollments.length > 0) {
      const studentIds = enrollments.map(e => e.student_user_id);
      const { data: studentProfiles } = await supabase
        .from('student_profiles')
        .select('personal_meet_url, personal_meet_host_url')
        .in('user_id', studentIds)
        .not('personal_meet_url', 'is', null);

      if (studentProfiles && studentProfiles.length === 1) {
        // Use the student's personal link for this lesson
        finalHostUrl = studentProfiles[0].personal_meet_host_url;

        // Also update the live session table so the student sees it
        await supabaseAdmin.schema('private').from('lesson_live_sessions').upsert({
          lesson_id: lessonId,
          provider: 'google_meet',
          join_url: studentProfiles[0].personal_meet_url,
          host_url: studentProfiles[0].personal_meet_host_url,
        });
      }
    }

    // If still no link, try to auto-generate
    if (!finalHostUrl) {
      try {
        const { createGoogleMeetSession } = await import('@/lib/google-calendar');
        const meetUrls = await createGoogleMeetSession({
          title: lesson.title || 'Live Session',
          startTime: lesson.scheduled_start_at,
          endTime: lesson.scheduled_end_at,
        });

        await supabaseAdmin.schema('private').from('lesson_live_sessions').upsert({
          lesson_id: lessonId,
          provider: 'google_meet',
          join_url: meetUrls.joinUrl,
          host_url: meetUrls.hostUrl,
        });
        finalHostUrl = meetUrls.hostUrl;
      } catch (err) {
        console.error('Failed to generate meet link on start:', err);
      }
    }
  }

  const { error } = await supabase.rpc('start_tutor_lesson', { p_lesson_id: lessonId });

  if (error) {
    throw error;
  }

  await notifyStudentsAndGuardians({
    classId: lesson.class_id,
    type: 'live_class_started',
    title: `Class is Live: ${lesson.title || 'Live Session'}`,
    body: 'Your tutor has opened the live Google Meet session. Join now.',
    actionUrl: '/dash/student/live',
  });

  revalidatePath('/dash/tutor/schedule');
  revalidatePath('/dash/tutor');
  revalidatePath('/dash/student/live');
  revalidatePath('/dash/student/classes');
  revalidatePath('/dash/student');

  return { hostUrl: finalHostUrl || liveSession?.host_url || liveSession?.join_url };
}

export async function deleteLesson(lessonId: string) {
  await requireServerActionApprovedTutorOrAdmin();
  const supabase = await createClient();

  // 1. Get the class_id before deleting the lesson
  const { data: lesson } = await supabase
    .from('lessons')
    .select('class_id')
    .eq('id', lessonId)
    .single();

  const classId = lesson?.class_id;

  // 2. Delete the lesson
  const { error, count } = await supabase
    .from('lessons')
    .delete({ count: 'exact' })
    .eq('id', lessonId);

  if (error) {
    console.error('Failed to delete lesson:', error);
    throw error;
  }

  console.log(`Deleted ${count} lesson record(s)`);

  // 3. If the class now has zero lessons, clean it up (removes enrollments too via cascade)
  if (classId) {
    const { count: remainingLessons } = await supabase
      .from('lessons')
      .select('id', { count: 'exact', head: true })
      .eq('class_id', classId);

    if (remainingLessons === 0) {
      console.log(`Class ${classId} has no remaining lessons — auto-deleting class and enrollments`);
      await supabase.from('classes').delete().eq('id', classId);
    }
  }

  revalidatePath('/dash/tutor/schedule');
  revalidatePath('/dash/tutor');
  revalidatePath('/dash/student/live');
  revalidatePath('/dash/student/classes');
  revalidatePath('/dash/student');
  revalidatePath('/dash/student/homework');
}
