import { requireAppViewer } from '@/lib/app-context';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';
import ReadCornerClient, { type ReadingBookItem } from './ReadCornerClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type StudentLearningProfileRow = {
  grade_level?: {
    code?: string | null;
    display_name?: string | null;
  } | null;
} | null;

export default async function ReadPage() {
  const viewer = await requireAppViewer();
  const supabase = await createClient();
  const studentId = viewer.currentUser.userId;

  const [{ data: profile }, { data: enrollments }] = await Promise.all([
    supabase
      .from('student_profiles')
      .select('grade_level:grade_levels!grade_level_id(code, display_name)')
      .eq('user_id', studentId)
      .single(),
    supabase
      .from('class_enrollments')
      .select('class_id')
      .eq('student_user_id', studentId)
      .eq('status', 'active'),
  ]);

  const gradeLevelCode = (profile as StudentLearningProfileRow)?.grade_level?.code ?? '';
  const gradeLevelName = ((profile as StudentLearningProfileRow)?.grade_level?.display_name ?? 'Primary').trim() || 'Primary';
  const gradeNum = Number.parseInt(gradeLevelCode.replace(/[^0-9]/g, ''), 10);
  const gradeBand =
    Number.isFinite(gradeNum) && gradeNum <= 3
      ? 'grades_1_3'
      : Number.isFinite(gradeNum) && gradeNum <= 6
        ? 'grades_4_6'
        : 'grades_7_12';

  const classIds = (enrollments ?? []).map((e) => e.class_id).filter(Boolean);

  const [{ data: storybooks }, { data: pushedEvents }] = await Promise.all([
    supabaseAdmin
      .from('storybooks')
      .select('id, title, author, content_body, genre, grade_band')
      .eq('status', 'approved')
      .or(`grade_band.eq.${gradeBand},grade_band.eq.all`)
      .order('created_at', { ascending: false })
      .limit(20),
    supabaseAdmin
      .from('learning_activity_events')
      .select('id, payload, class_id, assignment_id, created_at')
      .eq('event_type', 'lesson_resource_uploaded')
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  const matchingTutorBooks = (pushedEvents ?? []).filter((ev) => {
    const p = (ev.payload ?? {}) as Record<string, unknown>;
    const cat = String(p.resource_category ?? p.content_type ?? '');
    const titleLower = String(p.title ?? '').toLowerCase();
    const isReading = cat === 'reading_material' || cat === 'story' || titleLower.includes('read') || titleLower.includes('story');
    if (!isReading) return false;
    const targetId = typeof p.target_student_id === 'string' ? p.target_student_id : null;
    if (targetId && targetId !== studentId) return false;
    return targetId === studentId || (ev.class_id ? classIds.includes(ev.class_id) : false);
  });

  const initialBooks: ReadingBookItem[] = [
    ...matchingTutorBooks.map((ev) => {
      const p = (ev.payload ?? {}) as Record<string, unknown>;
      return {
        id: String(ev.id),
        title: String(p.title ?? 'Tutor Reading Material'),
        author: String(p.tutor_name ?? 'Class Tutor'),
        cover: '📘',
        color: 'bg-emerald-100',
        content: String(p.reading_text ?? p.description ?? 'Reading passage assigned by your tutor.'),
      };
    }),
    ...(storybooks ?? []).map((sb) => ({
      id: String(sb.id),
      title: sb.title,
      author: sb.author || 'Edvoura Library',
      cover: '📖',
      color: 'bg-sky-100',
      content: sb.content_body || '',
    })),
  ];

  return <ReadCornerClient gradeLevel={gradeLevelName} studentId={studentId} initialBooks={initialBooks} />;
}
