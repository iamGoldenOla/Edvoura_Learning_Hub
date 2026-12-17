import Link from 'next/link';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import StudentQuizBankWorkspace from '@/app/dash/student/quiz-bank/StudentQuizBankWorkspace';
import { GradeAccessRestricted } from '@/components/dashboards/GradeAccessRestricted';
import { getStudentDashboardData, gradeBandCodeToUiBand, requireAppViewer } from '@/lib/app-context';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function MockExamsPage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);
  const uiBand = gradeBandCodeToUiBand(
    viewer.currentUser.learnerProfile?.gradeBandCode ?? dashboard?.profile.gradeBandCode ?? null,
  );

  if (
    viewer.currentUser.primaryRole === 'student' &&
    uiBand !== '7-12' &&
    dashboard?.learnerTrack !== 'exam_pod'
  ) {
    return (
      <GradeAccessRestricted
        title="Mock Exams Restricted"
        message="Simulated CBT Mock Exams are unlocked for Grades 7–12 and Exam Prep learners only."
        enrolledGradeName={viewer.currentUser.learnerProfile?.gradeLevelName ?? dashboard?.profile.gradeLevelName}
      />
    );
  }

  return (
    <div className="space-y-6 w-full max-w-[1440px] mx-auto pb-16">
      <section className="rounded-[24px] border-[3px] border-dark bg-white p-5 sm:p-7 shadow-[6px_6px_0px_#060E1C] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-lg border-[2px] border-dark bg-yellow px-3 py-1 text-[10px] font-black uppercase tracking-widest text-dark">
            <ShieldCheck className="h-3.5 w-3.5" /> Simulated CBT Mock Exams
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-dark">
            Exam Readiness &amp; Practice Runner
          </h1>
          <p className="text-xs sm:text-sm font-bold text-dark/65">
            Run curriculum-aligned CBT mock drills tailored to {dashboard?.profile.gradeLevelName ?? 'your enrolled grade'}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/dash/student/exam-prep"
            className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-off-white px-4 py-2 text-xs font-black uppercase text-dark hover:bg-slate-100"
          >
            Exam Center
          </Link>
          <Link
            href="/dash/student"
            className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-yellow px-4 py-2 text-xs font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
          </Link>
        </div>
      </section>

      <StudentQuizBankWorkspace
        initialRegion="NG"
        studentGradeName={dashboard?.profile.gradeLevelName ?? 'Grade 10'}
        studentGradeCode={dashboard?.profile.gradeLevelCode ?? 'grade_10'}
        studentId={viewer.currentUser.userId}
      />
    </div>
  );
}
