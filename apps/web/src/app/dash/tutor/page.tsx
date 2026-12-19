import Link from 'next/link';
import {
  CalendarClock,
  ClipboardCheck,
  FileText,
  MessageCircle,
  NotebookPen,
  Rocket,
  Trophy,
  Users,
  Video,
  ArrowRight,
  Clock,
  CheckCircle2,
  LayoutDashboard,
  Plus,
  BookOpen,
  CheckSquare,
  Compass,
  Sparkles,
  Calculator,
  Cog,
  Glasses,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import DashboardFeedWidget from '@/components/dashboards/DashboardFeedWidget';
import TutorLiveContentPublisher from '@/components/dashboards/TutorLiveContentPublisher';
import TutorLessonStartButton from '@/components/dashboards/TutorLessonStartButton';
import DeleteLessonButton from '@/components/dashboards/DeleteLessonButton';
import { requireAppViewer, getTutorDashboardData } from '@/lib/app-context';
import { buildFeedCountMapFromNotificationData, getFeedRulesForRole } from '@/lib/dashboard/feedRules';
import { createClient } from '@/utils/supabase/server';

const tutorSections = [
  { href: '/dash/tutor/live/classroom', title: 'Live Classroom Stage', description: 'Launch 1-on-1 video, whiteboard & 3D VR.', icon: Video, color: 'text-dark bg-emerald-300' },
  { href: '/dash/tutor/edina-review', title: 'Edina & Eddy Review', description: 'Approve Eddy podcast questions & review Edina transcripts.', icon: Sparkles, color: 'text-dark bg-amber-300' },
  { href: '/dash/tutor/3d-lab', title: '3D & VR Lab Studio', description: '8 interactive 3D worlds with voice narration.', icon: Glasses, color: 'text-dark bg-purple-300' },
  { href: '/dash/tutor/schedule', title: "Today's Classes", description: 'Schedule and manage live sessions.', icon: CalendarClock, color: 'text-dark bg-yellow' },
  { href: '/dash/tutor/roster', title: 'Students', description: 'Student list and performance.', icon: Users, color: 'text-dark bg-blue-200' },
  { href: '/dash/tutor/attendance', title: 'Attendance Register', description: 'Mark and review learner presence.', icon: CheckSquare, color: 'text-dark bg-emerald-300' },
  { href: '/dash/tutor/lesson-notes', title: 'Lesson Notes', description: 'Prepare notes and plans.', icon: NotebookPen, color: 'text-dark bg-pink-200' },
  { href: '/dash/tutor/builder', title: 'Assignments', description: 'Create and manage assignments.', icon: FileText, color: 'text-dark bg-emerald-200' },
  { href: '/dash/tutor/grading', title: 'Grading Queue', description: 'Grade submissions.', icon: ClipboardCheck, color: 'text-dark bg-rose-200' },
  { href: '/dash/tutor/messages', title: 'Messages', description: 'Direct chat with parents.', icon: MessageCircle, color: 'text-dark bg-purple-200' },
  { href: '/dash/tutor/resources?tool=roadmap', title: 'Curriculum Matrix™', description: '1,860+ K-12 micro-topics & pushable modules.', icon: Compass, color: 'text-dark bg-amber-200' },
  { href: '/dash/tutor/resources?tool=vocabulary', title: 'LexiCore™ Word Atlas', description: 'Unlock & push illustrated vocabulary packs to students.', icon: Sparkles, color: 'text-dark bg-cyan-200' },
  { href: '/dash/tutor/resources?tool=math-studio', title: 'MathMotion Studio™', description: 'Push 60 FPS visual math & geometry proofs to students.', icon: Calculator, color: 'text-dark bg-emerald-200' },
  { href: '/dash/tutor/resources?tool=anatomy-lab', title: 'STEM MechLab™', description: 'Push interactive computing & physics models to class.', icon: Cog, color: 'text-dark bg-yellow' },
];

const formatDuration = (startIso: string, endIso: string) => {
  const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
  const mins = Math.round(diffMs / (1000 * 60));
  return `${mins}m`;
};

export default async function TutorDashboard() {
  const viewer = await requireAppViewer();
  const dashboard = await getTutorDashboardData();
  const supabase = await createClient();
  const [
    { data: notifications = [] },
    { count: pendingReviewCount },
    { count: publishedNotesCount },
    { data: recentQuizScores = [] },
    { data: tutorProfileRow },
  ] = await Promise.all([
    supabase
      .from('notifications')
      .select('data')
      .eq('recipient_user_id', viewer.currentUser.userId)
      .eq('status', 'unread')
      .limit(30),
    supabase
      .from('ai_generated_content')
      .select('*', { count: 'exact', head: true })
      .eq('generated_by_user_id', viewer.currentUser.userId)
      .eq('status', 'PENDING_REVIEW'),
    supabase
      .from('ai_generated_content')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'PUBLISHED'),
    supabase
      .from('student_ai_practice_scores')
      .select('id, student_id, subject_name, topic, score, total_questions, created_at')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('tutor_profiles')
      .select('approval_status')
      .eq('user_id', viewer.currentUser.userId)
      .maybeSingle(),
  ]);
  const approvalStatus = tutorProfileRow?.approval_status ?? 'approved';
  const isTutorPending = approvalStatus !== 'approved';

  const quizStudentIds = [...new Set((recentQuizScores ?? []).map((q: any) => q.student_id).filter(Boolean))];
  const { data: quizProfiles = [] } = quizStudentIds.length
    ? await supabase.from('profiles').select('id, full_name').in('id', quizStudentIds)
    : { data: [] };
  const quizNameMap = new Map((quizProfiles ?? []).map((pr: any) => [pr.id, pr.full_name || 'Student']));
  const liveQuizActivity = (recentQuizScores ?? []).map((q: any) => ({
    id: q.id,
    studentName: quizNameMap.get(q.student_id) || 'Student',
    label: q.topic || q.subject_name || 'Practice Quiz',
    score: Number(q.score ?? 0),
    total: Number(q.total_questions ?? 10) || 10,
  }));
  const tutorNotificationFeedCounts = buildFeedCountMapFromNotificationData(notifications ?? [], 'workflow_alerts');
  const tutorFeedLanes = getFeedRulesForRole('tutor').map((rule) => ({
    ...rule,
    count: rule.feedKey === 'ai_review_queue' ? pendingReviewCount ?? 0 : tutorNotificationFeedCounts.get(rule.feedKey) ?? 0,
  }));

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1400px] space-y-6 pb-20 sm:space-y-8">
      {isTutorPending && (
        <section className="rounded-[24px] border-[3px] border-dark bg-amber-100 p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full border-2 border-dark bg-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-dark">
              Faculty Verification: {approvalStatus}
            </span>
            <h2 className="text-lg font-black text-dark">Your tutor profile is awaiting admin approval</h2>
            <p className="text-xs font-bold text-dark/75">
              Complete your teaching profile while an administrator reviews your account. Assignment creation unlocks automatically once approved.
            </p>
          </div>
          <Link
            href="/dash/tutor/profile"
            className="inline-flex items-center justify-center rounded-xl border-[2.5px] border-dark bg-[#F5C518] px-4 py-2.5 text-xs font-black uppercase text-dark shadow-[3px_3px_0px_#060E1C] shrink-0"
          >
            Complete Tutor Profile →
          </Link>
        </section>
      )}
      
      {/* Header Section */}
      <section className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[6px_6px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
        <div className="p-5 sm:p-8 md:p-12 border-b-[3px] sm:border-b-[4px] border-dark bg-yellow/20">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="space-y-3 min-w-0 w-full">
              <span className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 border-[2px] sm:border-[3px] border-dark bg-white text-[9px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.2em] font-black shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] break-words max-w-full">
                TUTOR COMMAND CENTER
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[0.92] text-dark break-words">
                Welcome back, {dashboard.tutorName}
              </h1>
              <p className="text-sm md:text-base font-semibold normal-case text-dark/70 max-w-3xl break-words">
                You have <span className="font-black text-dark">{dashboard.todayLessons.length} live classes</span> scheduled for today and <span className="font-black text-dark">{dashboard.pendingGrading} assignments</span> to grade.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 sm:gap-4 w-full lg:w-auto mt-4 sm:mt-0">
              <Link href="/dash/tutor/schedule" className="w-full sm:flex-1 lg:flex-none">
                <button className="w-full h-12 sm:h-14 px-4 sm:px-6 bg-yellow border-[3px] border-dark text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 text-sm sm:text-base inline-flex items-center justify-center">
                  <CalendarClock className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  Open Scheduler
                </button>
              </Link>
              <Link href="/dash/tutor/roster" className="w-full sm:flex-1 lg:flex-none">
                <button className="w-full h-12 sm:h-14 px-4 sm:px-6 bg-blue-200 border-[3px] border-dark text-dark hover:bg-blue-300 font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 text-sm sm:text-base inline-flex items-center justify-center">
                  <Users className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  Student Roster
                </button>
              </Link>
              <Link href="/dash/tutor/builder" className="w-full sm:flex-1 lg:flex-none">
                <button className="w-full h-12 sm:h-14 px-4 sm:px-6 bg-white border-[3px] border-dark text-dark hover:bg-slate-50 font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 text-sm sm:text-base inline-flex items-center justify-center">
                  <Plus className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  New Assignment
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* Quick AI Action Toolbar */}
        <div className="p-4 sm:p-6 bg-slate-50 border-b-[3px] border-dark">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/50 mb-3">⚡ Quick AI Studio Launchers</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Link href="/dash/tutor/builder?tool=resources&preset=story">
              <div className="rounded-2xl border-[3px] border-dark bg-amber-100 p-4 shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all flex items-center gap-3 cursor-pointer group">
                <span className="text-2xl group-hover:scale-110 transition-transform">📖</span>
                <div>
                  <h4 className="font-black text-dark text-sm leading-tight">Story AI</h4>
                  <p className="text-[10px] font-bold text-dark/60">Fables & Narratives</p>
                </div>
              </div>
            </Link>
            <Link href="/dash/tutor/builder?tool=resources&preset=quiz">
              <div className="rounded-2xl border-[3px] border-dark bg-purple-100 p-4 shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all flex items-center gap-3 cursor-pointer group">
                <span className="text-2xl group-hover:scale-110 transition-transform">🎯</span>
                <div>
                  <h4 className="font-black text-dark text-sm leading-tight">Quiz Generator</h4>
                  <p className="text-[10px] font-bold text-dark/60">Auto-Graded MCQs</p>
                </div>
              </div>
            </Link>
            <Link href="/dash/tutor/lesson-notes">
              <div className="rounded-2xl border-[3px] border-dark bg-emerald-300 p-4 shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all flex items-center gap-3 cursor-pointer group">
                <span className="text-2xl group-hover:scale-110 transition-transform">🚀</span>
                <div>
                  <h4 className="font-black text-dark text-sm leading-tight">Pushed Notes ({publishedNotesCount ?? 0})</h4>
                  <p className="text-[10px] font-bold text-dark/80">Live for Students</p>
                </div>
              </div>
            </Link>
            <Link href="/dash/tutor/builder?tool=resources&preset=note">
              <div className="rounded-2xl border-[3px] border-dark bg-cyan-100 p-4 shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all flex items-center gap-3 cursor-pointer group">
                <span className="text-2xl group-hover:scale-110 transition-transform">📝</span>
                <div>
                  <h4 className="font-black text-dark text-sm leading-tight">Lesson Notes</h4>
                  <p className="text-[10px] font-bold text-dark/60">Curriculum Guides</p>
                </div>
              </div>
            </Link>
            <Link href="/dash/tutor/builder?tool=resources&preset=spelling">
              <div className="rounded-2xl border-[3px] border-dark bg-yellow p-4 shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all flex items-center gap-3 cursor-pointer group">
                <span className="text-2xl group-hover:scale-110 transition-transform">🐝</span>
                <div>
                  <h4 className="font-black text-dark text-sm leading-tight">Spelling Bee</h4>
                  <p className="text-[10px] font-bold text-dark/60">Audio Speech</p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        <div className="p-4 sm:p-5 md:p-8 lg:p-12 min-w-0">
          <div className="grid grid-cols-1 gap-6 sm:gap-8 xl:grid-cols-12 min-w-0">
            
            {/* Live Today Section */}
            <section className="xl:col-span-8 space-y-4 sm:space-y-6 sm:space-y-8 min-w-0">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-black text-dark tracking-tight">Today&apos;s Schedule</h2>
                <Link href="/dash/tutor/schedule" className="text-xs font-black text-blue-600 hover:underline border-[2px] sm:border-[3px] border-dark px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-white shadow-[2px_2px_0px_#060E1C] sm:shadow-[3px_3px_0px_#060E1C] self-start sm:self-auto text-center">
                  View Full Week
                </Link>
              </div>
              
              <div className="space-y-4">
                {dashboard.todayLessons.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4">
                    {dashboard.todayLessons.map((item) => (
                      <div key={item.id} className="border-[3px] border-dark rounded-[20px] sm:rounded-2xl bg-off-white p-4 sm:p-6 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] min-w-0">
                        <div className="flex flex-col justify-between gap-4 sm:gap-5 lg:flex-row min-w-0">
                           <div className="space-y-3 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                 <span className="px-3 py-1 bg-dark text-white border-[2px] border-dark text-[9px] font-black uppercase tracking-widest rounded-md">
                                   {item.subjectName}
                                 </span>
                                 {item.status === 'live' && (
                                   <span className="flex items-center gap-1.5 px-3 py-1 bg-rose-500 border-[2px] border-dark text-white text-[9px] font-black uppercase tracking-widest rounded-md animate-pulse">
                                     Live
                                   </span>
                                 )}
                              </div>
                              <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-dark tracking-tight break-words">
                                {item.title}
                              </h3>
                              <div className="flex flex-wrap items-center gap-6 text-sm font-bold text-dark/60">
                                 <span className="flex items-center gap-2"><Users className="h-4 w-4" /> {item.studentCount} Students</span>
                                 <span className="flex items-center gap-2"><Clock className="h-4 w-4" /> {formatDuration(item.scheduledStartAt, item.scheduledEndAt)} Workshop</span>
                              </div>
                           </div>

                           <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto">
                              {item.status !== 'live' ? (
                                <TutorLessonStartButton lessonId={item.id} status={item.status} />
                              ) : (
                                <Link href={`/dash/tutor/live/classroom?lessonId=${item.id}`} className="w-full sm:w-auto">
                                  <button className="w-full sm:w-auto h-12 sm:h-14 px-4 sm:px-8 bg-emerald-400 border-[3px] border-dark hover:bg-emerald-500 text-dark rounded-xl font-black flex items-center justify-center gap-2 shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none text-sm sm:text-base">
                                    <Video className="w-4 h-4 sm:w-5 sm:h-5 fill-current" /> Enter Classroom
                                  </button>
                                </Link>
                              )}
                              
                              {item.status !== 'live' && item.joinUrl && (
                                <Link href={`/dash/tutor/live/classroom?lessonId=${item.id}`} className="w-full sm:w-auto">
                                  <button className="w-full sm:w-auto h-12 sm:h-14 px-4 sm:px-6 bg-white border-[3px] border-dark hover:bg-slate-50 text-dark rounded-xl font-black shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none text-sm sm:text-base flex items-center justify-center">
                                    Enter Classroom
                                  </button>
                                </Link>
                              )}
                              <DeleteLessonButton lessonId={item.id} />
                           </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-16 text-center border-[3px] border-dashed border-dark/20 rounded-3xl bg-slate-50">
                    <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border-[3px] border-dark bg-white shadow-[4px_4px_0px_#060E1C]">
                      <BookOpen className="h-10 w-10 text-dark" />
                    </div>
                    <h3 className="text-xl font-black text-dark">No classes for today</h3>
                    <p className="mt-2 text-dark/60 text-sm font-semibold">Your schedule is currently clear. Enjoy the break!</p>
                  </div>
                )}
              </div>
            </section>

            {/* Sidebar Navigation & Tools */}
            <aside className="xl:col-span-4 space-y-6 sm:space-y-8 min-w-0">
              {/* 1-Click Live Class Warmup & Correction Pod Launch */}
              <div className="border-[3px] border-dark rounded-[20px] sm:rounded-3xl bg-gradient-to-br from-[#FFFDF2] to-[#FEF08A]/45 p-4 sm:p-5 md:p-6 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] space-y-3 min-w-0">
                <h3 className="text-lg font-black text-dark flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-dark" /> Class Warmup &amp; Correction Pod
                </h3>
                <p className="text-xs text-dark/75 font-semibold leading-relaxed">
                  Launch a quick 3-question warmup for your students or bring missed questions straight into the 3D Correction Pod.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/dash/tutor/builder?tool=quiz&warmup=1"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border-[2px] border-dark bg-yellow hover:bg-yellow/90 px-3 py-2.5 text-xs font-black text-dark shadow-[2px_2px_0px_#060E1C]"
                  >
                    ⚡ Quick 3-Q Warmup
                  </Link>
                  <Link
                    href="/dash/tutor/correction-pod"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border-[2px] border-dark bg-[#0A1628] hover:bg-navy px-3 py-2.5 text-xs font-black text-yellow shadow-[2px_2px_0px_#060E1C]"
                  >
                    <Users className="w-3.5 h-3.5" /> Correction Pod
                  </Link>
                </div>
              </div>

              {/* Broadcast Quick Action */}
              <div className="border-[3px] border-dark rounded-[20px] sm:rounded-3xl bg-blue-50 p-4 sm:p-5 md:p-8 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] min-w-0">
                <h3 className="text-xl font-black text-dark mb-2 flex items-center gap-2 break-words">
                  <Rocket className="h-5 w-5 text-dark" /> Quick Broadcast
                </h3>
                <p className="text-sm text-dark/70 font-semibold mb-6">Send an instant alert to your active students.</p>
                <TutorLiveContentPublisher />
              </div>

              {/* Live Student Activity & Quiz Results Feed */}
              <div className="border-[3px] border-dark rounded-[20px] sm:rounded-3xl bg-amber-50 p-4 sm:p-5 md:p-6 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] min-w-0">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-black text-dark flex items-center gap-2">
                    ⚡ Live Student Quiz Activity
                  </h3>
                  <span className="px-2 py-0.5 bg-emerald-300 text-dark border border-dark rounded-md text-[9px] font-black uppercase tracking-wider">
                    Realtime
                  </span>
                </div>
                <div className="space-y-3">
                  {liveQuizActivity.length > 0 ? (
                    liveQuizActivity.map((item) => {
                      const pct = Math.round((item.score / Math.max(1, item.total)) * 100);
                      return (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl bg-white border-[2px] border-dark shadow-[2px_2px_0px_#060E1C] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-black text-dark truncate">{item.studentName}</p>
                            <p className="text-[10px] font-bold text-dark/60 mt-0.5 truncate">{item.label}</p>
                          </div>
                          <span
                            className={`px-2.5 py-1 border font-black text-xs rounded-lg shadow-[1px_1px_0px_#060E1C] shrink-0 ${
                              pct >= 80
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                                : pct >= 60
                                  ? 'bg-yellow text-dark border-dark'
                                  : 'bg-rose-100 text-rose-900 border-rose-400'
                            }`}
                          >
                            {pct}% ({item.score}/{item.total})
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-5 rounded-xl bg-white border-[2px] border-dashed border-dark/25 text-center">
                      <p className="text-xs font-black text-dark">No quiz completions recorded yet</p>
                      <p className="text-[10px] font-semibold text-dark/60 mt-1">
                        Real student AI quiz and Spelling Bee scores appear here automatically as pupils practice.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Grading Queue Mini */}
              <div className="border-[3px] border-dark rounded-[20px] sm:rounded-3xl bg-white p-4 sm:p-5 md:p-8 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] min-w-0">
                <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
                   <h3 className="text-xl font-black text-dark flex items-center gap-2 break-words">
                     <ClipboardCheck className="h-5 w-5 shrink-0" /> Grading Queue
                   </h3>
                   <Link href="/dash/tutor/grading" className="text-xs font-black text-blue-600 hover:underline">View All</Link>
                </div>
                {dashboard.gradingQueue.length > 0 ? (
                  <div className="space-y-4">
                    {dashboard.gradingQueue.map((task) => (
                      <div key={task.id} className="p-4 rounded-xl bg-off-white border-[2px] border-dark shadow-[2px_2px_0px_#060E1C]">
                        <p className="text-sm font-black text-dark">{task.studentName}</p>
                        <p className="text-[10px] font-bold text-dark/60 mt-1 uppercase tracking-widest">{task.assignmentTitle}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center border-[2px] border-dashed border-dark/20 rounded-2xl">
                     <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
                     <p className="text-sm font-black text-dark">Queue is empty</p>
                  </div>
                )}
              </div>

              {/* Navigation Grid */}
              <div className="border-[3px] border-dark rounded-[20px] sm:rounded-3xl bg-white p-4 sm:p-5 md:p-8 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] min-w-0">
                 <h3 className="text-lg font-black text-dark mb-4 sm:mb-6 flex items-center gap-2 break-words">
                   <LayoutDashboard className="h-5 w-5 shrink-0" />
                   Quick Navigation
                 </h3>
                 <div className="grid grid-cols-1 gap-3">
                   {tutorSections.map((section) => (
                     <Link
                       key={section.title}
                       href={section.href}
                       className="group flex items-start justify-between gap-3 p-4 rounded-xl border-[2px] border-transparent hover:border-dark hover:bg-off-white hover:shadow-[3px_3px_0px_#060E1C] transition-all min-w-0"
                     >
                       <div className="flex min-w-0 items-center gap-4">
                          <div className={`h-12 w-12 flex items-center justify-center border-[2px] border-dark rounded-xl font-black ${section.color}`}>
                             <section.icon className="h-6 w-6" />
                          </div>
                          <div className="min-w-0">
                             <p className="text-sm font-black text-dark break-words">{section.title}</p>
                             <p className="text-[10px] font-bold text-dark/60 uppercase tracking-widest break-words">{section.description}</p>
                          </div>
                       </div>
                       <ArrowRight className="h-4 w-4 text-dark/40 transition-transform group-hover:translate-x-1 group-hover:text-dark" />
                     </Link>
                   ))}
                 </div>
              </div>

              {/* Support Box */}
              <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-3xl p-5 sm:p-10 bg-yellow shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] relative overflow-hidden min-w-0">
                 <Trophy className="h-8 w-8 sm:h-10 sm:w-10 text-dark mb-4 sm:mb-6" />
                 <h3 className="text-xl sm:text-2xl font-black mb-2 tracking-tight text-dark break-words">Tutor Elite</h3>
                 <p className="text-dark/80 text-sm font-semibold leading-relaxed">
                   Need assistance with your lessons or tools? Our team is available 24/7.
                 </p>
                 <Link href="/dash/tutor/messages" className="mt-8 w-full h-14 bg-white border-[3px] border-dark text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all flex items-center justify-center">
                   Get Support
                 </Link>
              </div>

              <DashboardFeedWidget
                title="Tutor Workflow Lanes"
                subtitle="These lanes show where review feedback, family communication, and publishing workflow alerts should surface."
                lanes={tutorFeedLanes}
              />
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
