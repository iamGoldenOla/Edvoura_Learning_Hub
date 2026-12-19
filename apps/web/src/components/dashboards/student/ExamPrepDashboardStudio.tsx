'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookMarked,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Cog,
  FileText,
  Network,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  Users,
  Video,
  Volume2,
} from 'lucide-react';
import type { StudentDashboardData } from '@/lib/app-context';
import { PodClassroom3D } from '@/components/dashboards/student/PodClassroom3D';
import { NoticeBoardCarousel } from '@/components/dashboards/student/NoticeBoardCarousel';
import StudentLiveContentPanel from '@/components/dashboards/StudentLiveContentPanel';
import { speakGuidanceText } from '@/lib/voice/speak';

const EXAM_TRACKS = [
  { id: 'WAEC', label: 'WAEC SSCE', focus: 'Theory + Objective Past Papers & Marking Schemes' },
  { id: 'JAMB', label: 'JAMB UTME', focus: 'Speed CBT 4-Subject Drills & Accuracy Sprints' },
  { id: 'IGCSE', label: 'Cambridge IGCSE', focus: 'Structured Reasoning & Extended Paper Prep' },
  { id: 'NECO', label: 'NECO', focus: 'Core Syllabus Mastery & Past-Question Review' },
  { id: 'SAT', label: 'Digital SAT', focus: 'Adaptive Reading, Writing & Quantitative Math' },
  { id: 'TOEFL', label: 'TOEFL / IELTS', focus: 'Academic Reading, Essay Structure & Lexicon' },
] as const;

