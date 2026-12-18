import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { notifyStudentsAndGuardians } from '@/lib/notifications/dispatch';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as {
      worksheet?: Record<string, unknown>;
      lessonId?: string;
      pupilName?: string;
      gradeCode?: string;
      targetScope?: 'all_class' | 'one_on_one';
      targetStudentIds?: string[];
    } | null;

    if (!body || !body.worksheet) {
      return NextResponse.json({ error: 'Missing worksheet data' }, { status: 400 });
    }

    const { worksheet, lessonId, pupilName, gradeCode, targetScope } = body;
    const selectedIds = Array.isArray(body.targetStudentIds)
      ? body.targetStudentIds.filter((id): id is string => typeof id === 'string' && UUID_REGEX.test(id))
      : [];

    let targetStudentId: string | null = selectedIds[0] ?? null;
    let targetClassId: string | null = null;

    if (lessonId && lessonId.startsWith('1on1-')) {
      targetStudentId = lessonId.replace('1on1-', '');
    } else if (lessonId) {
      const { data: lessonData } = await supabaseAdmin
        .from('lessons')
        .select('id, class_id')
        .eq('id', lessonId)
        .maybeSingle();
      if (lessonData?.class_id) {
        targetClassId = lessonData.class_id;
      }
    }

    if (!targetStudentId && pupilName && pupilName !== 'Pupil') {
      const { data: matchedUser } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .ilike('full_name', `%${pupilName}%`)
        .maybeSingle();
      if (matchedUser?.id) {
        targetStudentId = matchedUser.id;
      }
    }

    // Resolve class_id from gradeCode when targeting whole grade cohort
    if (!targetClassId && gradeCode) {
      const normalizedCode = gradeCode.replace(/-/g, '_').toLowerCase();
      const { data: gradeRow } = await supabaseAdmin
        .from('grade_levels')
        .select('id')
        .eq('code', normalizedCode)
        .maybeSingle();
      if (gradeRow?.id) {
        const { data: classRow } = await supabaseAdmin
          .from('classes')
          .select('id')
          .eq('grade_level_id', gradeRow.id)
          .limit(1)
          .maybeSingle();
        if (classRow?.id) {
          targetClassId = classRow.id;
        }
      }
    }

    const cleanTitle = String(worksheet.title || 'Practice Worksheet');
    const cleanSubject = String(worksheet.subject || 'General Studies');
    const cleanGrade = String(worksheet.grade || gradeCode || 'All Grades');
    const qCount = Array.isArray(worksheet.questions) ? worksheet.questions.length : 0;

    const eventPayload = {
      title: cleanTitle,
      description: `Twinkl-style Edvoura worksheet (${cleanSubject} · ${cleanGrade}) with ${qCount} exercises`,
      subject: cleanSubject,
      grade: cleanGrade,
      grade_code: gradeCode || null,
      target_scope: targetScope || (selectedIds.length > 0 ? 'one_on_one' : 'all_class'),
      target_student_id: targetStudentId,
      target_student_ids: selectedIds,
      student_name: pupilName || 'Class Cohort',
      tutor_name: viewer.currentUser.profile?.fullName || 'Edvoura Tutor',
      worksheet_data: worksheet,
      resource_type: 'worksheet',
      is_ai_worksheet: true,
      created_at: new Date().toISOString(),
    };

    const { data: insertedEvent, error: eventError } = await supabaseAdmin
      .from('learning_activity_events')
      .insert({
        event_type: 'lesson_resource_uploaded',
        actor_user_id: viewer.currentUser.userId,
        class_id: targetClassId,
        payload: eventPayload,
      })
      .select('id')
      .single();

    if (eventError) {
      return NextResponse.json({ error: eventError.message }, { status: 500 });
    }

    const recipientIds =
      selectedIds.length > 0 ? selectedIds : targetStudentId ? [targetStudentId] : undefined;

    await notifyStudentsAndGuardians({
      studentUserIds: recipientIds,
      classId: targetClassId,
      type: 'worksheet_published',
      title: `New Worksheet: ${cleanTitle}`,
      body: `Your tutor published a branded ${cleanSubject} worksheet (${cleanGrade}) to your Worksheets Studio.`,
      actionUrl: '/dash/student/worksheets',
    });

    return NextResponse.json({
      success: true,
      worksheetId: insertedEvent?.id || null,
      message: `Worksheet "${cleanTitle}" pushed cleanly to ${
        recipientIds?.length ? `${recipientIds.length} scholar(s)` : cleanGrade
      } (Worksheets Studio & Library).`,
      targetStudentId,
    });
  } catch (error: unknown) {
    console.error('Worksheet publish error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Server error' },
      { status: 500 }
    );
  }
}
