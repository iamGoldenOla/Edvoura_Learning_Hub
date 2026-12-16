import { requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import {
  CEFR_LEVELS,
  getAllVocabularyTopics,
  getDailyWord,
  getVocabularyWords,
} from '@/lib/curriculum/vocabulary/vocabularyEngine';
import {
  getAllSubjects,
  getDomainsForSubject,
  getTopics,
} from '@/lib/curriculum/taxonomy/skillGraph';
import TutorResourcesStudioClient from '@/components/dashboards/tutor/TutorResourcesStudioClient';

export const dynamic = 'force-dynamic';

export default async function TutorResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ tool?: string }>;
}) {
  await requireAppViewer();
  const resolvedParams = await searchParams;

  const { data: studentRows = [] } = await supabaseAdmin
    .from('student_profiles')
    .select(
      'user_id, grade_level:grade_levels(code, display_name), profile:profiles!student_profiles_user_id_fkey(full_name)',
    )
    .limit(60);

  const students = (studentRows ?? []).map((row: any) => ({
    userId: String(row.user_id),
    fullName: String(row.profile?.full_name || 'Student'),
    gradeCode: String(row.grade_level?.code || ''),
    gradeName: String(row.grade_level?.display_name || 'Scholar'),
  }));

  const initialVocab = getVocabularyWords({ page: 1, limit: 24 });
  const vocabTopics = getAllVocabularyTopics();
  const vocabDailyWord = getDailyWord();

  const roadmapTopics = getTopics({ limit: 2500 });
  const subjectNames = getAllSubjects();
  const roadmapSubjects = subjectNames.map((s) => ({
    subject: s,
    domains: getDomainsForSubject(s),
  }));

  return (
    <TutorResourcesStudioClient
      initialTool={resolvedParams.tool}
      students={students}
      vocabInitialWords={initialVocab.words}
      vocabTotalWords={initialVocab.total}
      vocabTopics={vocabTopics}
      vocabLevels={CEFR_LEVELS}
      vocabDailyWord={vocabDailyWord}
      roadmapTopics={roadmapTopics}
      roadmapSubjects={roadmapSubjects}
    />
  );
}
