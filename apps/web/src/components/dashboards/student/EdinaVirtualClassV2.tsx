'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Eye,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  Mic,
  MicOff,
  NotebookPen,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';
import { getGradeTheme } from '@/lib/school/gradeTheme';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';
import { useSpeechInput } from '@/lib/voice/useSpeechInput';
import type { SnapStage } from '@/lib/edina/prompts/config';
import type { SnapLessonPackage } from '@/lib/edina/snapLessonService';

interface EdinaVirtualClassV2Props {
  initialTopic?: string;
  initialSubject?: string;
  gradeLevelName: string;
  gradeLevelCode: string;
  studentName: string;
  learnerTrack?: string | null;
}

type ChatMessage = {
  id: string;
  sender: 'edina' | 'student' | 'system';
  text: string;
  helplines?: Array<{ label: string; contact: string }>;
};

const SNAP_STAGES: Array<{ id: SnapStage; label: string; short: string }> = [
  { id: 'story', label: '1. Story Hook', short: 'Story' },
  { id: 'need', label: '2. Need & Prior Link', short: 'Need' },
  { id: 'answer', label: '3. Guided Answer', short: 'Answer' },
  { id: 'proof', label: '4. Proof & Exit Ticket', short: 'Proof' },
];

const QUICK_TOPICS: Array<{ subject: string; topic: string }> = [
  { subject: 'Mathematics', topic: 'Fractions and Equivalent Parts' },
  { subject: 'English Language', topic: 'Nouns and Sentence Clarity' },
  { subject: 'Basic Science', topic: 'Photosynthesis in Green Plants' },
  { subject: 'Mathematics', topic: 'Linear Equations and Balance' },
];

