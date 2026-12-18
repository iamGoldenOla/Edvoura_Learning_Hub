import { supabaseAdmin } from '@/utils/supabase/admin';
import { normalizeGradeCode } from '@/lib/curriculumPackLoader';

export type CurriculumUnlockState = {
  noteId: string;
  gradeCode: string;
  unlockedWeek: number; // 1..36 cumulative week across Terms 1..3
  unlockedTerm: number; // 1..3
  updatedAt: string;
  tutorName: string;
};

export async function loadCurriculumUnlockMap(
  gradeCodeFilter?: string | null
): Promise<Record<string, CurriculumUnlockState>> {
  const normalizedGrade = gradeCodeFilter ? normalizeGradeCode(gradeCodeFilter) : null;
  const { data: events } = await supabaseAdmin
    .from('learning_activity_events')
    .select('payload, created_at')
    .eq('event_type', 'curriculum_week_unlock')
    .order('created_at', { ascending: false })
    .limit(400);

  const map: Record<string, CurriculumUnlockState> = {};
  for (const ev of events || []) {
    const p = (ev.payload ?? {}) as Record<string, unknown>;
    const noteId = String(p.note_id || '').trim();
    const gCode = normalizeGradeCode(String(p.grade_code || ''));
    if (!noteId) continue;
    if (normalizedGrade && gCode !== normalizedGrade) continue;
    if (map[noteId]) continue; // Latest event wins

    const rawWeek = Number(p.unlocked_week || 1);
    const unlockedWeek = Math.min(36, Math.max(1, Number.isFinite(rawWeek) ? rawWeek : 1));
    const unlockedTerm = unlockedWeek <= 12 ? 1 : unlockedWeek <= 24 ? 2 : 3;

    map[noteId] = {
      noteId,
      gradeCode: gCode,
      unlockedWeek,
      unlockedTerm,
      updatedAt: String(p.unlocked_at || ev.created_at),
      tutorName: String(p.unlocked_by_name || 'Edvoura Tutor'),
    };
  }
  return map;
}
