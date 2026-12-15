import { supabaseAdmin } from '@/utils/supabase/admin';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { SpellingBeeClient } from './SpellingBeeClient';
import { filterPublishedContentForStudentAudience } from '@/lib/dashboard/studentAudience';
import { getSpellingPracticeChallenges } from '@/lib/student-practice/practiceLibrary';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type SpellingWord = {
  word?: string;
  meaning?: string;
  example_sentence?: string;
};

type LegacySpellingPayload = {
  title?: string;
  instructions?: string;
  theme?: string;
  words?: Array<{
    word?: string;
    pronunciation?: string;
    syllables?: number;
    definition?: string;
    exampleSentence?: string;
    hint?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
  }>;
};

type NewSpellingPayload = {
  exercise?: string;
  easy?: SpellingWord[];
  medium?: SpellingWord[];
  difficult?: SpellingWord[];
};

type StudentSpellingBeeWord = {
  word: string;
  pronunciation: string;
  syllables: number;
  definition: string;
  exampleSentence: string;
  hint: string;
  difficulty: 'easy' | 'medium' | 'hard';
};

type StudentSpellingBeeChallenge = {
  id: string;
  title: string;
  instructions: string;
  theme: string;
  words: StudentSpellingBeeWord[];
};

export default async function SpellingBeePage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);
  const gradeLevelName = dashboard?.profile.gradeLevelName ?? 'Grade 3';

  const { data } = await supabaseAdmin
    .from('ai_generated_content')
    .select('id, subject, grade, content_json')
    .in('task_type', ['GENERATE_SPELLING'])
    .eq('status', 'PUBLISHED')
    .order('created_at', { ascending: false });

  const studentClassIds = Array.from(
    new Set((dashboard?.enrollments ?? []).map((e) => e.classId).filter(Boolean)),
  );
  const { data: manualSpellingEvents } = await supabaseAdmin
    .from('learning_activity_events')
    .select('id, class_id, target_student_id, payload, occurred_at')
    .eq('event_type', 'spelling_bee_created')
    .order('occurred_at', { ascending: false })
    .limit(50);

  const scopedManualChallenges: StudentSpellingBeeChallenge[] = (manualSpellingEvents ?? [])
    .filter((ev: any) => {
      if (ev.target_student_id) return ev.target_student_id === viewer.currentUser.userId;
      if (ev.class_id && studentClassIds.includes(ev.class_id)) return true;
      const gradeCode = String(ev.payload?.gradeCode ?? '').toLowerCase();
      return Boolean(gradeCode && dashboard?.profile.gradeLevelCode && gradeCode === dashboard.profile.gradeLevelCode.toLowerCase());
    })
    .map((ev: any) => {
      const p = (ev.payload && typeof ev.payload === 'object' ? ev.payload : {}) as Record<string, unknown>;
      const rawWords = String(p.words ?? p.wordList ?? '');
      const parsedWords: StudentSpellingBeeWord[] = rawWords
        .split(/[\n,;]+/)
        .map((w) => w.trim())
        .filter(Boolean)
        .map((w) => ({
          word: w,
          pronunciation: '',
          syllables: Math.max(1, w.split(/[\s-]+/).filter(Boolean).length),
          definition: String(p.subject ? `${String(p.subject)} vocabulary word` : 'Tutor-assigned spelling word'),
          exampleSentence: String(p.instructions ?? `Spell "${w}" carefully.`),
          hint: `Starts with "${w.slice(0, 1).toUpperCase()}" (${w.length} letters)`,
          difficulty: 'medium' as const,
        }));
      return {
        id: ev.id,
        title: String(p.title ?? 'Tutor Spelling Challenge'),
        instructions: String(p.instructions ?? 'Master the words assigned by your tutor.'),
        theme: String(p.subject ?? 'Tutor Assignment'),
        words: parsedWords,
      };
    })
    .filter((ch) => ch.words.length > 0);

  const filteredChallenges = filterPublishedContentForStudentAudience(
    (data ?? []) as Array<{ id: string; subject?: string | null; grade?: string | null; content_json: Record<string, unknown> | null }>,
    {
      gradeLevelName: dashboard?.profile.gradeLevelName ?? '',
      gradeLevelCode: dashboard?.profile.gradeLevelCode ?? '',
      subjectNames: dashboard?.enrollments.map((entry) => entry.subjectName) ?? [],
    },
  );

  const challenges: StudentSpellingBeeChallenge[] = filteredChallenges
    .map((entry) => {
      const payload = entry.content_json;
      if (!payload || typeof payload !== 'object') return null;

      const legacyPayload = payload as LegacySpellingPayload;
      if (Array.isArray(legacyPayload.words)) {
        return {
          id: entry.id,
          title: String(legacyPayload.title ?? 'Spelling Challenge'),
          instructions: String(legacyPayload.instructions ?? 'Practice these spelling words carefully.'),
          theme: String(legacyPayload.theme ?? 'General'),
          words: legacyPayload.words,
        };
      }

      const newPayload = payload as NewSpellingPayload;
      const easy = Array.isArray(newPayload.easy) ? newPayload.easy : [];
      const medium = Array.isArray(newPayload.medium) ? newPayload.medium : [];
      const difficult = Array.isArray(newPayload.difficult) ? newPayload.difficult : [];
      const allWords: StudentSpellingBeeWord[] = [...easy, ...medium, ...difficult]
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          word: String(item.word ?? ''),
          pronunciation: String(item.word ?? ''),
          syllables: Math.max(1, String(item.word ?? '').split(/[\s-]+/).filter(Boolean).length),
          definition: String(item.meaning ?? ''),
          exampleSentence: String(item.example_sentence ?? ''),
          hint: `Think about the word ${String(item.word ?? '').slice(0, 1).toUpperCase()}.`,
          difficulty: 'medium' as const,
        }))
        .filter((item) => item.word.length > 0);

      if (allWords.length === 0) return null;

      return {
        id: entry.id,
        title: 'Spelling Challenge',
        instructions: String(newPayload.exercise ?? 'Practice these spelling words and use them in sentences.'),
        theme: 'Mixed Difficulty',
        words: allWords,
      };
    })
    .filter((entry): entry is StudentSpellingBeeChallenge => entry !== null);

  return (
    <SpellingBeeClient
      challenges={[...scopedManualChallenges, ...challenges]}
      practiceChallenges={getSpellingPracticeChallenges(gradeLevelName)}
      gradeLevelName={gradeLevelName}
    />
  );
}
