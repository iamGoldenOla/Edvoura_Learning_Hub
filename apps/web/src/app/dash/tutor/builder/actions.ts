'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { notifyParentsOfClassroomPublication } from '@/lib/dashboard/distribution';
import { notifyStudentsAndGuardians } from '@/lib/notifications/dispatch';
import { requireServerActionApprovedTutorOrAdmin } from '@/lib/auth/guards';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function createQuizOrResource(formData: FormData) {
  const viewer = await requireServerActionApprovedTutorOrAdmin();
  const type = formData.get('type') as string;
  const title = formData.get('title') as string;
  const subjectName = formData.get('subjectName') as string;
  const gradeCode = formData.get('gradeCode') as string;
  const requestedTutorId = (formData.get('tutorId') as string) || '';
  const isAdmin = viewer.currentUser.roles.some((r) => r === 'admin' || r === 'super_admin');
  const tutorId = isAdmin && requestedTutorId ? requestedTutorId : viewer.currentUser.userId;
  const targetStudentId = (formData.get('targetStudentId') as string)?.trim() || null;

  if (!title || !subjectName || !gradeCode || !tutorId) {
    throw new Error('Missing required fields');
  }

  // Find or create subject
  let { data: subject } = await supabaseAdmin
    .from('subjects')
    .select('id, name')
    .ilike('name', subjectName.trim())
    .single();

  if (!subject) {
    const { data: newSubject } = await supabaseAdmin
      .from('subjects')
      .insert({
        name: subjectName.trim(),
        slug: subjectName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        is_core: true,
        is_active: true
      })
      .select('id, name')
      .single();
    subject = newSubject;
  }

  // Find grade level
  const { data: grade } = await supabaseAdmin
    .from('grade_levels')
    .select('id, band_id, display_name')
    .eq('code', gradeCode)
    .single();

  if (!grade) {
    throw new Error('Grade level not found');
  }

  // Find or create class
  let { data: tutorClass } = await supabaseAdmin
    .from('classes')
    .select('id')
    .eq('primary_tutor_user_id', tutorId)
    .eq('subject_id', subject!.id)
    .eq('grade_level_id', grade.id)
    .in('status', ['draft', 'active'])
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (targetStudentId) {
    // Targeted 1-on-1 resource/assignment: keep inside a private 1-on-1 class (grade_level_id: null) so classmates never see it
    const { data: privateClasses } = await supabaseAdmin
      .from('classes')
      .select('id')
      .eq('primary_tutor_user_id', tutorId)
      .eq('subject_id', subject!.id)
      .is('grade_level_id', null);

    let matchedPrivateClassId: string | null = null;
    if (privateClasses && privateClasses.length > 0) {
      const { data: existingEnrollment } = await supabaseAdmin
        .from('class_enrollments')
        .select('class_id')
        .in('class_id', privateClasses.map((c) => c.id))
        .eq('student_user_id', targetStudentId)
        .maybeSingle();
      matchedPrivateClassId = existingEnrollment?.class_id ?? null;
    }

    if (matchedPrivateClassId) {
      tutorClass = { id: matchedPrivateClassId };
    } else {
      const { data: targetProfile } = await supabaseAdmin
        .from('profiles')
        .select('full_name')
        .eq('id', targetStudentId)
        .maybeSingle();
      const { data: newPrivateClass } = await supabaseAdmin
        .from('classes')
        .insert({
          subject_id: subject!.id,
          grade_band_id: grade.band_id,
          grade_level_id: null,
          title: `${subject!.name} · ${targetProfile?.full_name || '1-on-1 Scholar'}`,
          status: 'active',
          primary_tutor_user_id: tutorId,
          created_by_user_id: tutorId,
          starts_on: new Date().toISOString(),
        })
        .select('id')
        .single();
      tutorClass = newPrivateClass;

      if (tutorClass) {
        await supabaseAdmin.from('class_enrollments').upsert(
          {
            class_id: tutorClass.id,
            student_user_id: targetStudentId,
            status: 'active',
          },
          { onConflict: 'class_id,student_user_id' },
        );
      }
    }
  } else if (tutorClass) {
    // Even if class exists, ensure all current students of this grade are enrolled
    const { data: students } = await supabaseAdmin
      .from('student_profiles')
      .select('user_id')
      .eq('grade_level_id', grade.id);

    if (students && students.length > 0) {
      const enrollments = students.map(s => ({
        class_id: tutorClass!.id,
        student_user_id: s.user_id,
        status: 'active'
      }));
      await supabaseAdmin.from('class_enrollments').upsert(enrollments, {
        onConflict: 'class_id,student_user_id'
      });
    }
  } else {
    const { data: newClass } = await supabaseAdmin
      .from('classes')
      .insert({
        subject_id: subject!.id,
        grade_band_id: grade.band_id,
        grade_level_id: grade.id,
        title: `${grade.display_name} ${subject!.name}`,
        status: 'active',
        primary_tutor_user_id: tutorId,
        created_by_user_id: tutorId,
        starts_on: new Date().toISOString()
      })
      .select('id')
      .single();
    tutorClass = newClass;

    // Enroll students in the new class
    const { data: students } = await supabaseAdmin
      .from('student_profiles')
      .select('user_id')
      .eq('grade_level_id', grade.id);

    if (students && students.length > 0) {
      const enrollments = students.map(s => ({
        class_id: tutorClass!.id,
        student_user_id: s.user_id,
        status: 'active'
      }));
      await supabaseAdmin.from('class_enrollments').insert(enrollments);
    }
  }

  if (type === 'quiz') {
    // Create quiz
    const instructions = formData.get('instructions') as string;
    const timeLimit = formData.get('timeLimit') as string;

    const { data, error } = await supabaseAdmin
      .from('quizzes')
      .insert({
        class_id: tutorClass!.id,
        title: title.trim(),
        instructions: instructions?.trim() || null,
        time_limit_minutes: timeLimit ? parseInt(timeLimit, 10) : null,
        status: 'published',
        created_by_user_id: tutorId
      })
      .select('id')
      .single();

    if (error) throw new Error(error.message);

    await notifyStudentsAndGuardians({
      studentUserIds: targetStudentId ? [targetStudentId] : undefined,
      classId: tutorClass!.id,
      type: 'quiz_published',
      title: `New Quiz: ${title.trim()}`,
      body: `Your tutor published "${title.trim()}". Open Quizzes to begin.`,
      actionUrl: '/dash/student/quiz',
    });

    await notifyParentsOfClassroomPublication({
      actorUserId: tutorId,
      classId: tutorClass!.id,
      title: 'New quiz published',
      body: `${title.trim()} is now available for your child to complete.`,
      data: {
        route: '/dash/student/quiz',
        quizTitle: title.trim(),
      },
    });

    return { success: true, id: data.id };
  } else if (type === 'spelling-bee') {
    // Create an actual assignment so it shows up in "Home Work"
    const description = formData.get('description') as string;
    
    const { data, error } = await supabaseAdmin
      .from('assignments')
      .insert({
        class_id: tutorClass!.id,
        title: `Spelling Bee: ${title.trim()}`,
        instructions: description?.trim() || null,
        status: 'published',
        points_possible: 100,
        created_by_user_id: tutorId,
        due_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // Default 1 week due
      })
      .select('id')
      .single();

    if (error) throw new Error(error.message);

    // Also log to activity events so it shows up in the Library/Feed
    await supabaseAdmin.from('learning_activity_events').insert({
      event_type: 'spelling_bee_created',
      actor_user_id: tutorId,
      class_id: tutorClass!.id,
      payload: {
        assignment_id: data.id,
        title: `Spelling Bee: ${title.trim()}`,
        description: description?.trim() || 'New spelling bee challenge available!',
        target_student_id: targetStudentId || null,
      }
    });

    await notifyStudentsAndGuardians({
      studentUserIds: targetStudentId ? [targetStudentId] : undefined,
      classId: tutorClass!.id,
      type: 'spelling_bee_published',
      title: `Spelling Bee: ${title.trim()}`,
      body: `Your tutor published a new Spelling Bee challenge ("${title.trim()}").`,
      actionUrl: '/dash/student/homework',
    });

    await notifyParentsOfClassroomPublication({
      actorUserId: tutorId,
      classId: tutorClass!.id,
      title: 'New spelling challenge published',
      body: `A new spelling challenge, Spelling Bee: ${title.trim()}, is now available on your child dashboard.`,
      data: {
        route: '/dash/student/spelling-bee',
        assignmentTitle: `Spelling Bee: ${title.trim()}`,
      },
    });

    return { success: true, id: data.id };
  } else if (type === 'offline_class_notes' || type === 'offline-activity' || type === 'resource' || type === 'resources') {
    // Offline 1-on-1 class notes or general class resources
    const isOfflineNote = type === 'offline_class_notes' || type === 'offline-activity' || formData.get('isOfflineNote') === 'true';
    const description = formData.get('description') as string;
    
    // Create a backing record for file attachment with status 'offline_resource' and points_possible: 0
    // so it NEVER leaks into the student's homework/assignment submission queue.
    const { data: assignment, error: assignError } = await supabaseAdmin
      .from('assignments')
      .insert({
        class_id: tutorClass!.id,
        title: title.trim(),
        instructions: description?.trim() || null,
        status: isOfflineNote ? 'offline_resource' : 'published',
        points_possible: 0, // Resource/offline note, not a graded homework assignment
        created_by_user_id: tutorId,
        due_at: null
      })
      .select('id')
      .single();

    if (assignError) throw new Error(assignError.message);

    const { error } = await supabaseAdmin
      .from('learning_activity_events')
      .insert({
        event_type: 'lesson_resource_uploaded',
        actor_user_id: tutorId,
        class_id: tutorClass!.id,
        assignment_id: assignment.id,
        payload: {
          title: title.trim(),
          description: description?.trim() || null,
          target_student_id: targetStudentId || null,
          resource_category: isOfflineNote ? 'offline_class_notes' : 'general_resource',
          is_offline_activity: isOfflineNote,
        }
      });

    if (error) throw new Error(error.message);

    await notifyStudentsAndGuardians({
      studentUserIds: targetStudentId ? [targetStudentId] : undefined,
      classId: tutorClass!.id,
      type: isOfflineNote ? 'offline_note_published' : 'resource_published',
      title: isOfflineNote ? `Offline Notes: ${title.trim()}` : `New Resource: ${title.trim()}`,
      body: isOfflineNote
        ? `Your tutor uploaded 1-on-1 study notes ("${title.trim()}").`
        : `Your tutor pushed a new learning resource ("${title.trim()}") to your Library.`,
      actionUrl: isOfflineNote ? '/dash/student/notes' : '/dash/student/library',
    });

    await notifyParentsOfClassroomPublication({
      actorUserId: tutorId,
      classId: tutorClass!.id,
      title: isOfflineNote ? 'New offline 1-on-1 class notes uploaded' : 'New lesson resource published',
      body: isOfflineNote
        ? `${title.trim()} notes and worked examples from your 1-on-1 tutorial session are now available on your child's Off-Class Activities & Notes page.`
        : `${title.trim()} is now available on your child dashboard.`,
      data: {
        route: isOfflineNote ? '/dash/student/notes' : '/dash/student/library',
        resourceTitle: title.trim(),
      },
    });

    revalidatePath('/dash/tutor/builder');
    revalidatePath('/dash/student');
    revalidatePath('/dash/student/library');
    revalidatePath('/dash/student/notes');
    revalidatePath('/dash/student/homework');

    // Return assignment ID so the frontend can attach files to it
    return { success: true, id: assignment.id };
  }

  revalidatePath('/dash/tutor/builder');
  revalidatePath('/dash/student/library');
  revalidatePath('/dash/student/notes');
  revalidatePath('/dash/student/homework');
  return { success: true };
}

