'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarDays,
  CreditCard,
  MessageCircle,
  ClipboardList,
  Layers,
  LineChart,
  ShieldAlert,
  Users,
  Settings,
  ArrowRight,
  Sparkles,
  Brain,
  Glasses,
  Award,
  Volume2,
} from 'lucide-react';

import { SecurityPassCard } from '@/components/ui/SecurityPassCard';
import { CelebrationBanner } from '@/components/ui/CelebrationBanner';
import { speakGuidanceText } from '@/lib/voice/speak';
import { BankTransferPaymentCard } from '@/components/dashboards/BankTransferPaymentCard';
import { ParentReportCardModal } from '@/components/dashboards/parent/ParentReportCardModal';
import { Button } from '@/components/ui/button';
import DashboardFeedWidget from '@/components/dashboards/DashboardFeedWidget';
import { getFeedRulesForRole } from '@/lib/dashboard/feedRules';

type ParentChild = {
  userId: string;
  fullName: string | null;
  email?: string | null;
  uniqueCode?: string | null;
  relationship: string;
  gradeLevelCode: string;
  gradeLevelName: string;
  gradeBandCode: string;
  gradeBandName: string;
  schoolName: string | null;
};

type BillingSummary = {
  entitlement: {
    hasAccess: boolean;
    reason: string;
  };
  subscription: {
    id: string;
    status: string;
    currentPeriodEnd: string | null;
    planName: string | null;
    planAmountMinor: number | null;
    planCurrencyCode: string | null;
  } | null;
  invoices: Array<{
    id: string;
    status: string;
    amountDueMinor: number;
    amountPaidMinor: number;
    dueAt: string | null;
  }>;
};

type ChildSummary = {
  childUserId: string;
  alerts: Array<{
    id: string;
    title: string;
    detail: string;
  }>;
  upcomingLessons: number;
  attendanceRate: number | null;
  pendingAssignments: number;
  completionRate: number | null;
  activeClasses: number;
  gradedSubmissions: number;
  averageScore: number | null;
  snapshotCount: number;
  aiPracticeScores?: Array<{
    id: string;
    subject_name: string;
    topic: string;
    score: number;
    total_questions: number;
    created_at: string;
  }>;
};

type ParentInsight = {
  summary: string;
  praisePoints: string[];
  improvementAreas: string[];
  suggestedConversationStarter: string;
};

const formatPercent = (value: number | null) => (value != null ? `${Math.round(value)}%` : '--');

