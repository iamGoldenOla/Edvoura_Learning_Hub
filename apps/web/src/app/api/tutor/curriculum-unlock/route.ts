import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { notifyStudentsAndGuardians } from '@/lib/notifications/dispatch';
import { normalizeGradeCode } from '@/lib/curriculumPackLoader';
import { loadCurriculumUnlockMap } from '@/lib/curriculumUnlockStore';

export async function GET(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const gradeCode = req.nextUrl.searchParams.get('gradeCode');
  const unlockMap = await loadCurriculumUnlockMap(gradeCode);
  return NextResponse.json({ unlocks: unlockMap });
}

export async function POST(req: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const role = viewer.currentUser.primaryRole;
    if (!['tutor', 'admin', 'super_admin'].includes(role)) {
      return NextResponse.json(
        { error: 'Only tutors or administrators can unlock weekly curriculum lessons.' },
        { status: 403 }
      );
    }

    const body = (await req.json().catch(() => null)) as {
      noteId?: string;
      gradeCode?: string;
      subjectName?: string;
      title?: string;
      unlockedWeek?: number;
      notifyClass?: boolean;
    } | null;

    const noteId = body?.noteId?.trim();
    const gradeCode = normalizeGradeCode(body?.gradeCode);
    const rawWeek = Number(body?.unlockedWeek || 1);
    const unlockedWeek = Math.min(36, Math.max(1, Number.isFinite(rawWeek) ? rawWeek : 1));
    const unlockedTerm = unlockedWeek <= 12 ? 1 : unlockedWeek <= 24 ? 2 : 3;
    const weekInTerm = ((unlockedWeek - 1) % 12) + 1;

    if (!noteId) {
      return NextResponse.json({ error: 'Missing noteId' }, { status: 400 });
    }

    const tutorName = viewer.currentUser.profile?.fullName || viewer.currentUser.email || 'Edvoura Tutor';
    const now = new Date().toISOString();

    const { error: insertErr } = await supabaseAdmin
      .from('learning_activity_events')
      .insert({
        event_type: 'curriculum_week_unlock',
        actor_user_id: viewer.currentUser.userId,
        payload: {
          note_id: noteId,
          grade_code: gradeCode,
          subject_name: body?.subjectName || 'Subject',
          title: body?.title || 'Curriculum Lesson',
          unlocked_week: unlockedWeek,
          unlocked_term: unlockedTerm,
          unlocked_by_user_id: viewer.currentUser.userId,
          unlocked_by_name: tutorName,
          unlocked_at: now,
        },
      });

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    if (body?.notifyClass) {
      const { data: gradeRow } = await supabaseAdmin
        .from('grade_levels')
        .select('id')
        .eq('code', gradeCode)
        .maybeSingle();

      if (gradeRow?.id) {
        const { data: gradeStudents } = await supabaseAdmin
          .from('student_profiles')
          .select('user_id')
          .eq('grade_level_id', gradeRow.id);
        const studentIds = (gradeStudents || []).map((s) => s.user_id).filter(Boolean);
        if (studentIds.length > 0) {
          await notifyStudentsAndGuardians({
            studentUserIds: studentIds,
            type: 'curriculum_week_unlocked',
            title: `Unlocked: ${body?.subjectName || 'Curriculum'} · Term ${unlockedTerm} Week ${weekInTerm}`,
            body: `${tutorName} unlocked Week ${weekInTerm} (Term ${unlockedTerm}) so you can read ahead in Edina Virtual Class!`,
            actionUrl: '/dash/student/notes',
            alsoNotifyParents: false,
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      unlock: {
        noteId,
        gradeCode,
        unlockedWeek,
        unlockedTerm,
        updatedAt: now,
        tutorName,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to save weekly unlock.' },
      { status: 500 }
    );
  }
}