export async function deleteAssignment(assignmentId: string) {
  const viewer = await requireServerActionApprovedTutorOrAdmin();
  const isAdmin = viewer.currentUser.roles.some((r) => r === 'admin' || r === 'super_admin');
  let query = supabaseAdmin
    .from('assignments')
    .update({ status: 'archived' })
    .eq('id', assignmentId);
  if (!isAdmin) {
    query = query.eq('created_by', viewer.currentUser.userId);
  }
  const { error } = await query;

  if (error) throw new Error(error.message);
  
  revalidatePath('/dash/tutor/builder');
  return { success: true };
}

export async function deleteQuiz(quizId: string, title?: string) {
  await requireServerActionApprovedTutorOrAdmin();
  const { error } = await supabaseAdmin
    .from('quizzes')
    .delete()
    .eq('id', quizId);

  if (error) throw new Error(error.message);

  // Purge from ai_generated_content table so it is removed from student dashboards
  await supabaseAdmin
    .from('ai_generated_content')
    .delete()
    .or(`id.eq.${quizId},id.eq.official_pub_${quizId}`);

  if (title) {
    await supabaseAdmin
      .from('ai_generated_content')
      .delete()
      .ilike('title', `%${title}%`);
  }

  revalidatePath('/dash/tutor/builder');
  revalidatePath('/dash/student/notes');
  return { success: true };
}