export default function EdinaVirtualClassV2({
  initialTopic = '',
  initialSubject = 'Mathematics',
  gradeLevelName,
  gradeLevelCode,
  studentName,
  learnerTrack = null,
}: EdinaVirtualClassV2Props) {
  const gradeTheme = getGradeTheme(gradeLevelCode);
  const firstName = studentName.trim().split(' ')[0] || 'Scholar';
  const isAdultSpace =
    learnerTrack === 'adult_literacy' || learnerTrack === 'adult_continuing';
  const isExamSpace = learnerTrack === 'exam_pod';

  const [subject, setSubject] = useState(initialSubject || 'Mathematics');
  const [topicInput, setTopicInput] = useState(initialTopic || 'Fractions and Equivalent Parts');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [snapPackage, setSnapPackage] = useState<SnapLessonPackage | null>(null);
  const [activeStage, setActiveStage] = useState<SnapStage>('story');
  const [completedStages, setCompletedStages] = useState<Record<SnapStage, boolean>>({
    story: false,
    need: false,
    answer: false,
    proof: false,
  });

  const [loadingLesson, setLoadingLesson] = useState(false);
  const [readAheadOpen, setReadAheadOpen] = useState(true);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checkFeedback, setCheckFeedback] = useState<{
    isCorrect: boolean;
    message: string;
  } | null>(null);
  const [checkingAnswer, setCheckingAnswer] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [questionInput, setQuestionInput] = useState('');
  const [sendingQuestion, setSendingQuestion] = useState(false);
  const [teachBackInput, setTeachBackInput] = useState('');

  // Accessibility & low-bandwidth controls
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [dyslexiaMode, setDyslexiaMode] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const speech = useSpeechInput((transcript) => {
    setQuestionInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  useEffect(() => {
    return () => {
      stopGuidanceAudio();
    };
  }, []);

  const speakText = useCallback(
    (text: string) => {
      if (voiceMuted || !text.trim()) return;
      stopGuidanceAudio();
      setIsSpeaking(true);
      speakGuidanceText(text, {
        voiceRole: 'edina',
        rate: 0.96,
        onDone: () => setIsSpeaking(false),
      });
    },
    [voiceMuted],
  );

  const startClassSession = async (customTopic?: string, customSubject?: string) => {
    const activeTopic = (customTopic ?? topicInput).trim() || 'Fractions and Equivalent Parts';
    const activeSubject = (customSubject ?? subject).trim() || 'Mathematics';
    setLoadingLesson(true);
    setErrorBanner(null);
    setCheckFeedback(null);
    setSelectedOption(null);

    try {
      const res = await fetch('/api/edina/virtual-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start_session',
          subject: activeSubject,
          topic: activeTopic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Could not start Virtual Class session.');
        return;
      }

      setSessionId(data.sessionId ?? null);
      setSnapPackage(data.snapPackage);
      setActiveStage('story');
      setCompletedStages({ story: false, need: false, answer: false, proof: false });
      setMessages([
        {
          id: 'edina-intro',
          sender: 'edina',
          text: `Welcome ${firstName}! I'm Tutor Edina (your AI tutor). Today we are learning "${data.snapPackage.topic}" in ${activeSubject} using Story -> Need -> Answer -> Proof. Preview the Read-Ahead panel or begin Stage 1 below.`,
        },
      ]);
      speakText(data.snapPackage.stages.story.teacherScript);
    } catch {
      setErrorBanner('Network issue while starting class. Please try again.');
    } finally {
      setLoadingLesson(false);
    }
  };

  const handleCheckAnswer = async () => {
    if (!snapPackage || selectedOption === null || checkingAnswer) return;
    const stageData = snapPackage.stages[activeStage];
    setCheckingAnswer(true);
    setErrorBanner(null);

    try {
      const res = await fetch('/api/edina/virtual-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_check',
          sessionId,
          subject: snapPackage.subject,
          topic: snapPackage.topic,
          snapStage: activeStage,
          selectedIndex: selectedOption,
          correctIndex: stageData.checkQuestion.correctIndex,
          questionPrompt: stageData.checkQuestion.prompt,
          teachBackText: activeStage === 'proof' ? teachBackInput : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Could not verify answer.');
        return;
      }

      setCheckFeedback({
        isCorrect: Boolean(data.isCorrect),
        message: data.feedback || stageData.checkQuestion.explanation,
      });

      if (data.isCorrect) {
        setCompletedStages((prev) => ({ ...prev, [activeStage]: true }));
        speakText(data.feedback || 'Great thinking!');
      } else {
        speakText(data.feedback || 'Not yet — let us look at this together.');
      }
    } catch {
      setErrorBanner('Could not submit check question.');
    } finally {
      setCheckingAnswer(false);
    }
  };

  const handleAdvanceStage = () => {
    if (!snapPackage) return;
    const order: SnapStage[] = ['story', 'need', 'answer', 'proof'];
    const idx = order.indexOf(activeStage);
    if (idx >= 0 && idx < order.length - 1) {
      const next = order[idx + 1];
      setActiveStage(next);
      setSelectedOption(null);
      setCheckFeedback(null);
      speakText(snapPackage.stages[next].teacherScript);
    }
  };

  const handleAskEdina = async (customText?: string) => {
    const text = (customText ?? questionInput).trim();
    if (!text || sendingQuestion) return;
    if (!customText) setQuestionInput('');

    setMessages((prev) => [...prev, { id: `${Date.now()}-s`, sender: 'student', text }]);
    setSendingQuestion(true);
    setErrorBanner(null);

    try {
      const res = await fetch('/api/edina/virtual-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ask_edina',
          sessionId,
          subject: snapPackage?.subject || subject,
          topic: snapPackage?.topic || topicInput,
          snapStage: activeStage,
          message: text,
          intendedRecipient: 'edina',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Tutor Edina is temporarily busy.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-e`,
          sender: 'edina',
          text: data.answer,
          helplines: Array.isArray(data.helplines) ? data.helplines : undefined,
        },
      ]);
      speakText(data.answer);
    } catch {
      setErrorBanner('Network error sending message to Tutor Edina.');
    } finally {
      setSendingQuestion(false);
    }
  };

  const handleConfusedSignal = async (modality: 'simpler' | 'example' | 'visual') => {
    if (sendingQuestion) return;
    setSendingQuestion(true);
    const label =
      modality === 'example'
        ? 'Show me an example'
        : modality === 'visual'
        ? 'Draw / picture this'
        : "I'm confused — say it simpler";

    setMessages((prev) => [...prev, { id: `${Date.now()}-sig`, sender: 'student', text: label }]);

    try {
      const res = await fetch('/api/edina/virtual-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confused_signal',
          sessionId,
          subject: snapPackage?.subject || subject,
          topic: snapPackage?.topic || topicInput,
          snapStage: activeStage,
          modality,
        }),
      });
      const data = await res.json();
      if (res.ok && data.answer) {
        setMessages((prev) => [...prev, { id: `${Date.now()}-r`, sender: 'edina', text: data.answer }]);
        speakText(data.answer);
      }
    } finally {
      setSendingQuestion(false);
    }
  };

  const downloadLessonNotes = () => {
    if (!snapPackage) return;
    const lines = [
      `EDVOURA LEARNING HUB — LESSON NOTES`,
      `Subject: ${snapPackage.subject} | Grade/Space: ${snapPackage.gradeLevel} (${snapPackage.space})`,
      `Topic: ${snapPackage.topic}`,
      ``,
      `READ-AHEAD SUMMARY`,
      snapPackage.readAhead.summary,
      ``,
      `KEY TERMS`,
      ...snapPackage.readAhead.keyTerms.map((k) => `- ${k.term}: ${k.meaning}`),
      ``,
      ...(['story', 'need', 'answer', 'proof'] as SnapStage[]).flatMap((st) => [
        `--- ${snapPackage.stages[st].title.toUpperCase()} ---`,
        snapPackage.stages[st].teacherScript,
        ...snapPackage.stages[st].boardNotes.map((b) => `• ${b}`),
        snapPackage.stages[st].workedExample ? `Worked Example: ${snapPackage.stages[st].workedExample}` : '',
        ``,
      ]),
      `CLOSING & NEXT REVIEW`,
      ...snapPackage.closing.summary.map((s) => `✓ ${s}`),
      snapPackage.closing.reviewPrompt,
    ].filter((x) => x !== undefined);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${snapPackage.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const masteryCount = Object.values(completedStages).filter(Boolean).length;
  const masteryPct = Math.round((masteryCount / 4) * 100);
  const currentStage = snapPackage ? snapPackage.stages[activeStage] : null;
  const spaceBadge = isAdultSpace
    ? 'Adult Education · Andragogy Mode'
    : isExamSpace
    ? 'Exam Prep Coach Mode'
    : `${gradeTheme.houseName} · ${gradeLevelName}`;

  const headerBg = isAdultSpace || isExamSpace
    ? 'bg-gradient-to-r from-[#0A1628] via-[#1B3461] to-[#0F172A]'
    : `bg-gradient-to-r ${gradeTheme.bannerGradient}`;

  return (
    <div
      className={`space-y-6 ${largeText ? 'text-base sm:text-lg' : 'text-sm'} ${
        dyslexiaMode ? 'tracking-wide leading-relaxed bg-amber-50/40 p-2 rounded-3xl' : ''
      }`}
    >
      {/* Top Lesson Header */}
      <section
        className={`rounded-[26px] border-[3px] border-dark ${headerBg} text-white p-5 sm:p-7 shadow-[6px_6px_0px_#060E1C]`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-dark bg-yellow px-3 py-1 text-[11px] font-black uppercase tracking-wider text-dark">
                <Sparkles className="h-3.5 w-3.5" /> {spaceBadge}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-bold">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> AI Tutor Edina · Transparent AI
              </span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-black tracking-tight">
              {snapPackage ? snapPackage.topic : 'Edina Virtual Classroom (SNAP Flow)'}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-white/85">
              Story → Need → Answer → Proof · Read ahead, learn step by step, and check mastery with Tutor Edina.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDyslexiaMode((v) => !v)}
              className={`rounded-xl border-2 border-dark px-3 py-2 text-xs font-black cursor-pointer ${
                dyslexiaMode ? 'bg-yellow text-dark' : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <Eye className="inline h-3.5 w-3.5 mr-1" /> Dyslexia Spacing
            </button>
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              className={`rounded-xl border-2 border-dark px-3 py-2 text-xs font-black cursor-pointer ${
                largeText ? 'bg-yellow text-dark' : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              A+ Large Text
            </button>
            <button
              type="button"
              onClick={() => {
                if (!voiceMuted) stopGuidanceAudio();
                setVoiceMuted((v) => !v);
              }}
              className="rounded-xl border-2 border-dark bg-white text-dark px-3 py-2 text-xs font-black cursor-pointer"
            >
              {voiceMuted ? (
                <>
                  <VolumeX className="inline h-3.5 w-3.5 mr-1" /> Sound Off
                </>
              ) : (
                <>
                  <Volume2 className="inline h-3.5 w-3.5 mr-1" /> Sound On
                </>
              )}
            </button>
            <Link
              href="/dash/student/podcast"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-white px-4 py-2 text-xs font-black uppercase text-dark shadow-[3px_3px_0px_#000]"
            >
              Join Live Podcast Class
            </Link>
            <Link
              href="/dash/student/practice"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-yellow px-4 py-2 text-xs font-black uppercase text-dark shadow-[3px_3px_0px_#000]"
            >
              Homework &amp; Exam Help <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Topic Picker Bar */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-white/10 border border-white/20 rounded-2xl p-3">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (e.g. Mathematics)"
            className="md:col-span-3 rounded-xl border-2 border-dark bg-white px-3 py-2 text-xs sm:text-sm font-bold text-dark"
          />
          <input
            type="text"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            placeholder="What topic would you like Tutor Edina to teach?"
            className="md:col-span-6 rounded-xl border-2 border-dark bg-white px-3 py-2 text-xs sm:text-sm font-bold text-dark"
          />
          <button
            type="button"
            disabled={loadingLesson}
            onClick={() => startClassSession()}
            className="md:col-span-3 rounded-xl border-2 border-dark bg-yellow hover:bg-amber-300 px-4 py-2 text-xs font-black uppercase tracking-wider text-dark shadow-[2px_2px_0px_#060E1C] cursor-pointer disabled:opacity-60"
          >
            {loadingLesson ? 'Preparing SNAP Class...' : snapPackage ? 'Reload / New Topic' : 'Start Class'}
          </button>
        </div>

        {!snapPackage && (
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_TOPICS.map((qt) => (
              <button
                key={qt.topic}
                type="button"
                onClick={() => {
                  setSubject(qt.subject);
                  setTopicInput(qt.topic);
                  void startClassSession(qt.topic, qt.subject);
                }}
                className="rounded-full border border-white/30 bg-white/10 hover:bg-white/20 px-3 py-1 text-xs font-bold text-white cursor-pointer"
              >
                {qt.subject}: {qt.topic}
              </button>
            ))}
          </div>
        )}
      </section>

      {errorBanner && (
        <div className="rounded-2xl border-[3px] border-dark bg-rose-100 px-4 py-3 text-xs sm:text-sm font-bold text-rose-900">
          {errorBanner}
        </div>
      )}

      {snapPackage && currentStage && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left / Main Classroom Stage */}
          <div className="xl:col-span-8 space-y-5">
            {/* SNAP Progress & Mastery Meter */}
            <div className="rounded-[24px] border-[3px] border-dark bg-white p-4 shadow-[5px_5px_0px_#060E1C] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {SNAP_STAGES.map((st) => {
                  const isActive = activeStage === st.id;
                  const isDone = completedStages[st.id];
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setActiveStage(st.id);
                        setSelectedOption(null);
                        setCheckFeedback(null);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-dark px-3 py-1.5 text-xs font-black cursor-pointer ${
                        isActive
                          ? 'bg-navy text-yellow'
                          : isDone
                          ? 'bg-emerald-100 text-emerald-950'
                          : 'bg-off-white text-dark'
                      }`}
                    >
                      {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                      {st.short}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-black uppercase text-dark/70">Mastery Meter</span>
                <div className="w-28 h-3 rounded-full border-2 border-dark bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${masteryPct}%` }}
                  />
                </div>
                <span className="text-xs font-black text-dark">{masteryPct}%</span>
              </div>
            </div>

            {/* Collapsible Read-Ahead Panel */}
            <section className="rounded-[24px] border-[3px] border-dark bg-amber-50 p-4 sm:p-5 shadow-[5px_5px_0px_#060E1C]">
              <button
                type="button"
                onClick={() => setReadAheadOpen((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-sm font-black uppercase tracking-wider text-dark">
                  <BookOpen className="h-4 w-4" /> Read-Ahead Pack (Prepare Before Live Class)
                </span>
                {readAheadOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {readAheadOpen && (
                <div className="mt-3 space-y-3 border-t-2 border-dark/15 pt-3">
                  <p className="font-semibold text-dark/90">{snapPackage.readAhead.summary}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {snapPackage.readAhead.keyTerms.map((kt) => (
                      <div key={kt.term} className="rounded-xl border-2 border-dark bg-white p-3">
                        <p className="font-black text-xs uppercase text-navy">{kt.term}</p>
                        <p className="text-xs font-semibold text-dark/80 mt-1">{kt.meaning}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs font-bold text-dark/75">
                    <Lightbulb className="inline h-3.5 w-3.5 mr-1 text-amber-600" />
                    Prep Thought: {snapPackage.readAhead.prepQuestion}
                  </p>
                </div>
              )}
            </section>

            {/* Edina Classroom Whiteboard Stage */}
            <section className="rounded-[26px] border-[3px] border-dark bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
              <div className="flex items-center justify-between gap-3 border-b-2 border-dark/10 pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src={TUTOR_EDINA_AVATAR.src}
                    alt="Tutor Edina"
                    className={`h-12 w-12 rounded-2xl border-2 border-dark object-cover object-top ${
                      isSpeaking ? 'ring-4 ring-yellow' : ''
                    }`}
                  />
                  <div>
                    <h2 className="font-heading text-lg sm:text-xl font-black text-dark">
                      {currentStage.title}
                    </h2>
                    <p className="text-xs font-bold text-dark/60">
                      Tutor Edina · {isSpeaking ? 'Speaking aloud...' : 'Ready for you'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(currentStage.teacherScript)}
                  className="rounded-xl border-2 border-dark bg-off-white hover:bg-yellow px-3 py-1.5 text-xs font-black text-dark cursor-pointer"
                >
                  <Volume2 className="inline h-3.5 w-3.5 mr-1" /> Replay Audio
                </button>
              </div>

              <p className="font-semibold text-dark leading-relaxed">{currentStage.teacherScript}</p>

              {/* Whiteboard Bullets & Worked Example */}
              <div className="rounded-2xl border-[2.5px] border-dark bg-[#0A1628] text-white p-4 sm:p-5 space-y-3">
                <p className="text-[11px] font-black uppercase tracking-widest text-yellow">
                  Shared Whiteboard
                </p>
                <ul className="space-y-1.5">
                  {currentStage.boardNotes.map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2 font-semibold text-slate-100">
                      <span className="text-yellow font-black">•</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
                {currentStage.workedExample && (
                  <div className="mt-2 rounded-xl border border-yellow/40 bg-white/10 p-3 text-xs sm:text-sm font-bold text-amber-200">
                    Worked Example: {currentStage.workedExample}
                  </div>
                )}
              </div>

              {activeStage === 'proof' && (
                <div className="rounded-2xl border-2 border-dark bg-sky-50 p-4 space-y-2">
                  <label className="block text-xs font-black uppercase text-dark">
                    Feynman Teach-Back (Explain {snapPackage.topic} in your own words)
                  </label>
                  <textarea
                    rows={2}
                    value={teachBackInput}
                    onChange={(e) => setTeachBackInput(e.target.value)}
                    placeholder="Write 1–2 sentences explaining this concept as if teaching a friend..."
                    className="w-full rounded-xl border-2 border-dark bg-white p-2.5 text-xs sm:text-sm font-semibold text-dark"
                  />
                </div>
              )}

              {/* Check-for-Understanding Card */}
              <div className="rounded-2xl border-[3px] border-dark bg-purple-50 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-dark bg-white px-2.5 py-1 text-[10px] font-black uppercase text-dark">
                    <Compass className="h-3.5 w-3.5" />
                    {activeStage === 'proof' ? 'Exit Ticket' : 'Check for Understanding (Edina)'}
                  </span>
                </div>
                <p className="font-black text-dark">{currentStage.checkQuestion.prompt}</p>
                <div className="space-y-2">
                  {currentStage.checkQuestion.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full text-left rounded-xl border-2 border-dark px-3.5 py-2.5 font-bold transition-all cursor-pointer ${
                        selectedOption === idx
                          ? 'bg-yellow text-dark shadow-[2px_2px_0px_#060E1C]'
                          : 'bg-white text-dark hover:bg-slate-50'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={selectedOption === null || checkingAnswer}
                    onClick={handleCheckAnswer}
                    className="rounded-xl border-2 border-dark bg-navy px-4 py-2 text-xs font-black uppercase text-yellow cursor-pointer disabled:opacity-50"
                  >
                    {checkingAnswer ? 'Checking...' : 'Check My Answer'}
                  </button>
                  {checkFeedback?.isCorrect && activeStage !== 'proof' && (
                    <button
                      type="button"
                      onClick={handleAdvanceStage}
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-emerald-400 px-4 py-2 text-xs font-black uppercase text-dark cursor-pointer"
                    >
                      Next SNAP Stage <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                {checkFeedback && (
                  <div
                    className={`rounded-xl border-2 border-dark p-3 text-xs sm:text-sm font-bold ${
                      checkFeedback.isCorrect
                        ? 'bg-emerald-100 text-emerald-950'
                        : 'bg-amber-100 text-amber-950'
                    }`}
                  >
                    {checkFeedback.message}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Right Column: ONE Input Channel to Edina + Auto-Generated Notes */}
          <div className="xl:col-span-4 space-y-5">
            {/* Single Learner Input Channel -> Strictly Edina */}
            <section className="rounded-[26px] border-[3px] border-dark bg-white p-4 sm:p-5 shadow-[6px_6px_0px_#060E1C] flex flex-col gap-3">
              <div className="flex items-center justify-between border-b-2 border-dark/10 pb-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-dark">
                  <MessageSquare className="h-4 w-4" /> Ask Tutor Edina
                </span>
                <span className="text-[10px] font-bold text-dark/60">1-to-1 Teaching Channel</span>
              </div>

              {/* Tappable quick-help buttons */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleConfusedSignal('simpler')}
                  className="rounded-lg border-2 border-dark bg-rose-100 hover:bg-rose-200 px-2.5 py-1 text-[11px] font-black text-dark cursor-pointer"
                >
                  <HelpCircle className="inline h-3 w-3 mr-1" /> I&apos;m confused
                </button>
                <button
                  type="button"
                  onClick={() => handleConfusedSignal('visual')}
                  className="rounded-lg border-2 border-dark bg-sky-100 hover:bg-sky-200 px-2.5 py-1 text-[11px] font-black text-dark cursor-pointer"
                >
                  <RefreshCw className="inline h-3 w-3 mr-1" /> Say it again
                </button>
                <button
                  type="button"
                  onClick={() => handleConfusedSignal('example')}
                  className="rounded-lg border-2 border-dark bg-amber-100 hover:bg-amber-200 px-2.5 py-1 text-[11px] font-black text-dark cursor-pointer"
                >
                  <Lightbulb className="inline h-3 w-3 mr-1" /> Show me an example
                </button>
              </div>

              <div className="max-h-[320px] overflow-y-auto space-y-2.5 pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl border-2 border-dark p-3 text-xs sm:text-sm font-semibold ${
                      m.sender === 'student'
                        ? 'bg-yellow/35 ml-6 text-dark'
                        : 'bg-off-white mr-4 text-dark'
                    }`}
                  >
                    <p className="text-[10px] font-black uppercase text-dark/60 mb-1">
                      {m.sender === 'student' ? firstName : 'Tutor Edina (AI)'}
                    </p>
                    <p className="whitespace-pre-line">{m.text}</p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAskEdina();
                }}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="Ask Tutor Edina anything about this lesson..."
                  className="flex-1 rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs sm:text-sm font-semibold text-dark"
                />
                {speech.supported && (
                  <button
                    type="button"
                    onClick={() => (speech.isListening ? speech.stopListening() : speech.startListening())}
                    className={`rounded-xl border-2 border-dark p-2 cursor-pointer ${
                      speech.isListening ? 'bg-rose-500 text-white' : 'bg-white text-dark'
                    }`}
                    title="Speak to Tutor Edina"
                  >
                    {speech.isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={sendingQuestion || !questionInput.trim()}
                  className="rounded-xl border-2 border-dark bg-yellow px-3 py-2 text-dark font-black cursor-pointer disabled:opacity-50"
                  title="Send to Tutor Edina"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </section>

            {/* Auto-Generated Notes Panel */}
            <section className="rounded-[26px] border-[3px] border-dark bg-white p-4 sm:p-5 shadow-[6px_6px_0px_#060E1C] space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-dark">
                  <NotebookPen className="h-4 w-4" /> Auto-Generated Notes
                </span>
                <button
                  type="button"
                  onClick={downloadLessonNotes}
                  className="inline-flex items-center gap-1 rounded-lg border-2 border-dark bg-yellow px-2.5 py-1 text-[11px] font-black text-dark cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
              </div>
              <ul className="space-y-1.5 text-xs font-semibold text-dark/85">
                {snapPackage.closing.summary.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
              <p className="text-[11px] font-bold text-dark/65 border-t border-dark/10 pt-2">
                {snapPackage.closing.reviewPrompt}
              </p>
              <p className="text-[11px] font-bold text-navy">{snapPackage.closing.nextLessonPreview}</p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
