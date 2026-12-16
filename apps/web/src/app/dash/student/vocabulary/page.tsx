import { Metadata } from 'next';
import Link from 'next/link';
import { Sparkles, ArrowLeft, Gamepad2 } from 'lucide-react';
import { VocabularyAtlasExplorer } from '@/components/curriculum/VocabularyAtlasExplorer';
import {
  getVocabularyWords,
  getAllVocabularyTopics,
  CEFR_LEVELS,
  getDailyWord,
} from '@/lib/curriculum/vocabulary/vocabularyEngine';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export const metadata: Metadata = {
  title: 'Visual Vocabulary Atlas | Student Hub',
  description: 'Explore illustrated vocabulary words with UK/US audio and teacher-unlocked word packs.',
};

export const dynamic = 'force-dynamic';

function starterLevelsForGrade(gradeNumber: number): string[] {
  if (gradeNumber <= 3) return ['A1'];
  if (gradeNumber <= 6) return ['A1', 'A2'];
  return ['A1', 'A2', 'B1', 'B2'];
}

export default async function StudentVocabularyPage() {
  const viewer = await getAppViewer();
  const role = viewer?.currentUser.primaryRole ?? 'student';
  const studentUserId = viewer?.currentUser.userId ?? '';

  let gradeCode = 'grade_1';
  if (studentUserId && role === 'student') {
    const { data: sp } = await supabaseAdmin
      .from('student_profiles')
      .select('grade_levels(code)')
      .eq('user_id', studentUserId)
      .maybeSingle();
    const gl = sp?.grade_levels as { code?: string } | Array<{ code?: string }> | null | undefined;
    const fetchedCode = Array.isArray(gl) ? gl[0]?.code : gl?.code;
    if (fetchedCode) gradeCode = fetchedCode;
  }
  const parsedGrade = Number(gradeCode.replace(/\D/g, '')) || 1;

  const unlockedLevelSet = new Set<string>(
    role === 'tutor' || role === 'admin' || role === 'super_admin'
      ? CEFR_LEVELS
      : starterLevelsForGrade(parsedGrade),
  );
  const unlockedTopicSet = new Set<string>();

  if (studentUserId && role === 'student') {
    const { data: unlockRows = [] } = await supabaseAdmin
      .from('ai_generated_content')
      .select('grade, content_json')
      .eq('skill_type', 'LexiCore Unlock')
      .eq('status', 'PUBLISHED')
      .limit(50);

    for (const row of unlockRows ?? []) {
      const cj = (row.content_json ?? {}) as Record<string, unknown>;
      const scope = String(cj.target_scope ?? 'all_class');
      const targetIds = Array.isArray(cj.target_student_ids) ? cj.target_student_ids : [];
      const rowGrade = String(row.grade ?? '').toLowerCase();
      const matchesGrade = !rowGrade || rowGrade === gradeCode.toLowerCase();
      const matchesStudent = scope === 'one_on_one' ? targetIds.includes(studentUserId) : matchesGrade;

      if (matchesStudent) {
        const unlockedCefr = String(cj.unlocked_cefr ?? '').toUpperCase().trim();
        if (unlockedCefr === 'ALL') {
          CEFR_LEVELS.forEach((l) => unlockedLevelSet.add(l));
        } else if (CEFR_LEVELS.includes(unlockedCefr)) {
          unlockedLevelSet.add(unlockedCefr);
        }
        const unlockedTopic = String(cj.unlocked_topic ?? '').trim();
        if (unlockedTopic && unlockedTopic.toLowerCase() !== 'all') {
          unlockedTopicSet.add(unlockedTopic);
        }
      }
    }
  }

  const unlockedLevels = Array.from(unlockedLevelSet);
  const unlockedTopics = Array.from(unlockedTopicSet);
  const initialCefr =
    unlockedLevels.length === CEFR_LEVELS.length ? 'all' : unlockedLevels[0] ?? 'A1';

  const initialData = getVocabularyWords({ cefr: initialCefr, page: 1, limit: 24 });
  const topics = getAllVocabularyTopics();
  const dailyWord = getDailyWord();

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="bg-navy border-4 border-dark rounded-[28px] p-6 sm:p-8 text-white shadow-[8px_8px_0px_#060E1C] relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <Link
              href="/dash/student"
              className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-yellow hover:underline mb-3"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Student Dashboard
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow rounded-xl border-2 border-dark flex items-center justify-center shrink-0 shadow-[2px_2px_0px_#FFFFFF]">
                <Sparkles className="w-5 h-5 text-dark" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-heading font-black text-white">
                  LexiCore™ Word &amp; Audio Atlas
                </h1>
                <p className="text-xs sm:text-sm font-bold text-white/75">
                  Unlocked Levels: {unlockedLevels.join(', ')} · Illustrated flashcards, British &amp; American pronunciation, and tutor-unlocked word packs.
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/dash/student/spelling-bee"
            className="bg-yellow text-dark border-3 border-dark font-heading font-black px-5 py-3 rounded-xl text-xs uppercase tracking-wider shadow-[3px_3px_0px_#FFFFFF] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all flex items-center gap-2 shrink-0"
          >
            <Gamepad2 className="w-4 h-4" /> Play Spelling Bee
          </Link>
        </div>
      </div>

      {/* Explorer Component */}
      <div className="bg-white border-4 border-dark rounded-[28px] p-6 sm:p-8 shadow-[8px_8px_0px_#060E1C]">
        <VocabularyAtlasExplorer
          initialWords={initialData.words}
          totalWords={initialData.total}
          topics={topics}
          levels={CEFR_LEVELS}
          dailyWord={dailyWord}
          unlockedLevels={unlockedLevels}
          unlockedTopics={unlockedTopics}
        />
      </div>
    </div>
  );
}
