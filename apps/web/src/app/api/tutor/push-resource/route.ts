import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { notifyStudentsAndGuardians } from '@/lib/notifications/dispatch';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ResourceKey = 'lexicore' | 'math_studio' | 'stem_mechlab' | 'curriculum_matrix';

const RESOURCE_META: Record<
  ResourceKey,
  {
    label: string;
    subject: string;
    studentRoute: string;
    skillType: string;
  }
> = {
  lexicore: {
    label: 'LexiCore™ Word Atlas Pack',
    subject: 'English & Vocabulary',
    studentRoute: '/dash/student/vocabulary',
    skillType: 'LexiCore Unlock',
  },
  math_studio: {
    label: 'MathMotion Studio™ Lesson',
    subject: 'Mathematics',
    studentRoute: '/dash/student/math-studio',
    skillType: 'Interactive Resource Push',
  },
  stem_mechlab: {
    label: 'STEM MechLab™ Experiment',
    subject: 'STEM & Computing',
    studentRoute: '/dash/student/anatomy-lab',
    skillType: 'Interactive Resource Push',
  },
  curriculum_matrix: {
    label: 'Curriculum Matrix™ Module',
    subject: 'Academic Roadmap',
    studentRoute: '/dash/student/roadmap',
    skillType: 'Interactive Resource Push',
  },
};

export async function POST(req: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = viewer.currentUser.primaryRole;
    if (role !== 'tutor' && role !== 'admin' && role !== 'super_admin') {
      return NextResponse.json({ error: 'Only tutors or admins may push resources.' }, { status: 403 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      resourceKey?: ResourceKey;
      title?: string;
      gradeCode?: string;
      targetScope?: 'all_class' | 'one_on_one';
      targetStudentIds?: string[];
      cefrLevel?: string;
      topic?: string;
      notes?: string;
      notifyParents?: boolean;
    };

    const resourceKey = body.resourceKey;
    if (!resourceKey || !RESOURCE_META[resourceKey]) {
      return NextResponse.json({ error: 'Invalid resource studio selected.' }, { status: 400 });
    }

    const meta = RESOURCE_META[resourceKey];
    const gradeCode = String(body.gradeCode || 'grade_1').trim();
    const targetScope = body.targetScope === 'one_on_one' ? 'one_on_one' : 'all_class';
    const selectedIds = Array.isArray(body.targetStudentIds)
      ? body.targetStudentIds.filter((id): id is string => typeof id === 'string' && UUID_REGEX.test(id))
      : [];

    if (targetScope === 'one_on_one' && selectedIds.length === 0) {
      return NextResponse.json({ error: 'Select at least one student to push this 1-on-1 resource.' }, { status: 400 });
    }

    const cefrLevel = body.cefrLevel ? String(body.cefrLevel).toUpperCase().trim() : '';
    const topic = body.topic ? String(body.topic).trim() : '';
    const customTitle =
      (body.title ?? '').trim() ||
      (resourceKey === 'lexicore' && cefrLevel
        ? `Word Atlas Level ${cefrLevel}${topic && topic !== 'all' ? ` · ${topic}` : ''} Unlocked`
        : meta.label);

    const contentJson = {
      resource_key: resourceKey,
      tool_route: meta.studentRoute,
      lesson_summary:
        (body.notes ?? '').trim() ||
        `${viewer.currentUser.profile.fullName ?? 'Your tutor'} pushed ${customTitle} directly to your dashboard.`,
      unlocked_cefr: cefrLevel || null,
      unlocked_topic: topic || null,
      target_scope: targetScope,
      target_student_ids: selectedIds,
    };

    const { data: inserted, error: insertErr } = await supabaseAdmin
      .from('ai_generated_content')
      .insert({
        generated_by_user_id: viewer.currentUser.userId,
        generated_by_role: role === 'tutor' ? 'tutor' : 'admin',
        task_type: 'GENERATE_LESSON_NOTE',
        content_type: 'lesson_note',
        title: customTitle,
        subject: meta.subject,
        topic: topic || customTitle,
        grade: gradeCode,
        skill_type: meta.skillType,
        raw_output: contentJson,
        content_json: contentJson,
        status: 'PUBLISHED',
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    let recipients = selectedIds;
    if (recipients.length === 0 && targetScope === 'all_class') {
      const { data: gradeRow } = await supabaseAdmin
        .from('grade_levels')
        .select('id')
        .eq('code', gradeCode)
        .maybeSingle();

      if (gradeRow?.id) {
        const { data: gradeStudents } = await supabaseAdmin
          .from('student_profiles')
          .select('user_id')
          .eq('grade_level_id', gradeRow.id)
          .limit(80);
        recipients = (gradeStudents ?? [])
          .map((s) => s.user_id)
          .filter((id): id is string => typeof id === 'string');
      }
    }

    if (recipients.length > 0) {
      await notifyStudentsAndGuardians({
        studentUserIds: recipients,
        type: 'tutor_resource_pushed',
        title: `${resourceKey === 'lexicore' ? 'Unlocked in Word Atlas' : 'New Learning Studio Tool'}: ${customTitle}`,
        body: contentJson.lesson_summary,
        actionUrl: meta.studentRoute,
        alsoNotifyParents: Boolean(body.notifyParents ?? true),
      });
    }

    return NextResponse.json({
      success: true,
      id: inserted?.id ?? null,
      notifiedCount: recipients.length,
      message: `${customTitle} pushed & unlocked for ${
        targetScope === 'one_on_one'
          ? `${recipients.length} selected student(s)`
          : `${gradeCode.replace('_', ' ').toUpperCase()} (${recipients.length} enrolled student(s))`
      }!`,
    });
  } catch (err) {
    console.error('[TUTOR PUSH RESOURCE ERROR]', err);
    return NextResponse.json({ error: 'Unable to push teaching resource.' }, { status: 500 });
  }
}