export default function ParentDashboardClient({
  parentUserId,
  parentEmail,
  parentUniqueCode,
  parentName,
  linkedChildren,
  billingSummary,
  childSummaries = [],
  feedCounts = {},
}: {
  parentUserId?: string;
  parentEmail?: string;
  parentUniqueCode?: string | null;
  parentName: string;
  linkedChildren: ParentChild[];
  billingSummary: BillingSummary | null;
  childSummaries?: ChildSummary[];
  feedCounts?: Record<string, number>;
}) {
  const [activeChildId, setActiveChildId] = useState<string>(linkedChildren[0]?.userId ?? '');
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);
  const [insightData, setInsightData] = useState<ParentInsight | null>(null);
  const [insightError, setInsightError] = useState('');
  const [showReportCardModal, setShowReportCardModal] = useState(false);
  const [childPasswordInput, setChildPasswordInput] = useState('');
  const [childPasswordSaving, setChildPasswordSaving] = useState(false);
  const [childPasswordNotice, setChildPasswordNotice] = useState<string | null>(null);

  const handleSetChildPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild || childPasswordInput.length < 6) {
      setChildPasswordNotice('Enter at least 6 characters for your child’s password.');
      return;
    }
    setChildPasswordSaving(true);
    setChildPasswordNotice(null);
    try {
      const res = await fetch('/api/parent/child-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: activeChild.userId,
          newPassword: childPasswordInput,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      setChildPasswordNotice(json.message || json.error || 'Password updated.');
      if (res.ok) setChildPasswordInput('');
    } catch {
      setChildPasswordNotice('Network error. Please retry.');
    } finally {
      setChildPasswordSaving(false);
    }
  };

  const activeChild = useMemo(
    () => linkedChildren.find((child) => child.userId === activeChildId) ?? linkedChildren[0] ?? null,
    [linkedChildren, activeChildId],
  );

  const activeSummary = useMemo(
    () => childSummaries.find((summary) => summary.childUserId === activeChild?.userId) ?? childSummaries[0] ?? null,
    [activeChild?.userId, childSummaries],
  );

  const invoices = billingSummary?.invoices ?? [];
  const subscription = billingSummary?.subscription;
  const latestInvoice = invoices[0] ?? null;
  const parentFeedLanes = getFeedRulesForRole('parent').map((rule) => ({
    ...rule,
    count: feedCounts[rule.feedKey] ?? 0,
  }));

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1680px] space-y-8 p-4 pb-24 sm:space-y-10 sm:p-8">
      {/* 🎂 AUTOMATED BIRTHDAY & WEDDING ANNIVERSARY CELEBRATION BANNER */}
      <CelebrationBanner
        userName={parentName.split(' ')[0] || 'Parent'}
        userRole="parent"
      />

      {/* Header Section */}
      <section className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
        <div className="p-5 sm:p-8 md:p-12 border-b-[4px] border-dark bg-blue-100">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 sm:gap-8">
            <div className="space-y-3 min-w-0">
              <span className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 border-[2px] sm:border-[3px] border-dark bg-white text-[9px] sm:text-[10px] tracking-[0.2em] font-black shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C]">
                {parentName.toUpperCase()} · PARENT PORTAL
              </span>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[0.92] text-dark break-words">
                {parentName}&apos;s Dashboard
              </h1>
              <p className="text-sm md:text-base font-semibold normal-case text-dark/70 max-w-xl break-words">
                Track each child with confidence, visibility, and control.
              </p>
            </div>
            <div className="grid w-full grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:gap-4 lg:w-auto min-w-0">
              <Link
                href="/dash/parent/messages"
                className="w-full sm:w-auto bg-yellow border-[2px] sm:border-[3px] border-dark text-slate-950 font-black rounded-xl shadow-[3px_3px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-4 sm:px-6 py-3.5 h-auto text-center justify-center whitespace-normal break-words inline-flex items-center"
              >
                Message Tutor
              </Link>
              <Link
                href="/dash/parent/children"
                className="w-full sm:w-auto bg-white border-[2px] sm:border-[3px] border-dark text-slate-950 font-black rounded-xl shadow-[3px_3px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-4 sm:px-6 py-3.5 h-auto text-center justify-center whitespace-normal break-words inline-flex items-center"
              >
                + Add Another Child
              </Link>
              <Link
                href="/dash/parent/children"
                className="w-full sm:w-auto bg-white border-[2px] sm:border-[3px] border-dark text-slate-950 font-black rounded-xl shadow-[3px_3px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-4 sm:px-6 py-3.5 h-auto text-center justify-center whitespace-normal break-words inline-flex items-center"
              >
                Manage Children
              </Link>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 bg-off-white flex flex-col items-start gap-4 sm:flex-row sm:flex-wrap sm:items-center min-w-0">
          <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-dark/60 shrink-0">
            <Users className="h-4 w-4" />
            Switch Child
          </span>
          {linkedChildren.length > 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              {linkedChildren.map((child) => (
                <button
                  key={child.userId}
                  type="button"
                  onClick={() => {
                    setActiveChildId(child.userId);
                    setInsightData(null);
                    setInsightError('');
                  }}
                  className={`rounded-xl border-[2px] sm:border-[3px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-black transition-all hover:translate-x-[1px] hover:translate-y-[1px] break-words whitespace-normal text-left cursor-pointer ${
                    activeChild?.userId === child.userId
                      ? 'border-dark bg-dark text-white shadow-[2px_2px_0px_#060E1C] sm:shadow-[3px_3px_0px_#060E1C] hover:shadow-none'
                      : 'border-dark bg-white text-dark shadow-[2px_2px_0px_#060E1C] sm:shadow-[3px_3px_0px_#060E1C] hover:shadow-none'
                  }`}
                >
                  {child.fullName ?? 'Unnamed Child'} <span className="opacity-60 font-bold ml-1 break-words">({child.gradeLevelName})</span>
                </button>
              ))}
              {activeChild && (
                <Link
                  href={`/dash/parent/ward/${activeChild.userId}`}
                  className="inline-flex items-center gap-2 rounded-xl border-[2px] sm:border-[3px] border-dark bg-yellow px-4 py-2 text-xs sm:text-sm font-black text-dark shadow-[3px_3px_0px_#060E1C] hover:bg-yellow-light transition-all"
                >
                  Preview {activeChild.fullName ?? 'Child'}&apos;s Classroom (View-Only)
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          ) : (
            <p className="text-xs font-bold text-dark/60">No children linked yet. Use Manage Children to add one.</p>
          )}
        </div>
      </section>

      {/* Weekly Proud Moment Audio & Snapshot Card */}
      {activeChild && (
        <section className="border-[3px] sm:border-[4px] border-dark rounded-[22px] sm:rounded-[28px] bg-gradient-to-r from-[#FFFDF2] via-[#FEF9C3]/65 to-[#ECFDF5] p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] flex flex-col md:flex-row md:items-center justify-between gap-4">
          {(() => {
            const childFirst = (activeChild.fullName || 'Your child').split(' ')[0];
            const gradedCount = activeSummary?.gradedSubmissions ?? 0;
            const aiQuizCount = activeSummary?.aiPracticeScores?.length ?? 0;
            const avgText = activeSummary?.averageScore != null ? `${Math.round(activeSummary.averageScore)}% average` : null;
            const hasActivity = gradedCount > 0 || aiQuizCount > 0;
            const spokenBadge = hasActivity
              ? `Hello ${parentName.split(' ')[0]}! This week ${childFirst} has completed ${gradedCount} graded assignments and ${aiQuizCount} practice checks${avgText ? ` with a ${avgText}` : ''}. Encourage their great focus today!`
              : `Hello ${parentName.split(' ')[0]}! ${childFirst} is ready to begin their first graded quiz or reading drill this week to unlock their Weekly Praise Badge.`;

            return (
              <>
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-dark bg-yellow px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-dark">
                      <Award className="w-3.5 h-3.5" /> Weekly Proud Moment · {childFirst}
                    </span>
                    {avgText && (
                      <span className="rounded-full border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-950">
                        {avgText}
                      </span>
                    )}
                  </div>
                  <p className="text-sm sm:text-base font-black text-dark">
                    {hasActivity
                      ? `${childFirst} completed ${gradedCount} graded task${gradedCount === 1 ? '' : 's'} and ${aiQuizCount} interactive study check${aiQuizCount === 1 ? '' : 's'}.`
                      : `${childFirst} is set up and ready for their first weekly milestone.`}
                  </p>
                  <p className="text-xs font-semibold text-dark/70">
                    {hasActivity
                      ? 'Tap the button to hear Tutor Edina read their personalized weekly praise note.'
                      : 'Once homework or an interactive quiz is submitted, their Weekly Praise Badge updates here automatically.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakGuidanceText(spokenBadge, { rate: 0.94 })}
                    className="inline-flex items-center gap-2 rounded-xl border-[2.5px] border-dark bg-emerald-400 hover:bg-emerald-500 px-4 py-2.5 text-xs font-black text-dark shadow-[3px_3px_0px_#060E1C] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" /> Tap to Hear Praise Badge
                  </button>
                  <Link
                    href={`/dash/parent/ward/${activeChild.userId}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border-[2.5px] border-dark bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-black text-dark"
                  >
                    View Classroom →
                  </Link>
                </div>
              </>
            );
          })()}
        </section>
      )}

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-12">
        {/* Child Snapshot */}
        <div className="xl:col-span-8 border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
          <div className="p-6 border-b-[4px] border-dark bg-amber-100">
            <h2 className="text-2xl font-black text-dark tracking-tight">
              {activeChild?.fullName ? `${activeChild.fullName}'s Snapshot` : 'Child Snapshot'}
            </h2>
          </div>
          <div className="p-6 sm:p-8">
            {activeChild ? (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl sm:rounded-2xl border-[2px] sm:border-[3px] border-dark bg-off-white p-4 sm:p-5 shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Child Name</p>
                    <p className="mt-1 text-xl font-black text-dark">{activeChild.fullName ?? 'Unnamed Child'}</p>
                  </div>
                  <div className="rounded-xl sm:rounded-2xl border-[2px] sm:border-[3px] border-dark bg-off-white p-4 sm:p-5 shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Grade</p>
                    <p className="mt-1 text-xl font-black text-dark">{activeChild.gradeLevelName}</p>
                  </div>
                  <div className="rounded-xl sm:rounded-2xl border-[2px] sm:border-[3px] border-dark bg-off-white p-4 sm:p-5 shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Learner Band</p>
                    <p className="mt-1 text-xl font-black text-dark">{activeChild.gradeBandName}</p>
                  </div>
                  <div className="rounded-xl sm:rounded-2xl border-[2px] sm:border-[3px] border-dark bg-off-white p-4 sm:p-5 shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">School</p>
                    <p className="mt-1 text-xl font-black text-dark truncate">{activeChild.schoolName ?? 'Not set'}</p>
                  </div>
                  {(activeChild.email || activeChild.uniqueCode) && (
                    <div className="sm:col-span-2 rounded-xl sm:rounded-2xl border-[2px] sm:border-[3px] border-dark bg-indigo-50 p-4 sm:p-5 shadow-[3px_3px_0px_#060E1C] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-900">
                            Child&apos;s Own Student Login (Use on Child&apos;s Device via /login)
                          </p>
                          {activeChild.email && (
                            <p className="text-xs font-bold text-dark break-all">
                              Student Sign-In Email:{' '}
                              <span className="font-mono font-black">{activeChild.email}</span>
                              {activeChild.email.endsWith('@edvoura.internal') ? (
                                <span className="ml-1.5 text-[10px] font-bold text-indigo-700">
                                  (Auto-created login username — no real inbox required)
                                </span>
                              ) : null}
                            </p>
                          )}
                          {activeChild.uniqueCode && (
                            <p className="text-xs font-bold text-dark">
                              Security Pass Code: <span className="font-mono font-black">{activeChild.uniqueCode}</span>
                            </p>
                          )}
                        </div>
                        <Link
                          href={`/dash/parent/ward/${activeChild.userId}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-yellow px-4 py-2 text-xs font-black text-dark shadow-[2px_2px_0px_#060E1C] hover:bg-yellow-light"
                        >
                          Preview {activeChild.fullName ?? 'Child'}&apos;s Classroom (View-Only)
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>

                      <form onSubmit={handleSetChildPassword} className="pt-2 border-t border-indigo-200 flex flex-wrap items-center gap-2">
                        <input
                          type="password"
                          minLength={6}
                          required
                          value={childPasswordInput}
                          onChange={(e) => setChildPasswordInput(e.target.value)}
                          placeholder="Set a login password for your child (min 6 chars)"
                          className="flex-1 min-w-[200px] rounded-lg border-2 border-dark bg-white px-3 py-1.5 text-xs font-bold text-dark"
                        />
                        <button
                          type="submit"
                          disabled={childPasswordSaving}
                          className="rounded-lg border-2 border-dark bg-dark text-yellow px-3.5 py-1.5 text-xs font-black hover:bg-navy disabled:opacity-50"
                        >
                          {childPasswordSaving ? 'Saving...' : 'Set Child Password'}
                        </button>
                      </form>
                      {childPasswordNotice && (
                        <p className="text-xs font-extrabold text-indigo-950">{childPasswordNotice}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Weekly Progress Report Digest */}
                <div className="rounded-2xl border-[3px] border-dark bg-emerald-50 p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C]">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b-[2px] border-dark pb-4">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">
                        Automated Guardian Report
                      </span>
                      <h3 className="text-xl font-black text-dark">Weekly Progress Digest</h3>
                    </div>
                    <span className="rounded-lg border-[1.5px] border-dark bg-emerald-200 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-dark">
                      Ready to Share
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border-[2px] border-dark bg-white p-3 text-center">
                      <p className="text-[9px] font-black uppercase tracking-wider text-dark/50">Quiz Score Avg</p>
                      <p className="text-lg font-black text-dark mt-0.5">{formatPercent(activeSummary?.averageScore ?? null)}</p>
                    </div>
                    <div className="rounded-xl border-[2px] border-dark bg-white p-3 text-center">
                      <p className="text-[9px] font-black uppercase tracking-wider text-dark/50">Attendance</p>
                      <p className="text-lg font-black text-dark mt-0.5">{formatPercent(activeSummary?.attendanceRate ?? null)}</p>
                    </div>
                    <div className="rounded-xl border-[2px] border-dark bg-white p-3 text-center">
                      <p className="text-[9px] font-black uppercase tracking-wider text-dark/50">Graded Work</p>
                      <p className="text-lg font-black text-dark mt-0.5">{activeSummary?.gradedSubmissions ?? 0}</p>
                    </div>
                    <div className="rounded-xl border-[2px] border-dark bg-white p-3 text-center">
                      <p className="text-[9px] font-black uppercase tracking-wider text-dark/50">Active Classes</p>
                      <p className="text-lg font-black text-dark mt-0.5">{activeSummary?.activeClasses ?? 0}</p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setShowReportCardModal(true)}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border-[2px] border-dark bg-yellow px-4 py-2.5 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all cursor-pointer"
                    >
                      🖨️ View &amp; Print Official Report Card
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const childName = activeChild.fullName ?? 'Learner';
                        const scoreStr = formatPercent(activeSummary?.averageScore ?? null);
                        const text = `📊 *EDVOURA ACADEMIC DIGEST FOR ${childName.toUpperCase()}*\nGrade: ${activeChild.gradeLevelName}\nAverage Quiz Score: ${scoreStr}\nGraded Submissions: ${activeSummary?.gradedSubmissions ?? 0}\nAttendance Rate: ${formatPercent(activeSummary?.attendanceRate ?? null)}\n\nKeep up the great effort on Edvoura Learning Hub! 🚀`;
                        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
                        window.open(url, '_blank');
                      }}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border-[2px] border-dark bg-green-400 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all cursor-pointer"
                    >
                      📲 Share on WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const childName = activeChild.fullName ?? 'Learner';
                        const scoreStr = formatPercent(activeSummary?.averageScore ?? null);
                        const text = `EDVOURA ACADEMIC DIGEST FOR ${childName.toUpperCase()}\nGrade: ${activeChild.gradeLevelName}\nAverage Quiz Score: ${scoreStr}\nGraded Submissions: ${activeSummary?.gradedSubmissions ?? 0}\nAttendance Rate: ${formatPercent(activeSummary?.attendanceRate ?? null)}\n\nReport generated by Edvoura Learning Hub Parent Portal.`;
                        void navigator.clipboard.writeText(text);
                        alert('Weekly Progress Report copied to clipboard!');
                      }}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border-[2px] border-dark bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all cursor-pointer"
                    >
                      📋 Copy Digest
                    </button>
                  </div>
                </div>

                {/* Subject Strength Breakdown Meter */}
                <div className="rounded-2xl border-[3px] border-dark bg-white p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C]">
                  <div className="flex items-center justify-between border-b-[2px] border-dark pb-3">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/50">Curriculum Performance</span>
                      <h3 className="text-xl font-black text-dark">Subject Mastery Breakdown</h3>
                    </div>
                    <Link
                      href="/dash/parent/messages"
                      className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-yellow px-3 py-1.5 text-xs font-black uppercase tracking-wider text-dark shadow-[2px_2px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
                    >
                      💬 Message Class Tutor
                    </Link>
                  </div>

                  <div className="mt-4 space-y-3">
                    {activeSummary?.aiPracticeScores && activeSummary.aiPracticeScores.length > 0 ? (
                      Object.entries(
                        activeSummary.aiPracticeScores.reduce<Record<string, { sum: number; count: number }>>((acc, s) => {
                          const subj = s.subject_name || 'General Studies';
                          const pct = s.total_questions > 0 ? Math.round((s.score / s.total_questions) * 100) : s.score;
                          const prev = acc[subj] ?? { sum: 0, count: 0 };
                          acc[subj] = { sum: prev.sum + pct, count: prev.count + 1 };
                          return acc;
                        }, {}),
                      ).map(([subject, stat]) => {
                        const pct = Math.round(stat.sum / Math.max(1, stat.count));
                        const barColor = pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-400' : 'bg-rose-400';
                        const labelColor = pct >= 80 ? 'text-emerald-600' : pct >= 60 ? 'text-amber-600' : 'text-rose-600';
                        return (
                          <div key={subject}>
                            <div className="flex justify-between text-xs font-bold text-dark mb-1">
                              <span>{subject}</span>
                              <span className={`font-black ${labelColor}`}>{pct}%</span>
                            </div>
                            <div className="h-2.5 w-full rounded-full border border-dark bg-off-white overflow-hidden">
                              <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, Math.max(4, pct))}%` }} />
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="rounded-xl border-[2px] border-dashed border-dark/20 bg-off-white p-4 text-center text-xs font-bold text-dark/55">
                        No graded subject assessments recorded yet for {activeChild.fullName ?? 'your child'}.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl sm:rounded-2xl border-[2px] sm:border-[3px] border-dashed border-dark/20 bg-slate-50 p-6 sm:p-8 text-center text-xs sm:text-sm font-bold text-dark/60 break-words">
                Add a child profile to unlock this parent dashboard.
              </div>
            )}
          </div>
        </div>

        {/* Alerts & Activity Sidebar */}
        <div className="xl:col-span-4 space-y-8">
          {/* Notifications (Alerts) */}
          <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
            <div className="p-6 border-b-[4px] border-dark bg-rose-100 flex items-center justify-between">
              <h2 className="text-2xl font-black text-dark tracking-tight">Alerts</h2>
              <div className="h-10 w-10 bg-white border-[3px] border-dark rounded-xl flex items-center justify-center shadow-[2px_2px_0px_#060E1C]">
                <Bell className="h-5 w-5 text-dark" />
              </div>
            </div>
            <div className="p-6 space-y-4">
              {activeSummary?.alerts && activeSummary.alerts.length > 0 ? (
                activeSummary.alerts.map((alertItem) => (
                  <div key={alertItem.id} className="rounded-xl sm:rounded-2xl border-[2px] sm:border-[3px] border-dark bg-rose-50 p-4 shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] min-w-0 break-words">
                    <p className="flex items-center gap-2 text-xs sm:text-sm font-black text-rose-600 uppercase tracking-widest break-words">
                      <ShieldAlert className="h-4 w-4" />
                      {alertItem.title}
                    </p>
                    <p className="mt-2 text-sm font-bold text-dark/80">{alertItem.detail}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border-[3px] border-dashed border-dark/20 bg-slate-50 p-6 text-center text-sm font-bold text-dark/60">
                  No active alerts for {activeChild?.fullName ?? 'child'}.
                </div>
              )}
            </div>
          </div>

          {/* AI Practice Activity Section */}
          {activeSummary?.aiPracticeScores && activeSummary.aiPracticeScores.length > 0 && (
            <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
              <div className="p-6 border-b-[4px] border-dark bg-emerald-100 flex items-center justify-between">
                <h2 className="text-2xl font-black text-dark tracking-tight flex items-center gap-2">
                  <Brain className="h-6 w-6 text-emerald-600" /> Recent AI Practice
                </h2>
              </div>
              <div className="p-6 space-y-4">
                {activeSummary.aiPracticeScores.slice(0, 3).map((score) => (
                  <div key={score.id} className="flex items-center justify-between p-4 rounded-xl border-[2px] border-dark bg-off-white shadow-[4px_4px_0px_#060E1C]">
                    <div className="min-w-0">
                      <p className="font-black text-sm text-dark truncate">{score.topic}</p>
                      <p className="text-[10px] font-black uppercase tracking-widest text-dark/40">{score.subject_name}</p>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <p className="text-lg font-black text-dark">{score.score}/{score.total_questions}</p>
                      <p className="text-[10px] font-bold text-dark/40">{new Date(score.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edvoura AI Insights Section (Full Width) */}
      {activeChild && activeSummary && (
        <div id="ai-insights" className="scroll-mt-24 border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
          <div className="p-6 border-b-[4px] border-dark bg-yellow/20 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-white border-[3px] border-dark rounded-xl flex items-center justify-center shadow-[2px_2px_0px_#060E1C]">
                <Sparkles className="h-5 w-5 text-yellow-600" />
              </div>
              <h2 className="text-2xl font-black text-dark tracking-tight">Edvoura AI Weekly Insights</h2>
            </div>
            
            <button
              type="button"
              disabled={isGeneratingInsight}
              onClick={async () => {
                setIsGeneratingInsight(true);
                setInsightError('');
                try {
                  const res = await fetch('/api/ai/parent-report', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      childName: activeChild.fullName ?? 'Your child',
                      reportPeriod: 'This Week',
                      performanceSummary: `Attendance: ${activeSummary.attendanceRate ?? 0}%, Avg Score: ${activeSummary.averageScore ?? 0}%, Completed: ${activeSummary.completionRate ?? 0}%`,
                      highlights:
                        activeSummary.gradedSubmissions > 0
                          ? [`${activeSummary.gradedSubmissions} graded submission(s) recorded`]
                          : [],
                      concerns: activeSummary.alerts.map(a => a.detail)
                    }),
                  });
                  const data = await res.json();
                  if (res.ok) {
                    setInsightData(data.content);
                  } else {
                    setInsightError(data.error || 'Failed to generate insight.');
                  }
                } catch (err: unknown) {
                  setInsightError(err instanceof Error ? err.message : 'Unknown error');
                } finally {
                  setIsGeneratingInsight(false);
                }
              }}
              className="w-full sm:w-auto bg-yellow border-[2px] sm:border-[3px] border-dark text-slate-950 font-black rounded-xl shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-4 sm:px-6 py-3 h-auto whitespace-normal break-words cursor-pointer"
            >
              {isGeneratingInsight ? 'Edvoura AI is analyzing...' : 'Generate AI Report'}
            </button>
          </div>
          
          {(insightData || insightError) && (
            <div className="p-6 sm:p-8 bg-blue-50/50">
              {insightError ? (
                <p className="text-rose-600 font-bold">{insightError}</p>
              ) : insightData ? (
                <div className="space-y-6">
                  <p className="text-lg font-bold text-dark/80 leading-relaxed">
                    {insightData.summary}
                  </p>
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border-[3px] border-dark bg-emerald-100 p-5 shadow-[4px_4px_0px_#060E1C]">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60 mb-3">Highlights</p>
                      <ul className="list-disc pl-5 space-y-1 font-bold text-dark text-sm">
                        {insightData.praisePoints.map((point: string, i: number) => (
                          <li key={i}>{point}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl border-[3px] border-dark bg-amber-100 p-5 shadow-[4px_4px_0px_#060E1C]">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60 mb-3">Areas to Focus On</p>
                      <ul className="list-disc pl-5 space-y-1 font-bold text-dark text-sm">
                        {insightData.improvementAreas.map((point: string, i: number) => (
                          <li key={i}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="rounded-2xl border-[3px] border-dark bg-white p-5 shadow-[4px_4px_0px_#060E1C]">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60 mb-3">Suggested Question to ask your child</p>
                    <p className="font-bold text-dark italic">&quot;{insightData.suggestedConversationStarter}&quot;</p>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      )}

            {/* Curriculum & Learning Tools */}
      <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
        <div className="p-6 border-b-[4px] border-dark bg-amber-100 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Curriculum Standards</span>
            <h2 className="text-2xl font-black text-dark tracking-tight">Interactive Learning Hub</h2>
          </div>
          <span className="rounded-lg border-[2px] border-dark bg-yellow px-3 py-1 text-[10px] font-black uppercase tracking-wider text-dark shadow-[2px_2px_0px_#060E1C]">
            Parent Tools
          </span>
        </div>
        <div className="p-6 sm:p-8 grid gap-4 sm:grid-cols-2">
          <Link
            href="/roadmap"
            className="group rounded-2xl border-[3px] border-dark bg-yellow/15 p-5 shadow-[4px_4px_0px_#060E1C] hover:bg-yellow/30 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="rounded-lg border-[2px] border-dark bg-yellow px-2.5 py-1 text-[10px] font-black uppercase text-dark">Curriculum</span>
              <span className="text-xs font-black text-dark group-hover:translate-x-1 transition-transform">Explore →</span>
            </div>
            <h3 className="text-lg font-black text-dark">Curriculum Skill Roadmap</h3>
            <p className="mt-1 text-xs font-semibold text-dark/70">
              Explore 1,860+ K-12 micro-topics across 8 subjects with foundational prerequisites, unlocks, and tutor diagnostic questions.
            </p>
          </Link>
          <Link
            href="/vocabulary"
            className="group rounded-2xl border-[3px] border-dark bg-sky-50 p-5 shadow-[4px_4px_0px_#060E1C] hover:bg-sky-100 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="rounded-lg border-[2px] border-dark bg-sky-200 px-2.5 py-1 text-[10px] font-black uppercase text-dark">Vocabulary</span>
              <span className="text-xs font-black text-dark group-hover:translate-x-1 transition-transform">Explore →</span>
            </div>
            <h3 className="text-lg font-black text-dark">Illustrated Vocabulary Atlas</h3>
            <p className="mt-1 text-xs font-semibold text-dark/70">
              Browse 7,290+ illustrated vocabulary words with CEFR levels, UK/US pronunciation audio, definitions, and sentence examples.
            </p>
          </Link>
        </div>
      </div>

      {/* Direct Bank Transfer & Instant Invoice Generator */}
      <BankTransferPaymentCard parentName={parentName} />

      <SecurityPassCard
        fullName={parentName}
        email={parentEmail ?? 'parent@edvoura.com'}
        userId={parentUserId ?? 'parent-user-default'}
        canonicalUniqueCode={parentUniqueCode}
        role="parent"
      />

      <DashboardFeedWidget
        title="Parent Inbox Lanes"
        subtitle="Track live progress alerts, tutor messages, and school announcements for your family."
        lanes={parentFeedLanes}
      />

      <div className="grid gap-6 sm:gap-8 lg:grid-cols-2">
        {/* Lessons & Attendance */}
        <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
          <div className="p-6 border-b-[4px] border-dark bg-yellow/20 flex items-center gap-3">
            <CalendarDays className="h-6 w-6 text-dark" />
            <h2 className="text-2xl font-black text-dark tracking-tight">Lessons & Attendance</h2>
          </div>
          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border-[3px] border-dark bg-off-white p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Upcoming Lessons</p>
                <p className="mt-2 text-4xl font-black text-dark">{activeSummary?.upcomingLessons ?? 0}</p>
              </div>
              <div className="rounded-2xl border-[3px] border-dark bg-emerald-100 p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Attendance Rate</p>
                <p className="mt-2 text-4xl font-black text-emerald-800">{formatPercent(activeSummary?.attendanceRate ?? null)}</p>
              </div>
            </div>
            <Link href="/dash/parent/monitor" className="flex items-center justify-between rounded-xl border-[3px] border-dark bg-dark text-white px-5 py-4 text-sm font-black hover:bg-yellow hover:text-dark shadow-[4px_4px_0px_#060E1C] hover:shadow-[4px_4px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] transition-all hover:shadow-none active:scale-95">
              <span>View Timetable & History</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>

        {/* Homework & Progress */}
        <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
          <div className="p-6 border-b-[4px] border-dark bg-blue-100 flex items-center gap-3">
            < BookOpen className="h-6 w-6 text-dark" />
            <h2 className="text-2xl font-black text-dark tracking-tight">Homework & Progress</h2>
          </div>
          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border-[3px] border-dark bg-off-white p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Assignments Due</p>
                <p className="mt-2 text-4xl font-black text-dark">{activeSummary?.pendingAssignments ?? 0}</p>
              </div>
              <div className="rounded-2xl border-[3px] border-dark bg-blue-100 p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Completion Rate</p>
                <p className="mt-2 text-4xl font-black text-blue-800">{formatPercent(activeSummary?.completionRate ?? null)}</p>
              </div>
            </div>
            <Link href="/dash/parent/reports" className="flex items-center justify-between rounded-xl border-[3px] border-dark bg-dark text-white px-5 py-4 text-sm font-black hover:bg-yellow hover:text-dark shadow-[4px_4px_0px_#060E1C] hover:shadow-[4px_4px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] transition-all hover:shadow-none active:scale-95">
              <span>Review Grades & Reports</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-6 sm:gap-8 lg:grid-cols-3">
        {/* Rewards & Engagement */}
        <div className="lg:col-span-2 border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
          <div className="p-6 border-b-[4px] border-dark bg-yellow/20 flex items-center gap-3">
            <LineChart className="h-6 w-6 text-dark" />
            <h2 className="text-2xl font-black text-dark tracking-tight">Progress Signals</h2>
          </div>
          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border-[3px] border-dark bg-purple-100 p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">
                  <ClipboardList className="h-4 w-4" /> Graded Work
                </p>
                <p className="mt-2 text-3xl font-black text-dark">{activeSummary?.gradedSubmissions ?? 0}</p>
              </div>
              <div className="rounded-2xl border-[3px] border-dark bg-blue-100 p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">
                  <Layers className="h-4 w-4" /> Active Classes
                </p>
                <p className="mt-2 text-3xl font-black text-dark">{activeSummary?.activeClasses ?? 0}</p>
              </div>
              <div className="rounded-2xl border-[3px] border-dark bg-rose-100 p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">
                  <BookOpen className="h-4 w-4" /> Avg Score
                </p>
                <p className="mt-2 text-3xl font-black text-dark">{formatPercent(activeSummary?.averageScore ?? null)}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border-[3px] border-dark bg-off-white p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Unread Alerts</p>
                <p className="mt-2 text-2xl font-black text-dark">{activeSummary?.alerts.length ?? 0}</p>
              </div>
              <div className="rounded-2xl border-[3px] border-dark bg-off-white p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Progress Snapshots</p>
                <p className="mt-2 text-2xl font-black text-dark">{activeSummary?.snapshotCount ?? 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Billing */}
        <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
          <div className="p-6 border-b-[4px] border-dark bg-emerald-100 flex items-center gap-3">
            <CreditCard className="h-6 w-6 text-dark" />
            <h2 className="text-2xl font-black text-dark tracking-tight">Billing</h2>
          </div>
          <div className="p-6 sm:p-8 space-y-6">
            <div className="space-y-4">
              <div className="rounded-2xl border-[3px] border-dark bg-white p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Plan</p>
                <p className="mt-1 text-lg font-black text-dark">{subscription?.planName ?? 'No active plan'}</p>
                <p className="mt-1 text-xs font-bold text-dark/60">Status: {subscription?.status ?? 'inactive'}</p>
              </div>
              <div className="rounded-2xl border-[3px] border-dark bg-white p-5 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Latest Invoice</p>
                <p className="mt-1 text-xl font-black text-dark">
                  {latestInvoice
                    ? `${(latestInvoice.amountDueMinor / 100).toLocaleString()} ${subscription?.planCurrencyCode ?? 'NGN'}`
                    : 'No invoice yet'}
                </p>
                <p className={`mt-1 inline-flex rounded-md border-[2px] border-dark px-2 py-1 text-[10px] font-black uppercase tracking-widest ${latestInvoice?.status === 'paid' ? 'bg-emerald-300 text-dark' : 'bg-slate-200 text-dark'}`}>{latestInvoice?.status ?? 'n/a'}</p>
              </div>
            </div>
            <Link href="/dash/parent/billing" className="flex items-center justify-between rounded-xl border-[3px] border-dark bg-dark text-white px-5 py-4 text-sm font-black hover:bg-yellow hover:text-dark shadow-[4px_4px_0px_#060E1C] hover:shadow-[4px_4px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] transition-all hover:shadow-none active:scale-95">
              <span>Manage Subscription</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-6 sm:gap-8 lg:grid-cols-2">
        {/* Messages */}
        <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
          <div className="p-6 border-b-[4px] border-dark bg-sky-100 flex items-center gap-3">
            <MessageCircle className="h-6 w-6 text-dark" />
            <h2 className="text-2xl font-black text-dark tracking-tight">Messages</h2>
          </div>
          <div className="p-6 sm:p-8">
            <p className="text-sm font-bold text-dark/70 mb-6">
              Message tutors for lesson concerns, progress checks, and support follow-up.
            </p>
            <Link
              href="/dash/parent/messages"
              className="bg-yellow border-[3px] border-dark text-slate-950 font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-6 py-4 h-auto w-full flex justify-between items-center"
            >
              <span>Open Parent Messaging</span>
              <ArrowRight className="h-5 w-5 text-slate-950" />
            </Link>
          </div>
        </div>

        {/* Settings */}
        <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
          <div className="p-6 border-b-[4px] border-dark bg-slate-100 flex items-center gap-3">
            <Settings className="h-6 w-6 text-dark" />
            <h2 className="text-2xl font-black text-dark tracking-tight">Consent &amp; Settings</h2>
          </div>
          <div className="p-6 sm:p-8 space-y-3">
            <p className="text-sm font-bold text-dark/70 mb-4">
              Keep account preferences, alerts, avatar, and child access controls up to date.
            </p>
            <Link
              href="/dash/profile"
              className="bg-white border-[3px] border-dark text-slate-950 font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-6 py-4 h-auto w-full flex justify-between items-center"
            >
              <span>Manage Consent &amp; Guardian Controls</span>
              <ArrowRight className="h-5 w-5 text-slate-950" />
            </Link>
            <Link
              href="/anatomy-lab"
              className="bg-purple-100 border-[3px] border-dark text-slate-950 font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-6 py-3.5 h-auto w-full flex justify-between items-center"
            >
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm">
                <Glasses className="h-4 w-4 text-purple-800" />
                Explore Interactive 3D &amp; VR STEM Discovery Lab
              </span>
              <ArrowRight className="h-5 w-5 text-slate-950" />
            </Link>
          </div>
        </div>
      </div>

      {showReportCardModal && activeChild ? (
        <ParentReportCardModal
          childName={activeChild.fullName ?? 'Learner'}
          gradeLevel={activeChild.gradeLevelName}
          averageScore={formatPercent(activeSummary?.averageScore ?? null)}
          attendanceRate={formatPercent(activeSummary?.attendanceRate ?? null)}
          subjectBreakdown={
            activeSummary?.aiPracticeScores && activeSummary.aiPracticeScores.length > 0
              ? activeSummary.aiPracticeScores.map((s) => ({
                  subject: `${s.subject_name} (${s.topic})`,
                  score: s.total_questions > 0 ? Math.round((s.score / s.total_questions) * 100) : s.score,
                  feedback: `Completed practice quiz (${s.score}/${s.total_questions}).`,
                }))
              : []
          }
          onClose={() => setShowReportCardModal(false)}
        />
      ) : null}
    </div>
  );
}
