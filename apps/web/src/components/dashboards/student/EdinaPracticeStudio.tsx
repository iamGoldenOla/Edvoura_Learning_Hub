'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock3,
  HelpCircle,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';
import type { ExamSyllabus, SnapStage } from '@/lib/edina/prompts/config';
import type { SnapLessonPackage } from '@/lib/edina/snapLessonService';
import type { DrillQuestionItem, SyllabusSpec } from '@/lib/edina/examSyllabuses';

interface EdinaPracticeStudioProps {
  studentName: string;
  gradeLevelName: string;
  learnerTrack: string | null;
}

type PracticeTab = 'homework' | 'exam_drill' | 'revision';

type RevisionScheduleItem = {
  day: string;
  subject: string;
  topic: string;
  masteryScore: number;
  intervalDays: number;
  nextReviewAt: string;
  goal: string;
};

const SYLLABUS_OPTIONS: ExamSyllabus[] = ['WAEC', 'NECO', 'JAMB', 'GCE', 'SAT', 'IGCSE'];

export default function EdinaPracticeStudio({
  studentName,
  gradeLevelName,
  learnerTrack,
}: EdinaPracticeStudioProps) {
  const firstName = studentName.trim().split(' ')[0] || 'Scholar';
  const [tab, setTab] = useState<PracticeTab>(learnerTrack === 'exam_pod' ? 'exam_drill' : 'homework');
  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('Linear Equations');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Homework state
  const [homeworkQuestion, setHomeworkQuestion] = useState('');
  const [studentAttempt, setStudentAttempt] = useState('');
  const [hwStep, setHwStep] = useState(1);
  const [hwGuidance, setHwGuidance] = useState<Array<{ step: number; text: string }>>([]);
  const [loadingHw, setLoadingHw] = useState(false);

  // Untaught topic on-the-spot SNAP lesson state
  const [untaughtLesson, setUntaughtLesson] = useState<SnapLessonPackage | null>(null);
  const [untaughtStage, setUntaughtStage] = useState<SnapStage>('story');
  const [loadingUntaught, setLoadingUntaught] = useState(false);

  // Exam Drill state
  const [selectedSyllabus, setSelectedSyllabus] = useState<ExamSyllabus>('WAEC');
  const [timedMode, setTimedMode] = useState(true);
  const [drillSpec, setDrillSpec] = useState<SyllabusSpec | null>(null);
  const [drillQuestions, setDrillQuestions] = useState<DrillQuestionItem[]>([]);
  const [drillAnswers, setDrillAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [loadingDrill, setLoadingDrill] = useState(false);
  const [drillResult, setDrillResult] = useState<{
    scorePct: number;
    correctCount: number;
    totalCount: number;
    coachSummary: string;
    results: Array<{
      id: string;
      questionText: string;
      selectedAnswer: string;
      correctAnswer: string;
      explanation: string;
      isCorrect: boolean;
    }>;
  } | null>(null);

  // Revision Plan state
  const [weeklyGoals, setWeeklyGoals] = useState<string[]>([]);
  const [schedule, setSchedule] = useState<RevisionScheduleItem[]>([]);
  const [loadingRevision, setLoadingRevision] = useState(false);

  useEffect(() => {
    return () => stopGuidanceAudio();
  }, []);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0 || drillResult) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [secondsLeft, drillResult]);

  const handleHomeworkSubmit = async (nextStepOverride?: number) => {
    const activeStep = nextStepOverride ?? hwStep;
    if (!homeworkQuestion.trim() || loadingHw) return;
    setLoadingHw(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/edina/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'homework_help',
          subject,
          topic,
          homeworkQuestion,
          studentAttempt,
          step: activeStep,
          intendedRecipient: 'edina',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not get homework guidance.');
        return;
      }
      setHwGuidance((prev) => [...prev, { step: activeStep, text: data.guidance }]);
      setHwStep(data.nextStep ?? Math.min(4, activeStep + 1));
    } catch {
      setErrorMsg('Network issue requesting homework help.');
    } finally {
      setLoadingHw(false);
    }
  };

  const handleTeachUntaughtTopic = async () => {
    if (loadingUntaught) return;
    setLoadingUntaught(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/edina/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'untaught_topic',
          subject,
          topic: topic.trim() || homeworkQuestion.trim() || `${subject} Topic`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to launch on-the-spot lesson.');
        return;
      }
      setUntaughtLesson(data.snapPackage);
      setUntaughtStage('story');
    } catch {
      setErrorMsg('Network issue launching on-the-spot lesson.');
    } finally {
      setLoadingUntaught(false);
    }
  };

  const handleStartDrill = async () => {
    setLoadingDrill(true);
    setErrorMsg(null);
    setDrillResult(null);
    setDrillAnswers({});
    try {
      const res = await fetch('/api/edina/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start_exam_drill',
          subject,
          syllabus: selectedSyllabus,
          timed: timedMode,
          limit: 5,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to load exam drill.');
        return;
      }
      setDrillSpec(data.syllabusSpec);
      setDrillQuestions(data.questions || []);
      setSecondsLeft(typeof data.totalSeconds === 'number' ? data.totalSeconds : null);
    } catch {
      setErrorMsg('Network issue loading exam drill.');
    } finally {
      setLoadingDrill(false);
    }
  };

  const handleSubmitDrill = async () => {
    if (drillQuestions.length === 0 || loadingDrill) return;
    setLoadingDrill(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/edina/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_exam_drill',
          subject,
          syllabus: selectedSyllabus,
          answers: drillQuestions.map((q) => ({
            id: q.id,
            questionText: q.questionText,
            selectedAnswer: drillAnswers[q.id] || '',
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            topic: q.topic,
            commandWord: q.commandWord,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not grade drill.');
        return;
      }
      setDrillResult(data);
    } catch {
      setErrorMsg('Network issue grading exam drill.');
    } finally {
      setLoadingDrill(false);
    }
  };

  const handleGenerateRevisionPlan = async () => {
    setLoadingRevision(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/edina/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_revision_plan',
          subject,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not generate revision plan.');
        return;
      }
      setWeeklyGoals(data.weeklyGoals || []);
      setSchedule(data.schedule || []);
    } catch {
      setErrorMsg('Network issue generating revision plan.');
    } finally {
      setLoadingRevision(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-16">
      {/* Header */}
      <section className="rounded-[28px] border-[3px] border-dark bg-gradient-to-r from-[#0A1628] via-[#1B3461] to-[#0F172A] text-white p-6 sm:p-8 shadow-[6px_6px_0px_#F5C518]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={TUTOR_EDINA_AVATAR.src}
              alt="Tutor Edina"
              className="h-14 w-14 rounded-2xl border-2 border-yellow object-cover object-top shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-yellow text-dark px-2.5 py-0.5 text-[10px] font-black uppercase">
                  <Sparkles className="h-3 w-3" /> Practice Mode · Tutor Edina Only
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/25 px-2.5 py-0.5 text-[10px] font-bold">
                  <ShieldCheck className="h-3 w-3 text-emerald-300" /> {gradeLevelName} · Transparent AI
                </span>
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-black">
                {firstName}&apos;s Practice Studio with Tutor Edina
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-slate-200">
                Guided homework help (no spoilers), syllabus-isolated exam drills, and spaced-repetition revision plans.
              </p>
            </div>
          </div>

          <Link
            href="/dash/student/virtual-class"
            className="inline-flex items-center gap-2 rounded-xl border-2 border-dark bg-yellow px-4 py-2.5 text-xs font-black uppercase text-dark shadow-[3px_3px_0px_#000] shrink-0"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Virtual Class
          </Link>
        </div>

        {/* Mode Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('homework')}
            className={`rounded-xl border-2 border-dark px-4 py-2 text-xs font-black uppercase cursor-pointer ${
              tab === 'homework' ? 'bg-yellow text-dark' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <HelpCircle className="inline h-3.5 w-3.5 mr-1.5" /> Guided Homework Help
          </button>
          <button
            type="button"
            onClick={() => setTab('exam_drill')}
            className={`rounded-xl border-2 border-dark px-4 py-2 text-xs font-black uppercase cursor-pointer ${
              tab === 'exam_drill' ? 'bg-yellow text-dark' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Target className="inline h-3.5 w-3.5 mr-1.5" /> Exam Drills (WAEC / JAMB / SAT / IGCSE)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('revision');
              if (schedule.length === 0) void handleGenerateRevisionPlan();
            }}
            className={`rounded-xl border-2 border-dark px-4 py-2 text-xs font-black uppercase cursor-pointer ${
              tab === 'revision' ? 'bg-yellow text-dark' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Calendar className="inline h-3.5 w-3.5 mr-1.5" /> Spaced-Repetition Plan
          </button>
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-2xl border-[3px] border-dark bg-rose-100 p-4 text-xs sm:text-sm font-bold text-rose-900">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: GUIDED HOMEWORK HELP + UNTAUGHT TOPIC SNAP */}
      {tab === 'homework' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-7 rounded-[26px] border-[3px] border-dark bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-xl font-black text-dark">
                Socratic Homework Coach (Step {hwStep} of 4)
              </h2>
              <button
                type="button"
                onClick={() => {
                  setHwStep(1);
                  setHwGuidance([]);
                }}
                className="rounded-lg border-2 border-dark bg-off-white px-2.5 py-1 text-[11px] font-black text-dark cursor-pointer"
              >
                New Problem
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (e.g. Mathematics)"
                className="rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs sm:text-sm font-bold text-dark"
              />
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic (e.g. Linear Equations)"
                className="rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs sm:text-sm font-bold text-dark"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-black uppercase text-dark/70">
                1. Your Homework Question
              </label>
              <textarea
                rows={3}
                value={homeworkQuestion}
                onChange={(e) => setHomeworkQuestion(e.target.value)}
                placeholder="Paste or type the question you are working on..."
                className="w-full rounded-xl border-2 border-dark bg-off-white p-3 text-xs sm:text-sm font-semibold text-dark"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-black uppercase text-dark/70">
                2. What Have You Tried So Far? (Edina guides you step by step)
              </label>
              <textarea
                rows={3}
                value={studentAttempt}
                onChange={(e) => setStudentAttempt(e.target.value)}
                placeholder="Share your working, idea, or where you got stuck..."
                className="w-full rounded-xl border-2 border-dark bg-off-white p-3 text-xs sm:text-sm font-semibold text-dark"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={loadingHw || !homeworkQuestion.trim()}
                onClick={() => handleHomeworkSubmit()}
                className="rounded-xl border-2 border-dark bg-yellow px-4 py-2.5 text-xs font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C] cursor-pointer disabled:opacity-50"
              >
                {loadingHw
                  ? 'Edina is thinking...'
                  : hwStep === 1
                  ? 'Get Step 1 Nudge'
                  : hwStep === 2
                  ? 'Get Step 2 Clue'
                  : hwStep === 3
                  ? 'See Similar Worked Example'
                  : 'Check My Final Working'}
              </button>
              <button
                type="button"
                disabled={loadingUntaught}
                onClick={handleTeachUntaughtTopic}
                className="rounded-xl border-2 border-dark bg-sky-100 hover:bg-sky-200 px-4 py-2.5 text-xs font-black uppercase text-dark cursor-pointer disabled:opacity-50"
              >
                <BookOpen className="inline h-3.5 w-3.5 mr-1" />
                {loadingUntaught ? 'Preparing SNAP Lesson...' : "I Haven't Learned This Topic Yet"}
              </button>
            </div>

            {hwGuidance.length > 0 && (
              <div className="space-y-3 pt-2 border-t-2 border-dark/10">
                {hwGuidance.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border-2 border-dark bg-amber-50 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase text-navy">
                        Tutor Edina · Step {item.step} Guidance
                      </span>
                      <button
                        type="button"
                        onClick={() => speakGuidanceText(item.text, { voiceRole: 'edina' })}
                        className="text-xs font-black text-dark/70 hover:text-dark cursor-pointer"
                      >
                        <Volume2 className="inline h-3.5 w-3.5 mr-1" /> Listen
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-dark whitespace-pre-line">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Untaught Topic On-The-Spot SNAP Panel */}
          <section className="xl:col-span-5 rounded-[26px] border-[3px] border-dark bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <h2 className="font-heading text-xl font-black text-dark flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-500" /> On-the-Spot SNAP Lesson
            </h2>
            {!untaughtLesson ? (
              <div className="rounded-2xl border-2 border-dashed border-dark/25 bg-off-white p-5 text-xs sm:text-sm font-semibold text-dark/75 space-y-2">
                <p>
                  Topic not covered in your Virtual Class yet? Tap{' '}
                  <strong>&ldquo;I Haven&apos;t Learned This Topic Yet&rdquo;</strong> and Tutor Edina will teach it right here using Story → Need → Answer → Proof before returning to your homework.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-black uppercase text-navy">
                  {untaughtLesson.subject} · {untaughtLesson.topic}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['story', 'need', 'answer', 'proof'] as SnapStage[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setUntaughtStage(st)}
                      className={`rounded-lg border-2 border-dark px-2.5 py-1 text-[11px] font-black uppercase cursor-pointer ${
                        untaughtStage === st ? 'bg-navy text-yellow' : 'bg-off-white text-dark'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <div className="rounded-2xl border-2 border-dark bg-off-white p-4 space-y-2">
                  <h3 className="font-black text-dark text-sm">
                    {untaughtLesson.stages[untaughtStage].title}
                  </h3>
                  <p className="text-xs sm:text-sm font-semibold text-dark/90">
                    {untaughtLesson.stages[untaughtStage].teacherScript}
                  </p>
                  <ul className="text-xs font-semibold text-dark/80 space-y-1">
                    {untaughtLesson.stages[untaughtStage].boardNotes.map((bn, idx) => (
                      <li key={idx}>• {bn}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: EXAM DRILLING (STRICT SYLLABUS ISOLATION) */}
      {tab === 'exam_drill' && (
        <section className="rounded-[26px] border-[3px] border-dark bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-dark/10 pb-4">
            <div>
              <h2 className="font-heading text-xl font-black text-dark">
                Syllabus-Isolated Exam Drill ({selectedSyllabus})
              </h2>
              <p className="text-xs font-semibold text-dark/70">
                Choose one exam syllabus at a time so timing, scoring, and command words never mix.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {SYLLABUS_OPTIONS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setSelectedSyllabus(code);
                    setDrillQuestions([]);
                    setDrillResult(null);
                  }}
                  className={`rounded-xl border-2 border-dark px-3 py-1.5 text-xs font-black cursor-pointer ${
                    selectedSyllabus === code ? 'bg-navy text-yellow' : 'bg-off-white text-dark'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (e.g. Mathematics)"
              className="md:col-span-5 rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs sm:text-sm font-bold text-dark"
            />
            <label className="md:col-span-4 inline-flex items-center gap-2 text-xs font-black text-dark cursor-pointer">
              <input
                type="checkbox"
                checked={timedMode}
                onChange={(e) => setTimedMode(e.target.checked)}
                className="h-4 w-4 accent-navy"
              />
              Timed Exam Mode
            </label>
            <button
              type="button"
              disabled={loadingDrill}
              onClick={handleStartDrill}
              className="md:col-span-3 rounded-xl border-2 border-dark bg-yellow px-4 py-2.5 text-xs font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C] cursor-pointer"
            >
              {loadingDrill ? 'Loading Drill...' : `Start ${selectedSyllabus} Drill`}
            </button>
          </div>

          {drillSpec && (
            <div className="rounded-2xl border-2 border-dark bg-sky-50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-black uppercase text-navy">
                  {drillSpec.displayName} · {drillSpec.scoringRule}
                </p>
                <p className="text-xs font-semibold text-dark/80">{drillSpec.techniqueTip}</p>
              </div>
              {secondsLeft !== null && !drillResult && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-white px-3 py-1.5 text-xs font-black text-dark">
                  <Clock3 className="h-4 w-4 text-rose-600" />
                  {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                </span>
              )}
            </div>
          )}

          {drillQuestions.length > 0 && !drillResult && (
            <div className="space-y-4">
              {drillQuestions.map((q, qIdx) => (
                <div key={q.id} className="rounded-2xl border-2 border-dark bg-off-white p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase text-navy">
                      Q{qIdx + 1} · {q.syllabus} · Command word: {q.commandWord}
                    </span>
                    <span className="text-[11px] font-bold text-dark/60">{q.topic}</span>
                  </div>
                  <p className="font-black text-dark">{q.questionText}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setDrillAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`text-left rounded-xl border-2 border-dark px-3 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
                          drillAnswers[q.id] === opt ? 'bg-yellow text-dark' : 'bg-white text-dark'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button
                type="button"
                disabled={loadingDrill}
                onClick={handleSubmitDrill}
                className="rounded-xl border-2 border-dark bg-emerald-400 px-6 py-3 text-xs font-black uppercase text-dark shadow-[3px_3px_0px_#060E1C] cursor-pointer"
              >
                {loadingDrill ? 'Grading & Coaching...' : 'Submit Drill to Tutor Edina'}
              </button>
            </div>
          )}

          {drillResult && (
            <div className="space-y-4">
              <div className="rounded-2xl border-[3px] border-dark bg-emerald-50 p-5 space-y-2">
                <p className="font-heading text-2xl font-black text-dark">
                  Score: {drillResult.correctCount}/{drillResult.totalCount} ({drillResult.scorePct}%)
                </p>
                <p className="text-xs sm:text-sm font-semibold text-dark whitespace-pre-line">
                  {drillResult.coachSummary}
                </p>
              </div>
              <div className="space-y-2.5">
                {drillResult.results.map((r, idx) => (
                  <div
                    key={r.id}
                    className={`rounded-2xl border-2 border-dark p-4 space-y-1 ${
                      r.isCorrect ? 'bg-emerald-50/70' : 'bg-rose-50'
                    }`}
                  >
                    <p className="text-xs font-black text-dark">
                      Q{idx + 1}: {r.questionText}
                    </p>
                    <p className="text-xs font-bold text-dark/80">
                      Your answer: {r.selectedAnswer || 'None'} · Correct: {r.correctAnswer}
                    </p>
                    <p className="text-xs font-semibold text-dark/75">{r.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: SPACED-REPETITION REVISION PLAN */}
      {tab === 'revision' && (
        <section className="rounded-[26px] border-[3px] border-dark bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-black text-dark">
                Spaced-Repetition Schedule &amp; Weekly Goals
              </h2>
              <p className="text-xs font-semibold text-dark/70">
                Built by Tutor Edina from your shared mastery profile.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingRevision}
              onClick={handleGenerateRevisionPlan}
              className="rounded-xl border-2 border-dark bg-yellow px-4 py-2 text-xs font-black uppercase text-dark cursor-pointer"
            >
              {loadingRevision ? 'Updating...' : 'Refresh Plan'}
            </button>
          </div>

          {weeklyGoals.length > 0 && (
            <div className="rounded-2xl border-2 border-dark bg-amber-50 p-4 space-y-2">
              <p className="text-xs font-black uppercase text-dark">This Week&apos;s Goals</p>
              <ul className="space-y-1 text-xs sm:text-sm font-semibold text-dark">
                {weeklyGoals.map((g, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schedule.map((item, idx) => (
              <div
                key={`${item.topic}-${idx}`}
                className="rounded-2xl border-2 border-dark bg-off-white p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-lg border border-dark bg-yellow px-2 py-0.5 text-[10px] font-black uppercase text-dark">
                    {item.day} · {item.intervalDays}d interval
                  </span>
                  <span className="text-xs font-black text-navy">{item.masteryScore}% mastery</span>
                </div>
                <p className="font-black text-dark">
                  {item.subject}: {item.topic}
                </p>
                <p className="text-xs font-semibold text-dark/75">{item.goal}</p>
                <Link
                  href={`/dash/student/virtual-class?subject=${encodeURIComponent(item.subject)}&topic=${encodeURIComponent(item.topic)}`}
                  className="inline-flex items-center gap-1 text-xs font-black text-navy hover:underline"
                >
                  Review in Virtual Class →
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
