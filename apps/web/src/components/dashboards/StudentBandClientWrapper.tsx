'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Compass, Cog, Network, BookOpen, CheckCircle2, Clock3, Target, TrendingUp, Video, Sparkles, PlayCircle, Star, Flame, ArrowRight, Gamepad2, FileText, Zap, BookMarked, Tv, Folder, CircleDot, Globe, Award, UserCheck, Glasses, Users, Upload, Volume2 } from 'lucide-react';
import { getGradeBand, getGradeTheme } from '@/lib/school/gradeTheme';
import { speakGuidanceText } from '@/lib/voice/speak';

import { useBand } from './BandContext';
import DashboardFeedWidget from './DashboardFeedWidget';
import StudentLiveContentPanel from './StudentLiveContentPanel';
import type { BillingSummary, StudentDashboardData } from '@/lib/app-context';
import { getClassFormatMeta, type ClassFormatPreference } from '@/lib/school/classFormat';
import { getFeedRulesForRole } from '@/lib/dashboard/feedRules';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';
import { SecurityPassCard } from '@/components/ui/SecurityPassCard';
import { CelebrationBanner } from '@/components/ui/CelebrationBanner';
import { EdvouraCelebrationModal } from '@/components/dashboards/shared/EdvouraCelebrationModal';
import { StudentSkillHeatmap } from '@/components/dashboards/student/StudentSkillHeatmap';
import { EdvouraOfflineBackpack } from '@/components/offline/EdvouraOfflineBackpack';
import { ClassroomDoorReveal } from '@/components/dashboards/student/ClassroomDoorReveal';
import { PodClassroom3D } from '@/components/dashboards/student/PodClassroom3D';
import { NoticeBoardCarousel } from '@/components/dashboards/student/NoticeBoardCarousel';
import { AdultDashboardStudio } from '@/components/dashboards/student/AdultDashboardStudio';
import { ExamPrepDashboardStudio } from '@/components/dashboards/student/ExamPrepDashboardStudio';

const bandCopy = {
  '1-3': {
    label: 'Explorer Mode',
    subtitle: 'Simple daily learning steps.',
  },
  '4-6': {
    label: 'Mission Mode',
    subtitle: 'Focus on lessons, tasks, and steady progress.',
  },
  '7-12': {
    label: 'Performance Mode',
    subtitle: 'Stay organized and exam-ready with clear priorities.',
  },
} as const;

const formatPercent = (value: string | null) => {
  if (!value) return '--';
  return `${Number(value).toFixed(0)}%`;
};

const CURRENCY_LOCALES: Record<string, string> = {
  USD: 'en-US',
  GBP: 'en-GB',
  EUR: 'en-IE',
  CAD: 'en-CA',
  AUD: 'en-AU',
  NGN: 'en-NG',
};

const formatMoney = (amountMinor: number | null, currencyCode: string | null) => {
  if (amountMinor === null || !currencyCode) return 'Not set';
  const upper = currencyCode.toUpperCase();
  const locale = CURRENCY_LOCALES[upper] || 'en-US';

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: upper,
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
};