export async function deleteResource(eventId: string, title?: string) {
  await requireServerActionApprovedTutorOrAdmin();
  // First find if there's a backing assignment
  const { data: event } = await supabaseAdmin
    .from('learning_activity_events')
    .select('assignment_id')
    .eq('id', eventId)
    .single();

  if (event?.assignment_id) {
    await supabaseAdmin
      .from('assignments')
      .update({ status: 'archived' })
      .eq('id', event.assignment_id);

    await supabaseAdmin
      .from('ai_generated_content')
      .delete()
      .eq('id', event.assignment_id);
  }

  const { error } = await supabaseAdmin
    .from('learning_activity_events')
    .delete()
    .eq('id', eventId);

  if (error) throw new Error(error.message);

  // Purge from ai_generated_content table so it is removed from student dashboards
  await supabaseAdmin
    .from('ai_generated_content')
    .delete()
    .eq('id', eventId);

  if (title) {
    await supabaseAdmin
      .from('ai_generated_content')
      .delete()
      .ilike('title', `%${title}%`);
  }

  revalidatePath('/dash/tutor/builder');
  revalidatePath('/dash/student/notes');
  revalidatePath('/dash/student/library');
  return { success: true };
}

export async function updateAssignment(assignmentId: string, title: string, instructions: string) {
  const viewer = await requireServerActionApprovedTutorOrAdmin();
  const isAdmin = viewer.currentUser.roles.some((r) => r === 'admin' || r === 'super_admin');
  let query = supabaseAdmin
    .from('assignments')
    .update({
      title: title.trim(),
      instructions: instructions?.trim() || null,
    })
    .eq('id', assignmentId);
  if (!isAdmin) {
    query = query.eq('created_by', viewer.currentUser.userId);
  }
  const { error } = await query;

  if (error) throw new Error(error.message);

  revalidatePath('/dash/tutor/builder');
  return { success: true };
}

