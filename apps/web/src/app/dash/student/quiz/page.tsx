import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { Target, Clock } from 'lucide-react';
import { PracticeQuizClient, type QuizCard, type QuizPayload } from './PracticeQuizClient';
import { filterPublishedContentForStudentAudience } from '@/lib/dashboard/studentAudience';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type AiQuizRow = {
  id: string;
  subject: string | null;
  grade: string | null;
  content_json: QuizPayload | null;
  created_at: string;
};

export default async function QuizPage() {
  const viewer = await requireAppViewer();
  const supabase = await createClient();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);

  const studentClassIds = Array.from(
    new Set((dashboard?.enrollments ?? []).map((e) => e.classId).filter(Boolean)),
  );

  // 1. Fetch manual quizzes strictly scoped to this student's enrolled classes
  const { data: quizzes } = studentClassIds.length > 0
    ? await supabase
        .from('quizzes')
        .select('id, title, instructions, time_limit_minutes, status, created_at')
        .in('class_id', studentClassIds)
        .eq('status', 'published')
        .order('created_at', { ascending: false })
    : { data: [] };

  // 2. Fetch published AI quizzes
  const { data: aiQuizzes } = await supabaseAdmin
    .from('ai_generated_content')
    .select('id, subject, grade, content_json, created_at, content_type, task_type')
    .or('task_type.eq.GENERATE_QUIZ,content_type.eq.quiz,task_type.eq.quiz')
    .eq('status', 'PUBLISHED')
    .order('created_at', { ascending: false });

  // Map AI quizzes to a common format
  const filteredAiQuizzes = filterPublishedContentForStudentAudience<AiQuizRow>(
    (aiQuizzes ?? []) as AiQuizRow[],
    {
    gradeLevelName: dashboard?.profile.gradeLevelName ?? '',
    gradeLevelCode: dashboard?.profile.gradeLevelCode ?? '',
    subjectNames: dashboard?.enrollments.map((entry) => entry.subjectName) ?? [],
    },
  );

  const normalizedAiQuizzes: QuizCard[] = filteredAiQuizzes
    .filter((q): q is AiQuizRow & { content_json: QuizPayload } => {
      const payload = q.content_json;
      return Boolean(payload && Array.isArray(payload.questions) && typeof payload.title === 'string');
    })
    .map((q) => ({
      id: q.id,
      title: q.content_json.title || 'Practice Challenge',
      instructions: q.content_json.description || 'Master this topic and test your knowledge.',
      data: q.content_json,
    }));

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-16">
      <div className="border-[3px] sm:border-[4px] border-dark rounded-[24px] bg-white shadow-[8px_8px_0px_#060E1C] overflow-hidden">
        <div className="p-5 sm:p-7 border-b-[3px] sm:border-b-[4px] border-dark bg-purple-100">
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-dark flex items-center gap-3">
            <Target className="h-7 w-7 sm:h-9 sm:w-9 shrink-0" /> Study Hub
          </h1>
          <p className="mt-2 text-xs sm:text-sm font-bold text-dark/70 max-w-xl">
            Tutor-assigned challenges and practice quizzes.
          </p>
        </div>
      </div>

      <PracticeQuizClient
        aiQuizzes={normalizedAiQuizzes}
        studentGradeCode={dashboard?.profile.gradeLevelCode || 'grade_1'}
        studentGradeName={dashboard?.profile.gradeLevelName || 'Grade 1'}
      />

      <section className="grid gap-6 md:grid-cols-2">
        {quizzes && quizzes.length > 0 ? (
          quizzes.map((quiz) => (
            <div key={quiz.id} className="rounded-[28px] border-[4px] border-dark bg-white p-6 shadow-[10px_10px_0px_#060E1C] overflow-hidden flex flex-col transition-all hover:-translate-y-1 hover:shadow-[12px_12px_0px_#060E1C]">
              <h2 className="text-2xl font-black text-dark tracking-tight">{quiz.title}</h2>
              <p className="mt-3 text-sm font-bold text-dark/70 leading-relaxed flex-1">{quiz.instructions || 'No special instructions.'}</p>
              <div className="mt-6 flex items-center justify-between gap-4 border-t-[3px] border-dark/10 pt-6">
                <span className="inline-flex items-center gap-2 rounded-xl border-[2px] border-dark bg-amber-100 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-dark shadow-[2px_2px_0px_#060E1C]">
                  <Clock className="h-4 w-4" />
                  {quiz.time_limit_minutes ? `${quiz.time_limit_minutes} Mins` : 'No Time Limit'}
                </span>
                <span className="inline-flex items-center gap-2 bg-blue-100 border-[3px] border-dark text-dark font-black rounded-xl shadow-[2px_2px_0px_#060E1C] px-4 py-2.5 text-[10px] uppercase tracking-widest">
                  Tutor-Administered
                </span>
              </div>
            </div>
          ))
        ) : null}
      </section>
    </div>
  );
}