const formatDateTime = (value: string | null) => {
  if (!value) return 'TBD';
  return new Date(value).toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const formatDate = (value: string | null) => {
  if (!value) return 'No due date';
  return new Date(value).toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

const countdownText = (startAt: string) => {
  const diffMs = new Date(startAt).getTime() - Date.now();

  if (diffMs <= 0) return 'Live now';

  const minutes = Math.floor(diffMs / (1000 * 60));
  if (minutes < 60) return `${minutes}m to start`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m to start`;
};

const isPendingAssignment = (status: string | null) => {
  const normalized = (status ?? '').toLowerCase();
  return !normalized || normalized === 'draft' || normalized === 'submitted' || normalized === 'late';
};

export default function StudentBandClientWrapper({
  dashboard,
  billingSummary,
  feedCounts = {},
  classFormat = 'both',
  readOnlyPreview = false,
}: {
  dashboard: StudentDashboardData;
  billingSummary: BillingSummary;
  feedCounts?: Record<string, number>;
  classFormat?: ClassFormatPreference;
  readOnlyPreview?: boolean;
}) {
  const { band: previewBand } = useBand();
  const band = readOnlyPreview ? previewBand : getGradeBand(dashboard.profile.gradeLevelCode);
  const copy = bandCopy[band];
  const classFormatMeta = getClassFormatMeta(classFormat);

  const nextLesson = [...dashboard.upcomingLessons].sort(
    (left, right) => new Date(left.scheduledStartAt).getTime() - new Date(right.scheduledStartAt).getTime(),
  )[0];

  const pendingAssignments = dashboard.assignments
    .filter((assignment) => isPendingAssignment(assignment.submissionStatus))
    .sort((left, right) => {
      if (!left.dueAt) return 1;
      if (!right.dueAt) return -1;
      return new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime();
    })
    .slice(0, 5);
  const featuredAssignments = (
    pendingAssignments.length > 0 ? pendingAssignments : dashboard.assignments
  ).slice(0, 2);

  const progressRows = dashboard.progress.slice(0, 4).map((entry) => ({
    id: entry.id,
    subject: entry.subjectName ?? 'General',
    value: Number(entry.averageScore ?? 0),
  }));

  const planName = billingSummary.subscription?.planName ?? billingSummary.plans[0]?.name ?? 'Not set';
  const planAmount = formatMoney(
    billingSummary.subscription?.planAmountMinor ?? billingSummary.plans[0]?.amountMinor ?? null,
    billingSummary.subscription?.planCurrencyCode ?? billingSummary.plans[0]?.currencyCode ?? null,
  );
  const studentFeedLanes = getFeedRulesForRole('student').map((rule) => ({
    ...rule,
    count: feedCounts[rule.feedKey] ?? 0,
  }));

  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [activePdfTitle, setActivePdfTitle] = useState<string>('');
  const [learningMode, setLearningMode] = useState<'1on1' | 'pod'>(
    classFormat === '1_on_1' ? '1on1' : 'pod'
  );
  const [liveSkillPoints, setLiveSkillPoints] = useState<number>(
    dashboard.skillPoints ?? dashboard.stats.completedAssignments * 50
  );

  const [showMoreExplorer, setShowMoreExplorer] = useState(false);
  const [showGrade13Celebration, setShowGrade13Celebration] = useState(false);

  const gradeTheme = getGradeTheme(dashboard.profile.gradeLevelCode);
  const backpackGradeSlug = `grade-${gradeTheme.gradeNumber}`;
  const totalTasks = Math.max(1, dashboard.stats.pendingAssignments + dashboard.stats.completedAssignments);
  const doneTasks = dashboard.stats.completedAssignments;
  const podProgressPercent = Math.round((doneTasks / totalTasks) * 100);
  const podId = dashboard.activePod?.id || `grade-${dashboard.profile.gradeLevelCode}`;
  const podName = dashboard.activePod?.name || gradeTheme.podDefaultName;
  const firstName = dashboard.firstName || dashboard.profile.fullName?.split(' ')[0] || 'Scholar';

  const renderBandDashboard = () => {
    if (band === '1-3') {
    const stars = dashboard.stats.completedAssignments * 8;
    const streak = dashboard.dailyStreak ?? dashboard.progress.length;
    const goalTarget = 3;
    const completedMissions = Math.min(goalTarget, Math.max(0, dashboard.stats.completedAssignments));
    const goalPercent = Math.round((completedMissions / goalTarget) * 100);

    return (
      <div className="space-y-6 sm:space-y-8 pb-12 animate-in fade-in duration-700 w-full min-w-0">
        {/* 🎂 AUTOMATED BIRTHDAY & WEDDING ANNIVERSARY CELEBRATION BANNER */}
        <CelebrationBanner
          userName={dashboard.profile.fullName?.split(' ')[0] || 'Explorer'}
          userRole="student"
          dateOfBirth={dashboard.profile.dateOfBirth}
        />

        {/* Unique Grade 1, 2, or 3 Explorer House Header (Calm & Audio-Assisted for Ages 6-8) */}
        <header className={`bg-gradient-to-br ${gradeTheme.bannerGradient} text-white border-[3px] sm:border-[4px] border-dark rounded-[24px] sm:rounded-[36px] p-5 sm:p-8 shadow-[6px_6px_0px_#060E1C] flex flex-col md:flex-row items-center justify-between gap-6 w-full min-w-0`}>
          <div className="text-center md:text-left min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="rounded-full bg-white text-dark border-2 border-dark px-3 py-1 text-[11px] font-black uppercase tracking-wider">
                {gradeTheme.houseName} · {gradeTheme.label}
              </span>
              <button
                type="button"
                onClick={() =>
                  speakGuidanceText(
                    `Hello ${firstName}! Welcome to ${gradeTheme.studioTitle}. Tap Live Class to join your teacher, 3D Lab to explore planets, or Submit Assignment to turn in homework.`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-navy/90 text-yellow border-2 border-white/30 px-3 py-1 text-xs font-extrabold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Read My Screen
              </button>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-heading font-black tracking-tight leading-none break-words">
              {dashboard.profile.fullName || firstName}&apos;s Dashboard
            </h1>
            <p className="text-sm sm:text-base font-bold text-white/90 break-words">
              Hi, {firstName}! {gradeTheme.tagline}
            </p>
            <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-2">
              <Link
                href={readOnlyPreview ? '#' : '/dash/student/assignments'}
                aria-disabled={readOnlyPreview}
                className={`inline-flex items-center gap-2 rounded-2xl border-[3px] border-dark px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#060E1C] ${
                  readOnlyPreview
                    ? 'bg-white/60 text-dark/60 cursor-not-allowed'
                    : 'bg-yellow hover:bg-yellow-light text-dark'
                }`}
              >
                <Upload className="w-4 h-4" />
                {readOnlyPreview
                  ? 'Submit Assignment (Student Only)'
                  : `Submit Assignment (${pendingAssignments.length})`}
              </Link>
              <Link
                href="/dash/student/notes"
                className="inline-flex items-center gap-2 rounded-2xl border-[3px] border-dark bg-white text-dark px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#060E1C] hover:bg-slate-50"
              >
                <BookOpen className="w-4 h-4 text-blue-700" />
                Curriculum Terms 1–3
              </Link>
              <Link
                href="/dash/student/3d-lab"
                className="inline-flex items-center gap-2 rounded-2xl border-[3px] border-dark bg-white text-dark px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#060E1C] hover:bg-slate-50"
              >
                <Glasses className="w-4 h-4 text-purple-700" />
                {gradeTheme.vrWorld.label}
              </Link>
            </div>
          </div>

          <div className="flex gap-3 sm:gap-4 flex-wrap justify-center min-w-0 w-full md:w-auto">
             <div className="bg-yellow border-[3px] sm:border-[4px] border-dark rounded-[24px] p-4 sm:p-5 shadow-[4px_4px_0px_#060E1C] text-center flex-1 md:min-w-[110px]">
                <Star className="h-6 w-6 text-dark mx-auto mb-1 fill-current" />
                <p className="text-2xl sm:text-3xl font-black text-dark">{stars}</p>
                <p className="text-[9px] font-black uppercase tracking-widest text-dark/60 mt-1">Stars</p>
             </div>
             <div className="bg-white border-[3px] sm:border-[4px] border-dark rounded-[24px] p-4 sm:p-5 shadow-[4px_4px_0px_#060E1C] text-center flex-1 md:min-w-[110px]">
                <Flame className="h-6 w-6 text-orange-500 mx-auto mb-1 fill-current" />
                <p className="text-2xl sm:text-3xl font-black text-dark">{streak}</p>
                <p className="text-[9px] font-black uppercase tracking-widest text-dark/60 mt-1">Streak</p>
             </div>
          </div>
        </header>

        {/* 8 Calm, Focused Kid-Friendly Explorer Tiles for Grades 1-3 (Zero Duplicates) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <FunCard icon={Video} label="1. Live Class" href="/dash/student/live" color="bg-emerald-300" />
          <FunCard icon={Upload} label="2. Submit Work" href={readOnlyPreview ? '#' : '/dash/student/assignments'} color="bg-yellow" />
          <FunCard icon={BookOpen} label="3. Flashcards" href="/dash/student/flashcards" color="bg-indigo-300" />
          <FunCard icon={BookMarked} label="4. Word Atlas" href="/dash/student/vocabulary" color="bg-pink-300" />
          <FunCard icon={Compass} label="5. Math Studio" href="/dash/student/math-studio" color="bg-amber-200" />
          <FunCard icon={Cog} label="6. STEM Lab" href="/dash/student/anatomy-lab" color="bg-cyan-300" />
          <FunCard icon={Glasses} label="7. 3D & VR Lab" href="/dash/student/3d-lab" color="bg-purple-300" />
          <FunCard icon={Gamepad2} label="8. Play Zone" href="/dash/student/games" color="bg-sky-300" />
        </div>

        {/* Daily Learning Goal Progress Bar */}
        <div className="rounded-[24px] border-[3px] border-dark bg-purple-100 p-5 shadow-[6px_6px_0px_#060E1C] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-dark" />
              <h3 className="text-base font-black text-dark uppercase tracking-tight">Today&apos;s Daily XP Goal</h3>
              <span className="px-2 py-0.5 bg-yellow text-dark border border-dark rounded-md text-[9px] font-black uppercase tracking-wider shadow-[1px_1px_0px_#060E1C]">
                Active Target
              </span>
            </div>
            <p className="text-xs font-bold text-dark/70">Complete {goalTarget} daily learning missions or quizzes to keep your streak glowing!</p>
          </div>
          <div className="w-full sm:w-64 space-y-1.5 shrink-0">
            <div className="flex justify-between items-center text-xs font-black text-dark">
              <span>Goal Progress</span>
              <span>{completedMissions} / {goalTarget} Missions</span>
            </div>
            <div className="h-4 w-full rounded-full border-[2.5px] border-dark bg-white overflow-hidden shadow-[inset_2px_2px_0px_rgba(0,0,0,0.1)]">
              <div className="h-full bg-emerald-400 border-r-[2px] border-dark transition-all duration-500" style={{ width: `${Math.max(6, goalPercent)}%` }} />
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowGrade13Celebration(true)}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-dark bg-yellow hover:bg-yellow/90 px-3 py-1 text-[10px] font-black text-dark cursor-pointer"
              >
                <Star className="w-3 h-3 fill-current" /> Celebrate My Stars
              </button>
              <Link
                href="/dash/student/garden"
                className="text-[10px] font-black text-emerald-900 underline"
              >
                Magic Garden →
              </Link>
            </div>
          </div>
        </div>

        <EdvouraCelebrationModal
          open={showGrade13Celebration}
          onClose={() => setShowGrade13Celebration(false)}
          studentName={firstName}
          headline={completedMissions > 0 ? `Amazing Work, ${firstName}!` : `Ready to Earn Stars, ${firstName}!`}
          praiseMessage={
            completedMissions > 0
              ? `You completed ${completedMissions} mission${completedMissions === 1 ? '' : 's'} and collected ${Math.max(10, stars)} stars for your Magic Garden!`
              : `Finish your first reading drill or homework task today to unlock your Star Seed sticker in Magic Garden!`
          }
          starsAwarded={Math.max(10, stars)}
          unlockedSticker={completedMissions > 0 ? 'Golden Sunbeam Seed' : 'Starter Garden Seed'}
        />

        {/* 🎒 EDVOURA OFFLINE BACKPACK & SKILL HEATMAP (Expandable so Grade 1–3 home stays calm) */}
        <div className="rounded-[24px] border-[3px] border-dark bg-white p-4 shadow-[4px_4px_0px_#060E1C]">
          <button
            type="button"
            onClick={() => setShowMoreExplorer((v) => !v)}
            className="w-full flex items-center justify-between text-left font-black text-sm text-dark"
          >
            <span>🎒 Open {gradeTheme.label} Offline Backpack &amp; Subject Stars</span>
            <span className="rounded-lg bg-yellow border-2 border-dark px-3 py-1 text-xs">
              {showMoreExplorer ? 'Hide' : 'Show'}
            </span>
          </button>
          {showMoreExplorer && (
            <div className="mt-4 space-y-6">
              <EdvouraOfflineBackpack grade={backpackGradeSlug} region="NG" />
              <StudentSkillHeatmap />
            </div>
          )}
        </div>

        {/* Group School Assembly & Peer Game Rooms Banner */}
        <div className="rounded-[24px] border-[3px] border-dark bg-[#0A1628] text-white p-5 sm:p-6 shadow-[6px_6px_0px_#F5C518] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C518] px-2.5 py-0.5 text-[10px] font-black uppercase text-dark">
                <Users className="h-3 w-3" /> School Assembly &amp; Peer Games
              </span>
              <span className="text-[10px] font-bold text-sky-300 uppercase tracking-wider">
                Format: {classFormatMeta.label}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-200">
              Join weekly values &amp; soft-skills assembly, quiz competitions, and Key-Stage peer game rooms.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/dash/student/assembly"
              className="rounded-xl border-2 border-dark bg-[#F5C518] px-4 py-2 text-xs font-black uppercase text-dark hover:bg-yellow-300"
            >
              Assembly Hall
            </Link>
            <Link
              href="/dash/student/games/rooms"
              className="rounded-xl border-2 border-white/30 bg-white/10 px-4 py-2 text-xs font-black uppercase text-white hover:bg-white/20"
            >
              Peer Game Rooms
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 pt-2 sm:gap-8 lg:grid-cols-3 sm:pt-4">
           {/* Active Missions */}
           <div className="lg:col-span-2 space-y-6 min-w-0">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">Today&apos;s Missions</h2>
                <Link href="/dash/student/homework" className="text-sm font-black text-indigo-600 uppercase tracking-widest hover:underline">See All</Link>
              </div>
              
              <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
                {featuredAssignments.map((hw) => {
                  const titleLower = hw.title.toLowerCase();
                  const isQuiz = titleLower.includes('quiz') || titleLower.includes('subtraction') || titleLower.includes('math') || titleLower.includes('test');
                  const isSpelling = titleLower.includes('spelling') || titleLower.includes('spell');
                  const isStory = titleLower.includes('story') || titleLower.includes('read');

                  const targetHref = isQuiz 
                    ? '/dash/student/quiz' 
                    : isSpelling 
                    ? '/dash/student/spelling-bee' 
                    : isStory 
                    ? '/dash/student/stories' 
                    : '/dash/student/homework';

                  return (
                    <div key={hw.id} className="bg-white border-[3px] sm:border-[4px] border-dark rounded-[24px] sm:rounded-[40px] p-5 sm:p-8 shadow-[4px_4px_0px_#060E1C] sm:shadow-[8px_8px_0px_#060E1C] hover:translate-y-[-4px] transition-all flex flex-col min-w-0">
                       <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-indigo-50 border-[3px] border-dark flex items-center justify-center text-dark mb-4 sm:mb-6 shrink-0">
                          {isQuiz ? <Target className="h-6 w-6 text-dark" /> : isSpelling ? <Sparkles className="h-6 w-6 text-dark" /> : isStory ? <BookMarked className="h-6 w-6 text-dark" /> : <BookOpen className="h-6 w-6 text-dark" />}
                       </div>
                       <p className="text-[10px] font-black uppercase text-dark/30 tracking-widest mb-1">{hw.subjectName}</p>
                       <h3 className="text-lg sm:text-2xl font-black text-dark mb-4 sm:mb-6 flex-1 break-words">{hw.title}</h3>
                       <div className="flex flex-wrap gap-2 mt-auto">
                         <Link 
                           href={targetHref}
                           className="flex-1 py-3 bg-yellow hover:bg-yellow-light text-dark border-[3px] border-dark rounded-2xl font-black uppercase text-xs tracking-widest shadow-[4px_4px_0px_#060E1C] text-center block transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
                         >
                           Start Now!
                         </Link>
                         {!readOnlyPreview && (
                           <Link
                             href="/dash/student/assignments"
                             className="flex-1 py-3 bg-emerald-400 hover:bg-emerald-300 text-dark border-[3px] border-dark rounded-2xl font-black uppercase text-xs tracking-widest shadow-[4px_4px_0px_#060E1C] text-center block transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
                           >
                             Submit Work
                           </Link>
                         )}
                       </div>
                    </div>
                  );
                })}
                {featuredAssignments.length === 0 && (
                  <div className="col-span-full bg-white border-[3px] sm:border-[4px] border-dashed border-dark/20 rounded-[24px] sm:rounded-[40px] p-8 sm:p-12 text-center">
                    <CheckCircle2 className="h-10 w-10 text-dark/20 mx-auto mb-3" />
                    <p className="font-bold text-dark/30 italic">All caught up! Great job! 🎉</p>
                  </div>
                )}
              </div>

              {/* Offline 1-on-1 Class Activities & Notes Section */}
              <div className="mt-8 space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border-2 border-dark text-[10px] font-black uppercase tracking-wider shadow-[2px_2px_0px_#060E1C]">
                        1-on-1 Tutorial
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
                        Tutor Notes &amp; Class Recaps
                      </h2>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-dark/60 mt-1">
                      Recap notes, worked examples, and practice sheets shared from your 1-on-1 tutoring sessions.
                    </p>
                  </div>
                  <Link href="/dash/student/notes" className="text-xs sm:text-sm font-black text-emerald-700 uppercase tracking-widest hover:underline flex items-center gap-1">
                    <span>All Notes</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
                  {dashboard.offlineClassNotes && dashboard.offlineClassNotes.length > 0 ? (
                    dashboard.offlineClassNotes.map((res) => (
                      <div key={res.id} className="bg-emerald-50/50 border-[3px] sm:border-[4px] border-dark rounded-[24px] sm:rounded-[32px] p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-2px] transition-all flex flex-col min-w-0">
                         <div className="flex items-center justify-between mb-2">
                           <span className="text-[10px] font-black uppercase text-emerald-800 tracking-widest bg-emerald-200/80 px-2 py-0.5 rounded-md border border-dark/20">
                             {res.className || '1-on-1 Tutorial'}
                           </span>
                           <span className="text-[10px] font-bold text-dark/40">
                             {new Date(res.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                           </span>
                         </div>
                         <h3 className="text-base sm:text-lg font-black text-dark mb-1 break-words">{res.title}</h3>
                         {res.description && (
                           <p className="text-xs font-bold text-dark/60 mb-3 line-clamp-2">{res.description}</p>
                         )}
                         
                         {res.files && res.files.length > 0 ? (
                           <div className="space-y-2 mt-auto pt-2 border-t border-dark/10">
                             {res.files.map((file) => {
                               const isPdf = file.fileName.toLowerCase().endsWith('.pdf');
                               return (
                                 <div key={file.id} className="flex gap-2 items-center min-w-0 bg-white p-2 rounded-xl border-2 border-dark/20 shadow-sm">
                                   <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                                   <span className="text-xs font-bold text-dark truncate flex-1">{file.fileName}</span>
                                   {isPdf && file.downloadUrl && (
                                     <button
                                       onClick={() => {
                                         setActivePdfUrl(file.downloadUrl);
                                         setActivePdfTitle(file.fileName);
                                       }}
                                       className="bg-yellow hover:bg-yellow-light border-[2px] border-dark rounded-lg px-2.5 py-1 text-[10px] font-black uppercase text-dark shrink-0 shadow-[1.5px_1.5px_0px_#060E1C] active:scale-95 transition-all"
                                     >
                                       View PDF
                                     </button>
                                   )}
                                   {file.downloadUrl && (
                                     <a
                                       href={file.downloadUrl}
                                       target={isPdf ? '_blank' : undefined}
                                       rel={isPdf ? 'noopener noreferrer' : undefined}
                                       download={file.downloadUrl.startsWith('/') ? undefined : true}
                                       className="bg-white hover:bg-slate-50 border-[2px] border-dark rounded-lg px-2 py-1 text-[10px] font-black uppercase text-dark shrink-0 shadow-[1.5px_1.5px_0px_#060E1C] active:scale-95 transition-all"
                                     >
                                       {file.downloadUrl.startsWith('/') ? 'Open' : 'Get'}
                                     </a>
                                   )}
                                 </div>
                               );
                             })}
                           </div>
                         ) : (
                           <p className="text-xs text-dark/40 italic mt-auto">No files attached.</p>
                         )}
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full bg-white border-[3px] sm:border-[4px] border-dashed border-dark/20 rounded-[24px] sm:rounded-[32px] p-6 text-center">
                      <p className="font-bold text-dark/40 italic">No offline 1-on-1 class notes uploaded yet. Notes from your offline tutoring will appear here! 📝</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Classroom Resources Section */}
              <div className="mt-8 space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">Classroom Resources</h2>
                  <Link href="/dash/student/library" className="text-sm font-black text-indigo-600 uppercase tracking-widest hover:underline">Go to Library</Link>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
                  {dashboard.sharedResources && dashboard.sharedResources.length > 0 ? (
                    dashboard.sharedResources.map((res) => (
                      <div key={res.id} className="bg-white border-[3px] sm:border-[4px] border-dark rounded-[24px] sm:rounded-[32px] p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-4px] transition-all flex flex-col min-w-0">
                         <div className="h-10 w-10 rounded-2xl bg-sky-100 border-[2px] border-dark flex items-center justify-center text-xl mb-3 shrink-0">
                            📂
                         </div>
                         <p className="text-[10px] font-black uppercase text-dark/30 tracking-widest mb-1">{res.className}</p>
                         <h3 className="text-base sm:text-lg font-black text-dark mb-1 break-words">{res.title}</h3>
                         <p className="text-xs font-bold text-dark/60 mb-4 line-clamp-2">{res.description}</p>
                         
                         {res.files && res.files.length > 0 ? (
                           <div className="space-y-2 mt-auto">
                             {res.files.map((file) => {
                               const isPdf = file.fileName.toLowerCase().endsWith('.pdf');
                               return (
                                 <div key={file.id} className="flex gap-2 items-center min-w-0">
                                   <span className="text-xs font-bold text-dark truncate flex-1">{file.fileName}</span>
                                   {isPdf && file.downloadUrl && (
                                     <button
                                       onClick={() => {
                                         setActivePdfUrl(file.downloadUrl);
                                         setActivePdfTitle(file.fileName);
                                       }}
                                       className="bg-yellow border-[2px] border-dark rounded-lg px-2.5 py-1 text-[10px] font-black uppercase text-dark shrink-0 hover:translate-y-[-1px] transition-all"
                                     >
                                       View
                                     </button>
                                   )}
                                   {file.downloadUrl && (
                                     <a
                                       href={file.downloadUrl}
                                       target={isPdf ? '_blank' : undefined}
                                       rel={isPdf ? 'noopener noreferrer' : undefined}
                                       download={file.downloadUrl.startsWith('/') ? undefined : true}
                                       className="bg-white border-[2px] border-dark rounded-lg px-2.5 py-1 text-[10px] font-black uppercase text-dark shrink-0 hover:translate-y-[-1px] transition-all"
                                     >
                                       {file.downloadUrl.startsWith('/') ? 'Open' : 'Get'}
                                     </a>
                                   )}
                                 </div>
                               );
                             })}
                           </div>
                         ) : (
                           <p className="text-xs text-dark/40 italic mt-auto">No files attached.</p>
                         )}
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full bg-white border-[3px] sm:border-[4px] border-dashed border-dark/20 rounded-[24px] sm:rounded-[32px] p-8 text-center">
                      <p className="font-bold text-dark/30 italic">No resources shared recently. 📂</p>
                    </div>
                  )}
                </div>
              </div>
           </div>

           {/* Live Now / Next */}
           <div className="space-y-6 min-w-0">
              <h2 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">Live Class</h2>
              {nextLesson ? (
                <div className="bg-white border-[3px] sm:border-[4px] border-dark rounded-[24px] sm:rounded-[40px] shadow-[4px_4px_0px_#060E1C] sm:shadow-[8px_8px_0px_#060E1C] overflow-hidden">
                   <div className="bg-red-500 p-3 sm:p-4 border-b-[3px] sm:border-b-[4px] border-dark text-center">
                      <span className="text-xs font-black text-white uppercase tracking-widest animate-pulse">
                         Live in {countdownText(nextLesson.scheduledStartAt)}
                      </span>
                   </div>
                   <div className="p-5 sm:p-8 text-center space-y-4 min-w-0">
                      <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-slate-50 border-[3px] border-dark flex items-center justify-center text-3xl sm:text-4xl mx-auto">
                         👨‍🏫
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-dark break-words">{nextLesson.title}</h3>
                      <p className="text-sm font-bold text-dark/40">{nextLesson.classTitle}</p>
                      
                      {(nextLesson.joinUrl || dashboard.profile.personalMeetUrl) ? (
                        <div className="space-y-2.5">
                          <a
                            href={nextLesson.joinUrl || dashboard.profile.personalMeetUrl || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-full py-3.5 sm:py-4 bg-emerald-400 text-dark border-[3px] sm:border-[4px] border-dark rounded-2xl font-black uppercase text-sm tracking-widest shadow-[4px_4px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all text-center"
                          >
                            Join Google Meet
                          </a>
                          <Link
                            href={`/dash/student/live/classroom?lessonId=${nextLesson.id}`}
                            className="block w-full py-3 sm:py-3.5 bg-yellow text-dark border-[3px] border-dark rounded-2xl font-black uppercase text-xs tracking-widest shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all text-center"
                          >
                            Enter Interactive Classroom
                          </Link>
                        </div>
                      ) : dashboard.profile.personalMeetUrl ? null : (
                        <div className="py-4 text-sm font-bold text-dark/30 italic">Waiting for tutor to share Meet link...</div>
                      )}
                   </div>
                </div>
              ) : (
                <div className="bg-slate-50 border-[3px] sm:border-[4px] border-dark border-dashed rounded-[24px] sm:rounded-[40px] p-8 sm:p-12 text-center">
                   <p className="font-bold text-dark/30 italic">No classes today. Take a break!</p>
                </div>
              )}
           </div>
        </div>

        {/* Live Content Panel */}
        <Panel title="Live from tutor" icon={Video} color="bg-rose-100">
          <StudentLiveContentPanel
            studentUserId={dashboard.profile.userId}
            gradeLevelCode={dashboard.profile.gradeLevelCode}
          />
        </Panel>

        <DashboardFeedWidget
          title="Learning Lanes"
          subtitle="Live updates across your assigned classes, homework, shared resources, and school announcements."
          lanes={studentFeedLanes}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1680px] space-y-6 sm:space-y-8 pb-14 sm:pb-14">
      {/* 🎂 AUTOMATED BIRTHDAY & WEDDING ANNIVERSARY CELEBRATION BANNER */}
      <CelebrationBanner
        userName={dashboard.profile.fullName?.split(' ')[0] || 'Student'}
        userRole="student"
        dateOfBirth={dashboard.profile.dateOfBirth}
      />

      <div className="border-[3px] sm:border-[4px] border-dark rounded-[24px] sm:rounded-[28px] bg-white shadow-[6px_6px_0px_#060E1C] overflow-hidden min-w-0">
        <div className={`p-5 sm:p-6 border-b-[3px] sm:border-b-[4px] border-dark bg-gradient-to-r ${gradeTheme.bannerGradient} text-white flex flex-col xl:flex-row xl:items-center justify-between gap-4`}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="rounded-full bg-white text-dark border-2 border-dark px-3 py-0.5 text-[10px] font-black uppercase tracking-widest">
                {gradeTheme.houseName} · {gradeTheme.label}
              </span>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/85">
                {copy.label}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-snug break-words">
              {dashboard.profile.fullName || firstName}&apos;s {gradeTheme.studioTitle}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm font-bold text-white/90 max-w-2xl break-words">
              {gradeTheme.tagline}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {gradeTheme.focusPillars.map((pillar) => (
                <span key={pillar} className="rounded-lg bg-white/15 border border-white/25 px-2.5 py-1 text-[11px] font-extrabold">
                  ✦ {pillar}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={readOnlyPreview ? '#' : '/dash/student/assignments'}
              aria-disabled={readOnlyPreview}
              className={`inline-flex items-center gap-2 rounded-xl border-[3px] border-dark px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#060E1C] ${
                readOnlyPreview ? 'bg-white/60 text-dark/60 cursor-not-allowed' : 'bg-yellow hover:bg-yellow-light text-dark'
              }`}
            >
              <Upload className="w-4 h-4" />
              {readOnlyPreview ? 'Submit Assignment (View-Only)' : `Submit Assignment (${dashboard.stats.pendingAssignments})`}
            </Link>
            <Link
              href="/dash/student/notes"
              className="inline-flex items-center gap-2 rounded-xl border-[3px] border-dark bg-white text-dark px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#060E1C] hover:bg-slate-50"
            >
              <BookOpen className="w-4 h-4 text-blue-700" />
              Curriculum Terms 1–3
            </Link>
            <Link
              href="/dash/student/3d-lab"
              className="inline-flex items-center gap-2 rounded-xl border-[3px] border-dark bg-white text-dark px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#060E1C] hover:bg-slate-50"
            >
              <Glasses className="w-4 h-4 text-purple-700" />
              {gradeTheme.vrWorld.label}
            </Link>
          </div>
        </div>
        
        <div className="p-4 sm:p-6 bg-off-white grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard label="Upcoming lessons" value={String(dashboard.stats.upcomingLessons)} icon={Clock3} color="bg-emerald-100" />
          <StatCard label="Pending tasks" value={String(dashboard.stats.pendingAssignments)} icon={CheckCircle2} color="bg-blue-100" />
          <StatCard label="Average score" value={formatPercent(dashboard.stats.averageScore)} icon={TrendingUp} color="bg-rose-100" />
          <StatCard label="Attendance" value={formatPercent(dashboard.stats.attendanceRate)} icon={Target} color="bg-amber-100" />
        </div>
      </div>

      <section className="grid grid-cols-1 gap-6 sm:gap-8 xl:grid-cols-12">
        <div className="space-y-6 sm:space-y-8 xl:col-span-8">
          <Panel title="Live from tutor" icon={Video} color="bg-rose-100">
            <StudentLiveContentPanel
              studentUserId={dashboard.profile.userId}
              gradeLevelCode={dashboard.profile.gradeLevelCode}
            />
          </Panel>

          <Panel title="Next lesson" icon={Clock3} color="bg-amber-100">
            {nextLesson ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 rounded-[20px] sm:rounded-2xl border-[3px] border-dark bg-off-white p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C]">
                <div>
                  <h3 className="text-xl font-black text-dark">{nextLesson.title}</h3>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60 mt-2">
                    {nextLesson.subjectName} - {nextLesson.classTitle}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <span className="inline-flex rounded-xl border-[2px] border-dark bg-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] shadow-[2px_2px_0px_#060E1C]">
                      {formatDateTime(nextLesson.scheduledStartAt)}
                    </span>
                    <span className="inline-flex rounded-xl border-[2px] border-dark bg-rose-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-rose-900 shadow-[2px_2px_0px_#060E1C] animate-pulse">
                      {countdownText(nextLesson.scheduledStartAt)}
                    </span>
                  </div>
                </div>
                <div className="shrink-0 flex flex-wrap gap-2">
                  {(nextLesson.joinUrl || dashboard.profile.personalMeetUrl) ? (
                    <>
                      <a
                        href={nextLesson.joinUrl || dashboard.profile.personalMeetUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full sm:w-auto items-center justify-center bg-emerald-400 border-[3px] border-dark text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-4 sm:px-5 py-3 text-sm"
                      >
                        <Video className="mr-2 h-5 w-5" />
                        Join Google Meet
                      </a>
                      <Link
                        href={`/dash/student/live/classroom?lessonId=${nextLesson.id}`}
                        className="inline-flex w-full sm:w-auto items-center justify-center bg-yellow border-[3px] border-dark text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-4 sm:px-5 py-3 text-sm"
                      >
                        <PlayCircle className="mr-2 h-5 w-5" />
                        Interactive Room
                      </Link>
                    </>
                  ) : (
                    <Link
                      href="/dash/student/live"
                      className="inline-flex w-full sm:w-auto items-center justify-center bg-white border-[3px] border-dark text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-4 sm:px-6 py-3 sm:py-4 text-sm sm:text-base"
                    >
                      Wait for tutor link...
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <EmptyState text="No live classes right now." icon={Video} />
            )}
          </Panel>

          <Panel title="Pending assignments" icon={BookOpen} color="bg-blue-100">
            <div className="space-y-4">
              {pendingAssignments.length > 0 ? (
                pendingAssignments.map((assignment) => (
                  <article key={assignment.id} className="rounded-[20px] sm:rounded-2xl border-[3px] border-dark bg-off-white p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] transition-all hover:-translate-y-1 hover:shadow-[6px_6px_0px_#060E1C] min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <span className="inline-flex rounded-md border-[2px] border-dark bg-yellow px-2 py-1 text-[10px] font-black uppercase tracking-widest text-dark shadow-[2px_2px_0px_#060E1C]">
                          {assignment.subjectName}
                        </span>
                        <h3 className="mt-3 text-xl font-black text-dark">{assignment.title}</h3>
                        <p className="mt-2 text-xs font-bold text-dark/70">Due {formatDate(assignment.dueAt)}</p>
                      </div>
                      <span className="inline-flex items-center rounded-xl border-[2px] border-dark bg-white px-3 py-1 text-[10px] font-black uppercase tracking-widest text-dark shadow-[2px_2px_0px_#060E1C]">
                        {assignment.submissionStatus ?? 'not started'}
                      </span>
                    </div>

                    <div className="mt-6 rounded-xl border-[3px] border-dark bg-white p-4 shadow-[inset_2px_2px_0px_rgba(0,0,0,0.05)]">
                      <p className="text-xs font-black uppercase tracking-widest text-dark/60">Assignment Work</p>
                      <Link
                        href={readOnlyPreview ? '#' : '/dash/student/assignments'}
                        aria-disabled={readOnlyPreview}
                        className={`mt-3 inline-flex items-center gap-2 rounded-xl border-[2px] border-dark px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_#060E1C] transition-all ${
                          readOnlyPreview
                            ? 'bg-slate-100 text-dark/50 cursor-not-allowed'
                            : 'bg-yellow hover:bg-yellow/90 text-dark active:scale-95'
                        }`}
                      >
                        <span>{readOnlyPreview ? 'Student Submission Only' : 'Submit Assignment'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                ))
              ) : (
                <EmptyState text="No pending assignments right now." icon={CheckCircle2} />
              )}
            </div>
            <Link
              href="/dash/student/assignments"
              className="mt-6 inline-flex items-center justify-between w-full bg-dark border-[3px] border-dark text-white font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-4 sm:px-6 py-3 sm:py-4 text-sm sm:text-base"
            >
              <span>Open all assignments</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </Panel>

          {/* Offline 1-on-1 Class Activities & Notes Section */}
          <div className="mt-8 space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border-2 border-dark text-[10px] font-black uppercase tracking-wider shadow-[2px_2px_0px_#060E1C]">
                    1-on-1 Tutorial
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
                    Tutor Notes &amp; Class Recaps
                  </h2>
                </div>
                <p className="text-xs sm:text-sm font-bold text-dark/60 mt-1">
                  Recap notes, worked examples, and practice sheets shared from your 1-on-1 tutoring sessions.
                </p>
              </div>
              <Link href="/dash/student/notes" className="text-xs sm:text-sm font-black text-emerald-700 uppercase tracking-widest hover:underline flex items-center gap-1">
                <span>All Notes</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
              {dashboard.offlineClassNotes && dashboard.offlineClassNotes.length > 0 ? (
                dashboard.offlineClassNotes.map((res) => (
                  <div key={res.id} className="bg-emerald-50/50 border-[3px] sm:border-[4px] border-dark rounded-[24px] sm:rounded-[32px] p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-2px] transition-all flex flex-col min-w-0">
                     <div className="flex items-center justify-between mb-2">
                       <span className="text-[10px] font-black uppercase text-emerald-800 tracking-widest bg-emerald-200/80 px-2 py-0.5 rounded-md border border-dark/20">
                         {res.className || '1-on-1 Tutorial'}
                       </span>
                       <span className="text-[10px] font-bold text-dark/40">
                         {new Date(res.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                       </span>
                     </div>
                     <h3 className="text-base sm:text-lg font-black text-dark mb-1 break-words">{res.title}</h3>
                     {res.description && (
                       <p className="text-xs font-bold text-dark/60 mb-3 line-clamp-2">{res.description}</p>
                     )}
                     
                     {res.files && res.files.length > 0 ? (
                       <div className="space-y-2 mt-auto pt-2 border-t border-dark/10">
                         {res.files.map((file) => {
                           const isPdf = file.fileName.toLowerCase().endsWith('.pdf');
                           return (
                             <div key={file.id} className="flex gap-2 items-center min-w-0 bg-white p-2 rounded-xl border-2 border-dark/20 shadow-sm">
                               <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                               <span className="text-xs font-bold text-dark truncate flex-1">{file.fileName}</span>
                               {isPdf && file.downloadUrl && (
                                 <button
                                   onClick={() => {
                                     setActivePdfUrl(file.downloadUrl);
                                     setActivePdfTitle(file.fileName);
                                   }}
                                   className="bg-yellow hover:bg-yellow-light border-[2px] border-dark rounded-lg px-2.5 py-1 text-[10px] font-black uppercase text-dark shrink-0 shadow-[1.5px_1.5px_0px_#060E1C] active:scale-95 transition-all"
                                 >
                                   View PDF
                                 </button>
                               )}
                               {file.downloadUrl && (
                                 <a
                                   href={file.downloadUrl}
                                   target={isPdf ? '_blank' : undefined}
                                   rel={isPdf ? 'noopener noreferrer' : undefined}
                                   download={file.downloadUrl.startsWith('/') ? undefined : true}
                                   className="bg-white hover:bg-slate-50 border-[2px] border-dark rounded-lg px-2 py-1 text-[10px] font-black uppercase text-dark shrink-0 shadow-[1.5px_1.5px_0px_#060E1C] active:scale-95 transition-all"
                                 >
                                   {file.downloadUrl.startsWith('/') ? 'Open' : 'Get'}
                                 </a>
                               )}
                             </div>
                           );
                         })}
                       </div>
                     ) : (
                       <p className="text-xs text-dark/40 italic mt-auto">No files attached.</p>
                     )}
                  </div>
                ))
              ) : (
                <div className="col-span-full bg-white border-[3px] sm:border-[4px] border-dashed border-dark/20 rounded-[24px] sm:rounded-[32px] p-6 text-center">
                  <p className="font-bold text-dark/40 italic">No offline 1-on-1 class notes uploaded yet. Notes from your offline tutoring will appear here! 📝</p>
                </div>
              )}
            </div>
          </div>

          {/* Classroom Resources Section */}
          <div className="mt-8 space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">Classroom Resources</h2>
              <Link href="/dash/student/library" className="text-sm font-black text-indigo-600 uppercase tracking-widest hover:underline">Go to Library</Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
              {dashboard.sharedResources && dashboard.sharedResources.length > 0 ? (
                dashboard.sharedResources.map((res) => (
                  <div key={res.id} className="bg-white border-[3px] sm:border-[4px] border-dark rounded-[24px] sm:rounded-[32px] p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-4px] transition-all flex flex-col min-w-0">
                     <div className="h-10 w-10 rounded-2xl bg-sky-100 border-[2px] border-dark flex items-center justify-center text-xl mb-3 shrink-0">
                        📂
                     </div>
                     <p className="text-[10px] font-black uppercase text-dark/30 tracking-widest mb-1">{res.className}</p>
                     <h3 className="text-base sm:text-lg font-black text-dark mb-1 break-words">{res.title}</h3>
                     <p className="text-xs font-bold text-dark/60 mb-4 line-clamp-2">{res.description}</p>
                     
                     {res.files && res.files.length > 0 ? (
                       <div className="space-y-2 mt-auto">
                         {res.files.map((file) => {
                           const isPdf = file.fileName.toLowerCase().endsWith('.pdf');
                           return (
                             <div key={file.id} className="flex gap-2 items-center min-w-0">
                               <span className="text-xs font-bold text-dark truncate flex-1">{file.fileName}</span>
                               {isPdf && file.downloadUrl && (
                                 <button
                                   onClick={() => {
                                     setActivePdfUrl(file.downloadUrl);
                                     setActivePdfTitle(file.fileName);
                                   }}
                                   className="bg-yellow border-[2px] border-dark rounded-lg px-2.5 py-1 text-[10px] font-black uppercase text-dark shrink-0 hover:translate-y-[-1px] transition-all"
                                 >
                                   View
                                 </button>
                               )}
                               {file.downloadUrl && (
                                 <a
                                   href={file.downloadUrl}
                                   download
                                   className="bg-white border-[2px] border-dark rounded-lg px-2.5 py-1 text-[10px] font-black uppercase text-dark shrink-0 hover:translate-y-[-1px] transition-all"
                                 >
                                   Get
                                 </a>
                               )}
                             </div>
                           );
                         })}
                       </div>
                     ) : (
                       <p className="text-xs text-dark/40 italic mt-auto">No files attached.</p>
                     )}
                   </div>
                ))
              ) : (
                <div className="col-span-full bg-white border-[3px] sm:border-[4px] border-dashed border-dark/20 rounded-[24px] sm:rounded-[32px] p-8 text-center">
                  <p className="font-bold text-dark/30 italic">No resources shared recently. 📂</p>
                </div>
              )}
            </div>
          </div>

          {/* Compact Academic-First Play Zone Doorway */}
          <div className="mt-6 rounded-[22px] border-[3px] border-dark bg-white p-4 sm:p-5 shadow-[4px_4px_0px_#060E1C] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 border border-purple-300 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-purple-950">
                  <Gamepad2 className="w-3.5 h-3.5" /> Play Zone
                </span>
                <span className="text-[10px] font-black uppercase tracking-wider text-dark/60">
                  {pendingAssignments.length > 0
                    ? `${pendingAssignments.length} pending task${pendingAssignments.length === 1 ? '' : 's'} remaining`
                    : 'Daily tasks complete · Study break ready'}
                </span>
              </div>
              <p className="text-xs font-bold text-dark/70">
                Open Play Zone for quiz challenges and brain games after your daily lessons and homework are complete.
              </p>
            </div>
            <Link
              href={readOnlyPreview ? '#' : '/dash/student/games'}
              aria-disabled={readOnlyPreview}
              className={`shrink-0 inline-flex items-center justify-center gap-2 rounded-xl border-[3px] border-dark px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#060E1C] ${
                readOnlyPreview
                  ? 'bg-slate-100 text-dark/50 cursor-not-allowed'
                  : 'bg-purple-200 hover:bg-purple-300 text-dark'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              {readOnlyPreview ? 'Play Zone (Student Only)' : 'Open Play Zone →'}
            </Link>
          </div>
        </div>

        <div className="space-y-6 sm:space-y-8 xl:col-span-4 flex flex-col">
          <Panel title={band === '4-6' ? 'Interactive Studios' : gradeTheme.gradeNumber >= 10 ? 'Senior Exam & Honours Studios' : 'Junior Discovery & Lab Studios'} icon={Sparkles} color={band === '4-6' ? 'bg-indigo-100' : 'bg-yellow/40'}>
            <div className="grid grid-cols-2 gap-2.5">
              <FunCard icon={BookMarked} label="Word Atlas" href="/dash/student/vocabulary" color="bg-pink-200" />
              <FunCard icon={Compass} label="Math Studio" href="/dash/student/math-studio" color="bg-yellow" />
              <FunCard icon={Cog} label="STEM Lab" href="/dash/student/anatomy-lab" color="bg-cyan-200" />
              <FunCard icon={Network} label="Skill Roadmap" href="/dash/student/roadmap" color="bg-emerald-200" />
              {band === '7-12' && gradeTheme.gradeNumber >= 10 && (
                <>
                  <FunCard icon={Target} label="WAEC & JAMB" href="/dash/student/exam-prep" color="bg-rose-200" />
                  <FunCard icon={FileText} label="Past Papers" href="/dash/student/past-questions" color="bg-indigo-200" />
                </>
              )}
              {band === '7-12' && gradeTheme.gradeNumber < 10 && (
                <>
                  <FunCard icon={Target} label="Checkpoint Mock" href="/dash/student/exam-prep" color="bg-sky-200" />
                  <FunCard icon={Users} label="Correction Pod" href="/dash/student/correction-pod" color="bg-indigo-200" />
                </>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/dash/student/assembly" className="rounded-xl border-2 border-dark bg-[#0A1628] text-yellow py-2.5 px-3 text-center text-xs font-black uppercase">
                Assembly Hall
              </Link>
              <Link href="/dash/student/games/rooms" className="rounded-xl border-2 border-dark bg-white text-dark py-2.5 px-3 text-center text-xs font-black uppercase hover:bg-slate-50">
                Peer Rooms
              </Link>
            </div>
          </Panel>

          <Panel title="Mastery Passport & Pod Badges" icon={TrendingUp} color="bg-emerald-100">
            <div className="space-y-4">
              {/* Weekly Pod Recognition Badges */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    label: 'Streak Champ',
                    unlocked: (dashboard.dailyStreak ?? 0) >= 3,
                    hint: `${dashboard.dailyStreak ?? 0}/3 days`,
                  },
                  {
                    label: 'Top Helper',
                    unlocked: liveSkillPoints >= 100,
                    hint: `${liveSkillPoints} SP`,
                  },
                  {
                    label: 'Most Improved',
                    unlocked: doneTasks >= 1,
                    hint: `${doneTasks} graded`,
                  },
                ].map((badge) => (
                  <div
                    key={badge.label}
                    className={`rounded-xl border-2 border-dark p-2.5 text-center ${
                      badge.unlocked ? 'bg-yellow/70 shadow-[2px_2px_0px_#060E1C]' : 'bg-slate-50 opacity-70'
                    }`}
                  >
                    <Award className={`w-4 h-4 mx-auto ${badge.unlocked ? 'text-dark' : 'text-slate-400'}`} />
                    <p className="text-[10px] font-black text-dark mt-1 leading-tight">{badge.label}</p>
                    <p className="text-[9px] font-bold text-dark/65">{badge.unlocked ? 'Unlocked ✓' : badge.hint}</p>
                  </div>
                ))}
              </div>

              {progressRows.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
                  {progressRows.map((row) => {
                    const width = Math.max(6, Math.min(100, row.value || 0));
                    const circumference = 2 * Math.PI * 18;
                    const dashOffset = circumference - (width / 100) * circumference;

                    return (
                      <div key={row.id} className="rounded-[20px] border-[3px] border-dark bg-off-white p-3.5 shadow-[3px_3px_0px_#060E1C] flex items-center gap-3.5">
                        <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                          <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
                            <circle cx="22" cy="22" r="18" fill="none" stroke="#E2E8F0" strokeWidth="5" />
                            <circle
                              cx="22"
                              cy="22"
                              r="18"
                              fill="none"
                              stroke="#10B981"
                              strokeWidth="5"
                              strokeLinecap="round"
                              strokeDasharray={circumference}
                              strokeDashoffset={dashOffset}
                            />
                          </svg>
                          <span className="absolute text-[10px] font-black text-dark">{row.value.toFixed(0)}%</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-black text-dark truncate">{row.subject}</p>
                          <p className="text-[10px] font-bold text-emerald-800">
                            {width >= 75 ? 'Mastered Passport Stamp ✓' : 'In Progress'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState text="Subject passport rings appear after your first graded work." icon={TrendingUp} />
              )}
            </div>
          </Panel>

          <div className="rounded-[24px] border-[3px] border-dark bg-white p-4 shadow-[4px_4px_0px_#060E1C]">
            <button
              type="button"
              onClick={() => setShowMoreExplorer((v) => !v)}
              className="w-full flex items-center justify-between text-left font-black text-xs sm:text-sm text-dark cursor-pointer"
            >
              <span>🎒 Offline Backpack, Access Pass &amp; Lanes ({classFormatMeta.label})</span>
              <span className="rounded-lg bg-yellow border-2 border-dark px-2.5 py-1 text-xs">
                {showMoreExplorer ? 'Hide' : 'Open'}
              </span>
            </button>
            {showMoreExplorer && (
              <div className="mt-4 space-y-5">
                <EdvouraOfflineBackpack grade={backpackGradeSlug} region="GLOBAL" />
                <DashboardFeedWidget
                  title="Learning Lanes"
                  subtitle="Updates across your classes, tasks, and school announcements."
                  lanes={studentFeedLanes}
                />
                <SecurityPassCard
                  fullName={dashboard.profile.fullName || 'Student Explorer'}
                  email={dashboard.profile.email}
                  userId={dashboard.profile.userId}
                  canonicalUniqueCode={dashboard.profile.uniqueCode ?? null}
                  role="student"
                />
              </div>
            )}
          </div>
        </div>
      </section>
      <PDFViewerModal
        isOpen={activePdfUrl !== null}
        onClose={() => {
          setActivePdfUrl(null);
          setActivePdfTitle('');
        }}
        pdfUrl={activePdfUrl}
        title={activePdfTitle}
      />
    </div>
  );
  };

  if (
    !readOnlyPreview &&
    (dashboard.learnerTrack === 'adult_literacy' || dashboard.learnerTrack === 'adult_continuing')
  ) {
    return (
      <AdultDashboardStudio
        dashboard={dashboard}
        variant={dashboard.learnerTrack}
      />
    );
  }

  if (!readOnlyPreview && dashboard.learnerTrack === 'exam_pod') {
    return (
      <ExamPrepDashboardStudio
        dashboard={dashboard}
        readOnlyPreview={readOnlyPreview}
      />
    );
  }

  return (
    <div className="space-y-6 w-full min-w-0">
      <ClassroomDoorReveal
        campusLabel="EDVOURA VIRTUAL SCHOOL"
        gradeLabel={gradeTheme.studioTitle}
        storageKey={`edvoura_door_unlocked_v2_${dashboard.profile.gradeLevelCode || band}`}
      />

      {/* All K-12 students unlock their door straight into the 3D Classroom Studio + Notice Board + Grade Dashboard */}
      {dashboard.learnerTrack !== 'adult_literacy' && (
        <>
          <section className="rounded-2xl border-[3px] border-dark bg-white px-4 py-3 shadow-[5px_5px_0px_#060E1C] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Switch dashboard mode"
                className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200"
              >
                <button
                  type="button"
                  onClick={() => setLearningMode('1on1')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                    learningMode === '1on1'
                      ? 'bg-navy text-yellow shadow-sm'
                      : 'text-slate-600 hover:text-navy'
                  }`}
                >
                  1-on-1 Personal
                </button>
                <button
                  type="button"
                  onClick={() => setLearningMode('pod')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                    learningMode === 'pod'
                      ? 'bg-navy text-yellow shadow-sm'
                      : 'text-slate-600 hover:text-navy'
                  }`}
                >
                  Pod &amp; Assembly
                </button>
              </div>

              <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-[11px] font-extrabold text-amber-950">
                ⚡ {liveSkillPoints.toLocaleString()} SP · 🔥 {dashboard.dailyStreak ?? 1}d streak
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <Link href="/dash/student/3d-lab" className="px-3 py-1.5 rounded-lg bg-purple-100 text-purple-950 border border-purple-200 hover:bg-purple-200 font-extrabold">
                3D &amp; VR Lab
              </Link>
              <Link href="/dash/student/assignments" className="px-3 py-1.5 rounded-lg bg-yellow text-dark border border-dark font-extrabold">
                Submit Assignment
              </Link>
              <Link href="/dash/student/correction-pod" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white border border-dark font-extrabold hover:bg-blue-700">
                Correction Pod
              </Link>
              {band !== '1-3' && (
                <>
                  <Link href="/dash/student/planner" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 text-navy">
                    Calendar
                  </Link>
                  <Link href="/dash/student/notes" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 text-navy">
                    Notes
                  </Link>
                  <Link href="/dash/student/assembly" className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-200 hover:bg-indigo-100">
                    Assembly Hall
                  </Link>
                </>
              )}
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_248px] xl:grid-cols-[minmax(0,1fr)_268px] gap-4 items-stretch">
            <div className="min-w-0">
              <PodClassroom3D
                podId={podId}
                podName={podName}
                gradeLabel={gradeTheme.studioTitle}
                studentUserId={dashboard.profile.userId}
                studentName={dashboard.profile.fullName || firstName}
                studentAvatarSrc={
                  ((dashboard.profile.avatarPath?.startsWith('http') || dashboard.profile.avatarPath?.startsWith('/'))
                    ? dashboard.profile.avatarPath
                    : undefined) ||
                  (dashboard.avatarConfig as { portraitSrc?: string } | null)?.portraitSrc
                }
                progressPercent={podProgressPercent}
                pendingTasks={dashboard.stats.pendingAssignments}
                completedTasks={doneTasks}
                skillPoints={liveSkillPoints}
                mode={learningMode}
                members={
                  (dashboard.podMembers ?? []).map((m) => ({
                    userId: m.userId,
                    fullName: m.fullName,
                    pointsContributed: m.pointsContributed,
                    shirtColor: m.avatarConfig?.shirtColor,
                    hairColor: m.avatarConfig?.hairColor,
                    portraitSrc: (m.avatarConfig as { portraitSrc?: string } | null)?.portraitSrc,
                  }))
                }
                topLeaderboardPod={dashboard.podLeaderboard?.[0] ?? null}
                onSkillPointsChange={readOnlyPreview ? undefined : setLiveSkillPoints}
                readOnly={readOnlyPreview}
              />
            </div>

            <div className="min-w-0">
              <NoticeBoardCarousel
                nextLessonTitle={nextLesson?.title || `${dashboard.profile.gradeLevelName} Live Studio`}
                nextLessonSubject={nextLesson?.subjectName || 'Core Subjects & AI Lab'}
                nextLessonTutor={nextLesson?.tutorName || 'Edvoura Faculty'}
                nextLessonId={nextLesson?.id}
                pendingTaskCount={dashboard.stats.pendingAssignments}
                activePodName={podName}
                skillPoints={liveSkillPoints}
                podLeaderboard={dashboard.podLeaderboard ?? []}
              />
            </div>
          </section>
        </>
      )}

      {/* Grade-Personalized Dashboard Workspace */}
      {renderBandDashboard()}
    </div>
  );
}

function FunCard({ icon: Icon, label, href, color }: { icon: React.ComponentType<{ className?: string }>; label: string; href: string; color: string }) {
  return (
    <Link 
      href={href}
      className={`${color} border-[4px] border-dark rounded-[24px] sm:rounded-[32px] p-4 sm:p-6 shadow-[4px_4px_0px_#060E1C] sm:shadow-[6px_6px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all flex flex-col items-center text-center group min-w-0`}
    >
       <div className="mb-2 group-hover:scale-125 transition-transform">
         <Icon className="h-7 w-7 text-dark" />
       </div>
       <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark break-words">{label}</span>
    </Link>
  );
}function Panel({
  title,
  icon: Icon,
  children,
  color,
  className = '',
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  color: string;
  className?: string;
}) {
  return (
    <section className={`rounded-[24px] sm:rounded-[28px] border-[3px] sm:border-[4px] border-dark bg-white shadow-[6px_6px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden flex flex-col min-w-0 ${className}`}>
      <div className={`p-4 sm:p-6 border-b-[3px] sm:border-b-[4px] border-dark ${color} flex items-center gap-3`}>
        <Icon className="h-6 w-6 text-dark" />
        <h2 className="text-xl sm:text-2xl font-black text-dark tracking-tight break-words">{title}</h2>
      </div>
      <div className="p-4 sm:p-8 flex-1 flex flex-col min-w-0">
        {children}
      </div>
    </section>
  );
}

function StatCard({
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
    <div className={`rounded-[20px] sm:rounded-2xl border-[3px] border-dark ${color} p-4 sm:p-5 shadow-[4px_4px_0px_#060E1C] flex flex-col min-w-0`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-widest text-dark/70">{label}</span>
        <Icon className="h-4 w-4 text-dark/50" />
      </div>
      <p className="mt-3 sm:mt-4 text-2xl sm:text-3xl md:text-4xl font-black text-dark">{value}</p>
    </div>
  );
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-between rounded-xl border-[3px] border-dark bg-white px-5 py-4 text-sm font-black text-dark transition-all hover:bg-slate-50 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none shadow-[4px_4px_0px_#060E1C]"
    >
      <span>{label}</span>
      <ArrowRight className="h-5 w-5" />
    </Link>
  );
}

function EmptyState({ text, icon: Icon }: { text: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="rounded-2xl border-[3px] border-dashed border-dark/20 bg-slate-50 p-10 text-center flex flex-col items-center">
      <Icon className="h-8 w-8 text-dark/30 mb-4" />
      <p className="text-sm font-bold text-dark/60 italic">{text}</p>
    </div>
  );
}

function QuickPill({ icon, label, href, color }: { icon: string; label: string; href: string; color: string }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-semibold transition-all hover:shadow-sm active:scale-95 shrink-0 ${color}`}
    >
      <span className="text-base">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}

function MobileLink({ icon, label, href }: { icon: string; label: string; href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 bg-white px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors"
    >
      <span className="text-xl">{icon}</span>
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <ArrowRight className="h-4 w-4 text-slate-400 ml-auto shrink-0" />
    </Link>
  );
}