export async function createScopedAssignmentAction(params: {
  tutorId: string;
  title: string;
  subjectName: string;
  gradeCode: string;
  instructions?: string | null;
  dueAt?: string | null;
  targetStudentId?: string | null;
}) {
  const viewer = await requireServerActionApprovedTutorOrAdmin();
  const isAdmin = viewer.currentUser.roles.some((r) => r === 'admin' || r === 'super_admin');
  const effectiveTutorId = isAdmin && params.tutorId ? params.tutorId : viewer.currentUser.userId;
  params = { ...params, tutorId: effectiveTutorId };
  const cleanTitle = params.title.trim();
  const cleanSubject = params.subjectName.trim();
  const cleanGrade = params.gradeCode.trim();
  const targetStudentId = params.targetStudentId?.trim() || null;

  if (!cleanTitle || !cleanSubject || !cleanGrade || !params.tutorId) {
    throw new Error('Title, subject, grade, and tutor are required.');
  }

  let { data: subject } = await supabaseAdmin
    .from('subjects')
    .select('id, name')
    .ilike('name', cleanSubject)
    .maybeSingle();

  if (!subject) {
    const slug = `${cleanSubject.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now()}`;
    const { data: createdSub } = await supabaseAdmin
      .from('subjects')
      .insert({ name: cleanSubject, code: slug, is_active: true })
      .select('id, name')
      .single();
    subject = createdSub;
  }
  if (!subject) throw new Error('Unable to resolve subject record.');

  const { data: gradeLevel } = await supabaseAdmin
    .from('grade_levels')
    .select('id, display_name')
    .eq('code', cleanGrade)
    .maybeSingle();
  if (!gradeLevel) throw new Error(`Grade level "${cleanGrade}" not found.`);

  let targetClassId: string | null = null;
  if (targetStudentId) {
    const { data: studentProfile } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', targetStudentId)
      .maybeSingle();
    const firstName = String(studentProfile?.full_name ?? 'Student').split(' ')[0];
    const privateClassTitle = `${cleanSubject} - ${gradeLevel.display_name} [1-on-1 Private] (${firstName} - ${targetStudentId.slice(0, 6)})`;

    const { data: existingPriv } = await supabaseAdmin
      .from('classes')
      .select('id')
      .eq('primary_tutor_user_id', params.tutorId)
      .ilike('title', `%${targetStudentId.slice(0, 6)}%`)
      .eq('subject_id', subject.id)
      .maybeSingle();

    if (existingPriv) {
      targetClassId = existingPriv.id;
    } else {
      const { data: newPriv, error: privErr } = await supabaseAdmin
        .from('classes')
        .insert({
          title: privateClassTitle,
          subject_id: subject.id,
          grade_level_id: gradeLevel.id,
          primary_tutor_user_id: params.tutorId,
          status: 'active',
        })
        .select('id')
        .single();
      if (privErr || !newPriv) throw new Error(privErr?.message || 'Failed to create 1-on-1 private class.');
      targetClassId = newPriv.id;
    }

    await supabaseAdmin
      .from('class_enrollments')
      .upsert(
        { class_id: targetClassId, student_user_id: targetStudentId, status: 'active' },
        { onConflict: 'class_id,student_user_id' },
      );
  } else {
    const { data: existingCls } = await supabaseAdmin
      .from('classes')
      .select('id')
      .eq('subject_id', subject.id)
      .eq('grade_level_id', gradeLevel.id)
      .eq('primary_tutor_user_id', params.tutorId)
      .not('title', 'ilike', '%[1-on-1 Private]%')
      .limit(1)
      .maybeSingle();

    if (existingCls) {
      targetClassId = existingCls.id;
    } else {
      const { data: newCls, error: clsErr } = await supabaseAdmin
        .from('classes')
        .insert({
          title: `${cleanSubject} (${gradeLevel.display_name})`,
          subject_id: subject.id,
          grade_level_id: gradeLevel.id,
          primary_tutor_user_id: params.tutorId,
          status: 'active',
        })
        .select('id')
        .single();
      if (clsErr || !newCls) throw new Error(clsErr?.message || 'Failed to resolve class.');
      targetClassId = newCls.id;
    }
  }

  const dueIso = params.dueAt ? new Date(params.dueAt).toISOString() : null;
  const { data: assignmentRow, error: assignErr } = await supabaseAdmin
    .from('assignments')
    .insert({
      class_id: targetClassId,
      title: cleanTitle,
      instructions: params.instructions?.trim() || null,
      due_at: dueIso,
      points_possible: 100,
      status: 'published',
      created_by: params.tutorId,
      published_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (assignErr || !assignmentRow) {
    throw new Error(assignErr?.message || 'Failed to publish assignment.');
  }

  await notifyStudentsAndGuardians({
    classId: targetStudentId ? undefined : targetClassId ?? undefined,
    studentUserIds: targetStudentId ? [targetStudentId] : undefined,
    type: 'assignment_published',
    title: `New Assignment: ${cleanTitle}`,
    body: `${cleanSubject} homework has been assigned.${dueIso ? ` Due ${new Date(dueIso).toLocaleDateString()}.` : ''}`,
    actionUrl: '/dash/student/homework',
    alsoNotifyParents: true,
  });

  revalidatePath('/dash/tutor/builder');
  revalidatePath('/dash/student/homework');
  revalidatePath('/dash/parent/reports');

  return { assignmentId: assignmentRow.id, classId: targetClassId };
}
