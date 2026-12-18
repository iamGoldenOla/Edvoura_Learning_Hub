import { redirect } from 'next/navigation';
import { requireAppViewer, roleToDashboardPath } from '@/lib/app-context';
import { createClient } from '@/utils/supabase/server';
import StudentWorksheetStudio, {
  type PushedWorksheetItem,
} from '@/components/dashboards/student/StudentWorksheetStudio';
import type { GeneratedWorksheet } from '@/lib/curriculum/worksheetGenerator';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StudentWorksheetsPage() {
  const viewer = await requireAppViewer();
  const role = viewer.currentUser.primaryRole;
  if (role === 'tutor') {
    redirect('/dash/tutor/worksheets');
  }
  if (role !== 'student') {
    redirect(roleToDashboardPath[role] || '/dash/parent');
  }
  const supabase = await createClient();
  const studentUserId = viewer.currentUser.userId;

  const [{ data: stProfile }, { data: enrollments }] = await Promise.all([
    supabase
      .from('student_profiles')
      .select('grade_level_id, grade_level:grade_levels(code, display_name)')
      .eq('user_id', studentUserId)
      .maybeSingle(),
    supabase
      .from('class_enrollments')
      .select('class_id')
      .eq('student_user_id', studentUserId)
      .eq('status', 'active'),
  ]);

  const gradeLevelObj = Array.isArray(stProfile?.grade_level)
    ? stProfile?.grade_level[0]
    : stProfile?.grade_level;
  const studentGradeCode = String(gradeLevelObj?.code || '').toLowerCase();
  const studentGradeName =
    viewer.currentUser.learnerProfile?.gradeLevelName ||
    String(gradeLevelObj?.display_name || 'Grade 1');

  const classIds = (enrollments || []).map((e) => e.class_id).filter(Boolean);

  const [{ data: resourceEvents }, { data: submissions }] = await Promise.all([
    supabase
      .from('learning_activity_events')
      .select('id, class_id, payload, created_at')
      .eq('event_type', 'lesson_resource_uploaded')
      .order('created_at', { ascending: false })
      .limit(80),
    supabase
      .from('learning_activity_events')
      .select('payload')
      .eq('event_type', 'student_worksheet_submission')
      .eq('actor_user_id', studentUserId)
      .order('created_at', { ascending: false })
      .limit(40),
  ]);

  const scoreByKey = new Map<string, number>();
  for (const sub of submissions || []) {
    const p = (sub.payload ?? {}) as Record<string, unknown>;
    const key = String(p.worksheet_key || '');
    const pct = Number(p.percent_score);
    if (key && Number.isFinite(pct) && !scoreByKey.has(key)) {
      scoreByKey.set(key, pct);
    }
  }

  const pushedWorksheets: PushedWorksheetItem[] = [];
  for (const ev of resourceEvents || []) {
    const p = (ev.payload ?? {}) as Record<string, unknown>;
    if (p.resource_type !== 'worksheet' || !p.worksheet_data) continue;

    const targetId = typeof p.target_student_id === 'string' ? p.target_student_id : null;
    const targetIds = Array.isArray(p.target_student_ids) ? p.target_student_ids : [];
    const scope = String(p.target_scope || 'all_class');
    const eventGradeCode = String(p.grade_code || '').toLowerCase();

    const isDirect = targetId === studentUserId || targetIds.includes(studentUserId);
    const isClassMatch =
      scope === 'all_class' &&
      ((ev.class_id && classIds.includes(ev.class_id)) ||
        (studentGradeCode && eventGradeCode && studentGradeCode === eventGradeCode));

    if (!isDirect && !isClassMatch) continue;

    const ws = p.worksheet_data as GeneratedWorksheet;
    pushedWorksheets.push({
      id: ev.id,
      title: String(p.title || ws.title || 'Practice Worksheet'),
      subject: String(p.subject || ws.subject || 'General Studies'),
      grade: String(p.grade || ws.grade || studentGradeName),
      tutorName: String(p.tutor_name || 'Edvoura Tutor'),
      createdAt: ev.created_at,
      worksheet: ws,
      submittedScore: scoreByKey.get(ev.id) ?? null,
    });
  }

  return (
    <StudentWorksheetStudio
      studentName={viewer.currentUser.profile?.fullName || 'Scholar'}
      gradeLevel={studentGradeName}
      pushedWorksheets={pushedWorksheets}
    />
  );
}