export function ExamPrepDashboardStudio({
  dashboard,
  readOnlyPreview = false,
}: {
  dashboard: StudentDashboardData;
  readOnlyPreview?: boolean;
}) {
  const firstName =
    dashboard.firstName || dashboard.profile.fullName?.split(' ')[0] || 'Scholar';
  const initialTrack =
    EXAM_TRACKS.find(
      (t) => t.id.toLowerCase() === (dashboard.activePod?.examTrack || '').toLowerCase()
    )?.id ?? 'WAEC';

  const [selectedExam, setSelectedExam] = useState<string>(initialTrack);
  const [learningMode, setLearningMode] = useState<'1on1' | 'pod'>('pod');
  const [liveSkillPoints, setLiveSkillPoints] = useState<number>(dashboard.skillPoints ?? 0);

  const activeExamMeta = EXAM_TRACKS.find((t) => t.id === selectedExam) ?? EXAM_TRACKS[0];
  const nextLesson = [...dashboard.upcomingLessons].sort(
    (a, b) => new Date(a.scheduledStartAt).getTime() - new Date(b.scheduledStartAt).getTime()
  )[0];

  const pendingAssignments = dashboard.assignments.filter((a) => {
    const s = (a.submissionStatus ?? '').toLowerCase();
    return !s || s === 'draft' || s === 'submitted' || s === 'late';
  });
  const gradedCount = dashboard.assignments.filter((a) =>
    ['graded', 'returned'].includes((a.submissionStatus ?? '').toLowerCase())
  ).length;

  const totalTasks = dashboard.stats.pendingAssignments + gradedCount;
  const progressPct = totalTasks > 0 ? Math.round((gradedCount / totalTasks) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-[1680px] space-y-6 pb-16">
      {/* Focused Exam Prep Command Header */}
      <section className="rounded-[28px] border-[3px] border-dark bg-gradient-to-r from-[#0A1628] via-[#172554] to-[#0F172A] text-white p-6 sm:p-8 shadow-[6px_6px_0px_#F5C518] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] text-dark px-3 py-1 text-[11px] font-black uppercase tracking-wider">
                <Target className="w-3.5 h-3.5" /> Exam Prep Pod · {activeExamMeta.label}
              </span>
              <span className="rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-extrabold text-sky-200">
                ⚡ {liveSkillPoints.toLocaleString()} SP · 🔥 {dashboard.dailyStreak ?? 1}d streak
              </span>
            </div>
            <h1 className="font-heading text-2xl sm:text-4xl font-black tracking-tight">
              {firstName}&apos;s Exam Mastery Center
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-200 max-w-2xl">
              {activeExamMeta.focus}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/dash/student/podcast"
              className="inline-flex items-center gap-2 rounded-xl border-[2.5px] border-dark bg-sky-200 hover:bg-sky-300 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#000]"
            >
              Join Live Podcast Class
            </Link>
            <Link
              href="/dash/student/practice"
              className="inline-flex items-center gap-2 rounded-xl border-[2.5px] border-dark bg-white hover:bg-slate-100 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#000]"
            >
              <Sparkles className="w-4 h-4" /> Edina Practice Mode
            </Link>
            <Link
              href="/dash/student/exam-prep"
              className="inline-flex items-center gap-2 rounded-xl border-[2.5px] border-dark bg-[#F5C518] hover:bg-yellow-300 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#000]"
            >
              <Clock3 className="w-4 h-4" /> Start Timed Mock
            </Link>
            <Link
              href="/dash/student/past-questions"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-white/30 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white"
            >
              <FileText className="w-4 h-4" /> Past Questions
            </Link>
            <Link
              href="/dash/student/correction-pod"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-sky-300/40 bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white"
            >
              <Users className="w-4 h-4" /> 3D Correction Pod
            </Link>
          </div>
        </div>

        {/* Target Exam Track Switcher Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/15">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-300 mr-1">
            Target Exam:
          </span>
          {EXAM_TRACKS.map((exam) => (
            <button
              key={exam.id}
              type="button"
              onClick={() => setSelectedExam(exam.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer transition-all ${
                selectedExam === exam.id
                  ? 'bg-white text-dark border-white shadow'
                  : 'bg-white/5 text-slate-200 border-white/20 hover:bg-white/15'
              }`}
            >
              {exam.id}
            </button>
          ))}
        </div>
      </section>

      {/* Mode Switch + Quick Links */}
      <section className="rounded-2xl border-[3px] border-dark bg-white px-4 py-3 shadow-[5px_5px_0px_#060E1C] flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setLearningMode('pod')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${
              learningMode === 'pod' ? 'bg-navy text-yellow' : 'text-slate-600'
            }`}
          >
            Peer Exam Pod
          </button>
          <button
            type="button"
            onClick={() => setLearningMode('1on1')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${
              learningMode === '1on1' ? 'bg-navy text-yellow' : 'text-slate-600'
            }`}
          >
            1-on-1 Coaching
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <Link href="/dash/student/assignments" className="px-3 py-1.5 rounded-lg bg-yellow text-dark border border-dark">
            Submit Drill ({pendingAssignments.length})
          </Link>
          <Link href="/dash/student/quiz" className="px-3 py-1.5 rounded-lg bg-sky-100 text-sky-950 border border-sky-200">
            AI Study Hub
          </Link>
          <Link href="/dash/student/3d-lab" className="px-3 py-1.5 rounded-lg bg-purple-100 text-purple-950 border border-purple-200">
            3D &amp; VR Lab
          </Link>
        </div>
      </section>

      {/* 3D Exam Study Pod + Notice Board */}
      <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_268px] gap-4 items-stretch">
        <PodClassroom3D
          podId={dashboard.activePod?.id || `exam-${selectedExam.toLowerCase()}`}
          podName={dashboard.activePod?.name || `${selectedExam} Study Pod`}
          gradeLabel={`${activeExamMeta.label} Preparation`}
          studentUserId={dashboard.profile.userId}
          studentName={dashboard.profile.fullName || firstName}
          studentAvatarSrc={
            ((dashboard.profile.avatarPath?.startsWith('http') ||
              dashboard.profile.avatarPath?.startsWith('/'))
              ? dashboard.profile.avatarPath
              : undefined) ||
            (dashboard.avatarConfig as { portraitSrc?: string } | null)?.portraitSrc
          }
          progressPercent={progressPct}
          pendingTasks={dashboard.stats.pendingAssignments}
          completedTasks={gradedCount}
          skillPoints={liveSkillPoints}
          mode={learningMode}
          members={(dashboard.podMembers ?? []).map((m) => ({
            userId: m.userId,
            fullName: m.fullName,
            pointsContributed: m.pointsContributed,
            shirtColor: m.avatarConfig?.shirtColor,
            hairColor: m.avatarConfig?.hairColor,
            portraitSrc: (m.avatarConfig as { portraitSrc?: string } | null)?.portraitSrc,
          }))}
          topLeaderboardPod={dashboard.podLeaderboard?.[0] ?? null}
          onSkillPointsChange={readOnlyPreview ? undefined : setLiveSkillPoints}
          readOnly={readOnlyPreview}
        />

        <NoticeBoardCarousel
          nextLessonTitle={nextLesson?.title || `${selectedExam} Live Coaching`}
          nextLessonSubject={nextLesson?.subjectName || 'Past Paper Walkthrough'}
          nextLessonTutor={nextLesson?.tutorName || 'Edvoura Exam Faculty'}
          nextLessonId={nextLesson?.id}
          pendingTaskCount={dashboard.stats.pendingAssignments}
          activePodName={`${selectedExam} Pod`}
          skillPoints={liveSkillPoints}
          podLeaderboard={dashboard.podLeaderboard ?? []}
        />
      </section>

      {/* 4 Readiness Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiBox label="Mock Drills Graded" value={String(gradedCount)} icon={CheckCircle2} color="bg-emerald-100" />
        <KpiBox label="Pending Work" value={String(pendingAssignments.length)} icon={ClipboardCheck} color="bg-blue-100" />
        <KpiBox
          label="Average Score"
          value={dashboard.stats.averageScore ? `${Number(dashboard.stats.averageScore).toFixed(0)}%` : '--'}
          icon={TrendingUp}
          color="bg-rose-100"
        />
        <KpiBox
          label="Attendance Rate"
          value={dashboard.stats.attendanceRate ? `${Number(dashboard.stats.attendanceRate).toFixed(0)}%` : '--'}
          icon={Award}
          color="bg-amber-100"
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 space-y-6">
          <section className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <h2 className="text-xl font-black text-dark flex items-center gap-2">
              <Video className="w-5 h-5 text-rose-600" /> Live From Your Exam Tutor
            </h2>
            <StudentLiveContentPanel
              studentUserId={dashboard.profile.userId}
              gradeLevelCode={dashboard.profile.gradeLevelCode}
            />
          </section>

          <section className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-black text-dark">Pending Exam Assignments &amp; Uploads</h2>
              <Link
                href="/dash/student/assignments"
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-yellow px-3 py-1.5 text-xs font-black text-dark"
              >
                <Upload className="w-3.5 h-3.5" /> Open Upload Center
              </Link>
            </div>
            {pendingAssignments.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {pendingAssignments.slice(0, 4).map((a) => (
                  <div key={a.id} className="rounded-2xl border-2 border-dark bg-off-white p-4 space-y-2">
                    <span className="text-[10px] font-black uppercase text-blue-700">{a.subjectName}</span>
                    <p className="text-base font-black text-dark">{a.title}</p>
                    <Link
                      href="/dash/student/assignments"
                      className="inline-flex items-center gap-1 text-xs font-black text-dark underline"
                    >
                      Submit &amp; Auto-Grade →
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-dark/25 p-6 text-sm font-semibold text-slate-500">
                No pending tutor mock tasks yet. You can still upload any past-paper solution in the Upload Center for instant AI grading.
              </div>
            )}
          </section>
        </div>

        <aside className="xl:col-span-4 space-y-6">
          <section className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-3">
            <h2 className="text-lg font-black text-dark flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" /> Exam Study Studios
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              <StudioTile href="/dash/student/exam-prep" label="Timed CBT" icon={Target} bg="bg-rose-100" />
              <StudioTile href="/dash/student/past-questions" label="Past Papers" icon={FileText} bg="bg-indigo-100" />
              <StudioTile href="/dash/student/vocabulary" label="Word Atlas" icon={BookMarked} bg="bg-pink-100" />
              <StudioTile href="/dash/student/math-studio" label="Math Studio" icon={Calculator} bg="bg-yellow" />
              <StudioTile href="/dash/student/anatomy-lab" label="STEM Lab" icon={Cog} bg="bg-cyan-100" />
              <StudioTile href="/dash/student/roadmap" label="Roadmap" icon={Network} bg="bg-emerald-100" />
            </div>
          </section>

          <section className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-black text-dark flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" /> Exam Readiness Meter
              </h2>
              {dashboard.progress.length > 0 && (
                <span className="rounded-full bg-emerald-100 border border-emerald-400 px-2.5 py-0.5 text-[10px] font-black text-emerald-900">
                  {Math.round(
                    dashboard.progress.reduce(
                      (s, p) => s + (Number.parseFloat(p.averageScore ?? '0') || 0),
                      0
                    ) / dashboard.progress.length
                  )}
                  % Overall
                </span>
              )}
            </div>

            {dashboard.progress.length > 0 ? (
              <div className="space-y-3">
                {dashboard.progress.slice(0, 5).map((p) => {
                  const val = Math.max(5, Math.min(100, Number.parseFloat(p.averageScore ?? '0') || 0));
                  const barTone =
                    val >= 75 ? 'bg-emerald-400' : val >= 55 ? 'bg-amber-400' : 'bg-rose-400';
                  const statusTag =
                    val >= 75 ? 'Exam Ready' : val >= 55 ? 'Building' : 'Focus Topic';
                  return (
                    <div key={p.id} className="space-y-1">
                      <div className="flex justify-between items-center text-xs font-black text-dark gap-2">
                        <span className="truncate">{p.subjectName || 'Subject'}</span>
                        <span className="shrink-0">
                          {val}% · <span className="text-[10px] text-slate-500">{statusTag}</span>
                        </span>
                      </div>
                      <div className="h-3 rounded-full border-2 border-dark bg-slate-100 overflow-hidden">
                        <div className={`h-full ${barTone} transition-all`} style={{ width: `${val}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs font-semibold text-slate-500 italic">
                Complete a Timed CBT mock or submit practice work to light up your live subject readiness bars.
              </p>
            )}

            {(() => {
              const weakest = [...dashboard.progress].sort(
                (a, b) =>
                  (Number.parseFloat(a.averageScore ?? '100') || 0) -
                  (Number.parseFloat(b.averageScore ?? '100') || 0)
              )[0];
              const targetTopic = weakest?.subjectName
                ? `${selectedExam} ${weakest.subjectName} key mistakes review`
                : `${selectedExam} common exam traps and strategy`;
              return (
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <Link
                    href={`/dash/student/virtual-class?topic=${encodeURIComponent(targetTopic)}&subject=${encodeURIComponent(weakest?.subjectName || selectedExam)}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-dark bg-yellow hover:bg-yellow/90 px-3.5 py-2.5 text-xs font-black text-dark"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Review Weak Topics with Tutor Edina →
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      speakGuidanceText(
                        `Hello ${firstName}! Let us target ${targetTopic}. Click into Tutor Edina's Virtual Classroom whenever you are ready for a step-by-step walkthrough.`
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dark/25 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-[11px] font-black text-dark cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Hear Exam Strategy Tip
                  </button>
                </div>
              );
            })()}
          </section>
        </aside>
      </div>
    </div>
  );
}

function KpiBox({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}) {
  return (
    <div className={`rounded-2xl border-[3px] border-dark ${color} p-4 shadow-[4px_4px_0px_#060E1C]`}>
      <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-dark/70">
        <span>{label}</span>
        <Icon className="w-4 h-4 text-dark/60" />
      </div>
      <p className="mt-2 text-2xl sm:text-3xl font-black text-dark">{value}</p>
    </div>
  );
}

function StudioTile({
  href,
  label,
  icon: Icon,
  bg,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  bg: string;
}) {
  return (
    <Link
      href={href}
      className={`rounded-2xl border-2 border-dark ${bg} p-3.5 text-center flex flex-col items-center gap-1.5 shadow-[3px_3px_0px_#060E1C] hover:translate-y-[-1px] transition-all`}
    >
      <Icon className="w-5 h-5 text-dark" />
      <span className="text-[11px] font-black text-dark">{label}</span>
    </Link>
  );
}
