import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { OFFICIAL_CURRICULUM_DATABASE, OfficialCurriculumNote } from '@/lib/curriculumNotes';
import { notifyStudentsAndGuardians } from '@/lib/notifications/dispatch';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      noteId,
      isPublished,
      gradeFilter,
      targetScope,
      targetStudentName,
      targetStudentIds,
      notifyParents = true,
      customNote,
    } = body;

    if (!noteId && !customNote) {
      return NextResponse.json({ error: 'Missing noteId or customNote parameter' }, { status: 400 });
    }

    const status = isPublished !== false ? 'PUBLISHED' : 'DRAFT';
    const selectedIds = Array.isArray(targetStudentIds)
      ? targetStudentIds.filter((id: unknown): id is string => typeof id === 'string' && UUID_REGEX.test(id))
      : [];

    // 1. Handle persisting custom tutor lesson notes
    if (customNote && typeof customNote === 'object') {
      const title = String(customNote.topic || customNote.title || 'Custom Lesson Note').trim();
      const subject = String(customNote.subject || 'General Studies').trim();
      const grade = String(customNote.gradeBand || gradeFilter || 'grade_3').trim();
      const objectives = Array.isArray(customNote.objectives) ? customNote.objectives : [];
      const contentJson = {
        lesson_summary: String(customNote.activities || customNote.summary || '').trim(),
        explanation: String(customNote.activities || '').trim(),
        key_points: objectives,
        resources: String(customNote.resources || '').trim(),
        target_scope: targetScope || (selectedIds.length > 0 ? 'one_on_one' : 'all_class'),
        target_student_ids: selectedIds,
        target_student_name: targetStudentName || '',
      };

      const { data: inserted, error } = await supabaseAdmin
        .from('ai_generated_content')
        .insert({
          generated_by_user_id: user.id,
          generated_by_role: 'tutor',
          task_type: 'GENERATE_LESSON_NOTE',
          content_type: 'lesson_note',
          title,
          subject,
          topic: title,
          grade,
          skill_type: 'Lesson Note',
          raw_output: contentJson,
          content_json: contentJson,
          status,
          published_at: status === 'PUBLISHED' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .select('id')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      if (status === 'PUBLISHED' && selectedIds.length > 0) {
        await notifyStudentsAndGuardians({
          studentUserIds: selectedIds,
          type: 'lesson_note_published',
          title: `New Lesson Note: ${title}`,
          body: `Your tutor published study notes for ${subject}.`,
          actionUrl: '/dash/student/notes',
          alsoNotifyParents: Boolean(notifyParents),
        });
      }

      return NextResponse.json({ success: true, status, id: inserted?.id });
    }

    // 2. Search OFFICIAL_CURRICULUM_DATABASE for official noteId
    let targetNote: OfficialCurriculumNote | undefined;
    for (const [, notesList] of Object.entries(OFFICIAL_CURRICULUM_DATABASE)) {
      const match = notesList.find((n) => n.id === noteId);
      if (match) {
        targetNote = match;
        break;
      }
    }

    if (targetNote) {
      const { data: existingOfficial } = await supabaseAdmin
        .from('ai_generated_content')
        .select('id')
        .eq('task_type', 'GENERATE_LESSON_NOTE')
        .eq('topic', targetNote.title)
        .eq('grade', targetNote.gradeCode || gradeFilter || 'grade_3')
        .maybeSingle();

      const contentJson = {
        official_note_id: targetNote.id,
        lesson_summary: targetNote.description,
        explanation: targetNote.description,
        key_points: [
          `Complete term-by-term curriculum study note for ${targetNote.subjectName}.`,
          'Covering core learning objectives, key vocabulary, and practice concepts.',
        ],
        official_file_url: targetNote.fileUrl,
        file_name: targetNote.fileName,
        target_scope: targetScope || (selectedIds.length > 0 ? 'one_on_one' : 'all_class'),
        target_student_ids: selectedIds,
        target_student_name: targetStudentName || '',
      };

      const rowPayload = {
        generated_by_user_id: user.id,
        generated_by_role: 'tutor',
        task_type: 'GENERATE_LESSON_NOTE',
        content_type: 'lesson_note',
        title: targetNote.title,
        subject: targetNote.subjectName,
        topic: targetNote.title,
        grade: targetNote.gradeCode || gradeFilter || 'grade_3',
        skill_type: 'Lesson Note',
        status,
        raw_output: contentJson,
        content_json: contentJson,
        published_at: status === 'PUBLISHED' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      };

      const { error } = existingOfficial?.id
        ? await supabaseAdmin.from('ai_generated_content').update(rowPayload).eq('id', existingOfficial.id)
        : await supabaseAdmin.from('ai_generated_content').insert(rowPayload);

      if (error) {
        console.error('[PUBLISH NOTE DB ERROR]', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      if (status === 'PUBLISHED') {
        let recipientStudentIds = selectedIds;
        if (recipientStudentIds.length === 0 && (targetNote.gradeCode || gradeFilter)) {
          const gc = targetNote.gradeCode || gradeFilter;
          const { data: gradeRow } = await supabaseAdmin
            .from('grade_levels')
            .select('id')
            .eq('code', gc)
            .maybeSingle();
          if (gradeRow?.id) {
            const { data: gradeStudents } = await supabaseAdmin
              .from('student_profiles')
              .select('user_id')
              .eq('grade_level_id', gradeRow.id);
            recipientStudentIds = (gradeStudents ?? []).map((s) => s.user_id);
          }
        }
        await notifyStudentsAndGuardians({
          studentUserIds: recipientStudentIds,
          type: 'lesson_note_published',
          title: `New Lesson Note: ${targetNote.title}`,
          body: `Your tutor published ${targetNote.subjectName} study notes to your dashboard.`,
          actionUrl: '/dash/student/notes',
          alsoNotifyParents: Boolean(notifyParents),
        });
      }

      return NextResponse.json({ success: true, status, note: rowPayload });
    }

    // 3. Handle existing UUID ai_generated_content rows
    if (UUID_REGEX.test(String(noteId))) {
      const { data: customRow } = await supabaseAdmin
        .from('ai_generated_content')
        .select('id, title, subject, content_json')
        .eq('id', noteId)
        .maybeSingle();

      if (customRow) {
        const mergedJson = {
          ...((customRow.content_json as Record<string, unknown>) ?? {}),
          ...(targetScope ? { target_scope: targetScope } : {}),
          ...(selectedIds.length > 0 ? { target_student_ids: selectedIds } : {}),
          ...(targetStudentName ? { target_student_name: targetStudentName } : {}),
        };
        const { error } = await supabaseAdmin
          .from('ai_generated_content')
          .update({
            status,
            content_json: mergedJson,
            published_at: status === 'PUBLISHED' ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', noteId);

        if (error) {
          return NextResponse.json({ error: error.message }, { status: 500 });
        }

        if (status === 'PUBLISHED' && selectedIds.length > 0) {
          await notifyStudentsAndGuardians({
            studentUserIds: selectedIds,
            type: 'lesson_note_published',
            title: `New Lesson Note: ${customRow.title || 'Study Notes'}`,
            body: `Your tutor published ${customRow.subject || 'lesson'} notes to your Notes & Library.`,
            actionUrl: '/dash/student/notes',
            alsoNotifyParents: Boolean(notifyParents),
          });
        }

        return NextResponse.json({ success: true, status });
      }
    }

    return NextResponse.json({ error: 'Note not found in curriculum database' }, { status: 404 });
  } catch (err) {
    console.error('[PUBLISH NOTE API ERROR]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 },
    );
  }
}
