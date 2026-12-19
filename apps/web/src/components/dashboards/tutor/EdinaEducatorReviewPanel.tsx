'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { ApprovedEddyQuestion } from '@/lib/edina/podcastOrchestrator';

type LessonPlanRow = {
  id: string;
  space: string;
  grade_level_code: string;
  subject: string;
  topic: string;
  title: string;
  eddy_questions: ApprovedEddyQuestion[];
  educator_approved: boolean;
  status: string;
};

type SessionRow = {
  id: string;
  student_user_id: string;
  space: string;
  mode: string;
  subject: string;
  topic: string;
  snap_stage: string;
  mastery_score: number;
  status: string;
  updated_at: string;
};

type SessionMsg = {
  id: string;
  sender_role: string;
  content: string;
  created_at: string;
};

type SafeguardingFlagRow = {
  id: string;
  space: string;
  age_band: string;
  severity: string;
  category: string;
  trigger_excerpt: string;
  country_code: string;
  status: string;
  created_at: string;
};

export default function EdinaEducatorReviewPanel({
  isAdmin = false,
  isApprovedTutor = false,
}: {
  isAdmin?: boolean;
  isApprovedTutor?: boolean;
}) {
  const [tab, setTab] = useState<'eddy_queue' | 'transcripts' | 'safeguarding'>('eddy_queue');
  const [plans, setPlans] = useState<LessonPlanRow[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [studentNames, setStudentNames] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<SafeguardingFlagRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Draft Eddy questions form
  const [draftSubject, setDraftSubject] = useState('Mathematics');
  const [draftTopic, setDraftTopic] = useState('Fractions and Equivalent Parts');
  const [draftSummary, setDraftSummary] = useState(
    'Numerator represents equal parts taken; denominator represents total equal parts.',
  );
  const [draftSpace, setDraftSpace] = useState('builder');
  const [drafting, setDrafting] = useState(false);

  // Selected session transcript + feedback
  const [selectedSession, setSelectedSession] = useState<SessionRow | null>(null);
  const [sessionMessages, setSessionMessages] = useState<SessionMsg[]>([]);
  const [accuracyFlag, setAccuracyFlag] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [overrideText, setOverrideText] = useState('');

  const loadData = async () => {
    try {
      const res = await fetch('/api/tutor/edina-review');
      if (!res.ok) return;
      const data = await res.json();
      setPlans(Array.isArray(data.lessonPlans) ? data.lessonPlans : []);
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
      setFlags(Array.isArray(data.safeguardingFlags) ? data.safeguardingFlags : []);
      const nameMap: Record<string, string> = {};
      for (const p of data.studentProfiles ?? []) {
        nameMap[p.id] = p.full_name || 'Learner';
      }
      setStudentNames(nameMap);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleDraftEddyQuestions = async () => {
    setDrafting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/edina/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'draft_eddy_questions',
          requestedSpace: draftSpace,
          subject: draftSubject,
          topic: draftTopic,
          taughtSummary: draftSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Could not draft Eddy questions.');
        return;
      }
      setStatusMsg('Draft Eddy questions saved as pending educator review.');
      await loadData();
    } finally {
      setDrafting(false);
    }
  };

  const handleApprovePlan = async (planId: string) => {
    setStatusMsg(null);
    const res = await fetch('/api/edina/podcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'approve_lesson_plan',
        lessonPlanId: planId,
      }),
    });
    if (res.ok) {
      setStatusMsg('Lesson plan & Eddy question set approved for live podcast classes.');
      await loadData();
    }
  };

  const handleOpenSession = async (session: SessionRow) => {
    setSelectedSession(session);
    const res = await fetch(`/api/tutor/edina-review?sessionId=${encodeURIComponent(session.id)}`);
    if (res.ok) {
      const data = await res.json();
      setSessionMessages(Array.isArray(data.messages) ? data.messages : []);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!selectedSession) return;
    const res = await fetch('/api/tutor/edina-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'submit_feedback',
        sessionId: selectedSession.id,
        studentUserId: selectedSession.student_user_id,
        rating: accuracyFlag ? 2 : 5,
        accuracyFlag,
        notes: reviewNotes,
        overrideContent: overrideText,
      }),
    });
    if (res.ok) {
      setStatusMsg('Educator review & override saved.');
      setReviewNotes('');
      setOverrideText('');
      setAccuracyFlag(false);
    }
  };

  const handleResolveFlag = async (flagId: string) => {
    const res = await fetch('/api/tutor/edina-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'resolve_safeguarding',
        flagId,
        status: 'resolved',
      }),
    });
    if (res.ok) {
      setStatusMsg('Safeguarding flag marked resolved.');
      await loadData();
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 pb-16">
      <section className="rounded-[26px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-black text-dark">
              Edina &amp; Eddy Human-in-the-Loop Review Studio
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-dark/70">
              Approve Eddy&apos;s podcast questions before live sessions, audit Edina transcripts, and log pedagogical overrides.
            </p>
          </div>
          {!isApprovedTutor && !isAdmin && (
            <span className="rounded-xl border-2 border-dark bg-amber-100 px-3 py-1.5 text-xs font-black text-dark">
              Pending Tutor Approval
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('eddy_queue')}
            className={`rounded-xl border-2 border-dark px-4 py-2 text-xs font-black uppercase cursor-pointer ${
              tab === 'eddy_queue' ? 'bg-yellow text-dark' : 'bg-off-white text-dark'
            }`}
          >
            <Sparkles className="inline h-3.5 w-3.5 mr-1" /> Eddy Question Approval ({plans.filter((p) => !p.educator_approved).length} pending)
          </button>
          <button
            type="button"
            onClick={() => setTab('transcripts')}
            className={`rounded-xl border-2 border-dark px-4 py-2 text-xs font-black uppercase cursor-pointer ${
              tab === 'transcripts' ? 'bg-yellow text-dark' : 'bg-off-white text-dark'
            }`}
          >
            <MessageSquare className="inline h-3.5 w-3.5 mr-1" /> Session Transcripts ({sessions.length})
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setTab('safeguarding')}
              className={`rounded-xl border-2 border-dark px-4 py-2 text-xs font-black uppercase cursor-pointer ${
                tab === 'safeguarding' ? 'bg-rose-200 text-dark' : 'bg-off-white text-dark'
              }`}
            >
              <ShieldAlert className="inline h-3.5 w-3.5 mr-1" /> Safeguarding Flags ({flags.filter((f) => f.status === 'open').length})
            </button>
          )}
        </div>
      </section>

      {statusMsg && (
        <div className="rounded-2xl border-2 border-dark bg-emerald-100 px-4 py-3 text-xs sm:text-sm font-bold text-dark">
          {statusMsg}
        </div>
      )}

      {tab === 'eddy_queue' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-5 rounded-[24px] border-[3px] border-dark bg-white p-5 shadow-[5px_5px_0px_#060E1C] space-y-3">
            <h2 className="font-heading text-lg font-black text-dark">
              Draft Eddy Question Set (Held for Approval)
            </h2>
            <select
              value={draftSpace}
              onChange={(e) => setDraftSpace(e.target.value)}
              className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-bold text-dark"
            >
              <option value="explorer">Explorer (Grades 1–3)</option>
              <option value="builder">Builder (Grades 4–6)</option>
              <option value="achiever">Achiever (Grades 7–12)</option>
              <option value="exam_prep">Exam Prep Class</option>
              <option value="adult_education">Adult Education</option>
            </select>
            <input
              type="text"
              value={draftSubject}
              onChange={(e) => setDraftSubject(e.target.value)}
              placeholder="Subject"
              className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-bold text-dark"
            />
            <input
              type="text"
              value={draftTopic}
              onChange={(e) => setDraftTopic(e.target.value)}
              placeholder="Topic"
              className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-bold text-dark"
            />
            <textarea
              rows={3}
              value={draftSummary}
              onChange={(e) => setDraftSummary(e.target.value)}
              placeholder="Summary of taught lesson content..."
              className="w-full rounded-xl border-2 border-dark bg-off-white p-3 text-xs font-semibold text-dark"
            />
            <button
              type="button"
              disabled={drafting}
              onClick={handleDraftEddyQuestions}
              className="rounded-xl border-2 border-dark bg-yellow px-4 py-2.5 text-xs font-black uppercase text-dark cursor-pointer"
            >
              {drafting ? 'Generating Draft...' : 'Generate Eddy Draft for Review'}
            </button>
          </section>

          <section className="xl:col-span-7 space-y-4">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-[24px] border-[3px] border-dark bg-white p-5 shadow-[5px_5px_0px_#060E1C] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="rounded-lg border border-dark bg-off-white px-2 py-0.5 text-[10px] font-black uppercase text-dark mr-2">
                      {plan.space}
                    </span>
                    <span
                      className={`rounded-lg border border-dark px-2 py-0.5 text-[10px] font-black uppercase ${
                        plan.educator_approved ? 'bg-emerald-200 text-dark' : 'bg-amber-200 text-dark'
                      }`}
                    >
                      {plan.educator_approved ? 'Approved Live' : 'Pending Educator Approval'}
                    </span>
                    <h3 className="font-black text-dark mt-1">{plan.title}</h3>
                  </div>
                  {!plan.educator_approved && (
                    <button
                      type="button"
                      onClick={() => handleApprovePlan(plan.id)}
                      className="inline-flex items-center gap-1 rounded-xl border-2 border-dark bg-emerald-400 px-3 py-1.5 text-xs font-black uppercase text-dark cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Publish
                    </button>
                  )}
                </div>
                <ul className="space-y-1.5 text-xs font-semibold text-dark/85">
                  {(Array.isArray(plan.eddy_questions) ? plan.eddy_questions : []).map((q, i) => (
                    <li key={i} className="rounded-xl border border-dark/20 bg-off-white p-2.5">
                      <span className="font-black uppercase text-navy mr-1">[{q.questionType}]</span>
                      {q.question}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'transcripts' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-5 space-y-2.5">
            {sessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleOpenSession(s)}
                className={`w-full text-left rounded-2xl border-2 border-dark p-4 cursor-pointer ${
                  selectedSession?.id === s.id ? 'bg-yellow/35' : 'bg-white'
                }`}
              >
                <p className="text-xs font-black text-dark">
                  {studentNames[s.student_user_id] || 'Learner'} · {s.subject}
                </p>
                <p className="text-sm font-bold text-navy">{s.topic}</p>
                <p className="text-[11px] font-semibold text-dark/65">
                  {s.space} · {s.mode} · Mastery {s.mastery_score}%
                </p>
              </button>
            ))}
          </section>

          <section className="xl:col-span-7 rounded-[24px] border-[3px] border-dark bg-white p-5 shadow-[5px_5px_0px_#060E1C] space-y-4">
            <h2 className="font-heading text-lg font-black text-dark flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5" /> Transcript &amp; Educator Override
            </h2>
            {!selectedSession ? (
              <p className="text-xs font-semibold text-dark/65">
                Select a learner session on the left to review messages or log an accuracy override.
              </p>
            ) : (
              <>
                <div className="max-h-[260px] overflow-y-auto space-y-2">
                  {sessionMessages.map((m) => (
                    <div key={m.id} className="rounded-xl border border-dark/20 bg-off-white p-3 text-xs">
                      <span className="font-black uppercase text-navy mr-1">{m.sender_role}:</span>
                      <span className="font-semibold text-dark">{m.content}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 border-t-2 border-dark/10 pt-3">
                  <label className="inline-flex items-center gap-2 text-xs font-black text-dark cursor-pointer">
                    <input
                      type="checkbox"
                      checked={accuracyFlag}
                      onChange={(e) => setAccuracyFlag(e.target.checked)}
                    />
                    Flag accuracy / pedagogy issue
                  </label>
                  <input
                    type="text"
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Educator review notes..."
                    className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={overrideText}
                    onChange={(e) => setOverrideText(e.target.value)}
                    placeholder="Optional corrected explanation / override for the learner..."
                    className="w-full rounded-xl border-2 border-dark bg-off-white p-2.5 text-xs font-semibold"
                  />
                  <button
                    type="button"
                    onClick={handleSubmitFeedback}
                    className="rounded-xl border-2 border-dark bg-yellow px-4 py-2 text-xs font-black uppercase text-dark cursor-pointer"
                  >
                    Save Educator Feedback
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {tab === 'safeguarding' && isAdmin && (
        <section className="space-y-3">
          {flags.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl border-[3px] border-dark bg-rose-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 rounded-lg border border-dark bg-rose-200 px-2 py-0.5 text-[10px] font-black uppercase text-dark">
                  <AlertTriangle className="h-3 w-3" /> {f.severity} · {f.category} ({f.country_code})
                </span>
                <p className="text-xs font-bold text-dark">
                  Space: {f.space} · Age Band: {f.age_band} · Status: {f.status}
                </p>
                <p className="text-xs font-semibold text-dark/80">&ldquo;{f.trigger_excerpt}&rdquo;</p>
              </div>
              {f.status !== 'resolved' && (
                <button
                  type="button"
                  onClick={() => handleResolveFlag(f.id)}
                  className="rounded-xl border-2 border-dark bg-white px-3 py-1.5 text-xs font-black uppercase text-dark cursor-pointer shrink-0"
                >
                  Mark Resolved
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
