'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Mic,
  MicOff,
  PenTool,
  RotateCcw,
  Sparkles,
  Upload,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StudentDashboardData } from '@/lib/app-context';
import StudentLiveContentPanel from '@/components/dashboards/StudentLiveContentPanel';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';
import { useSpeechInput } from '@/lib/voice/useSpeechInput';

interface AdultDashboardStudioProps {
  dashboard: StudentDashboardData;
  variant: 'adult_literacy' | 'adult_continuing';
}

const READING_PASSAGES = [
  {
    id: 'everyday-1',
    title: 'Everyday Reading · Health & Clinic Notes',
    text: 'Take one tablet every morning after breakfast with a full glass of clean water. Keep medicine away from young children.',
    tip: 'Tap "Listen" to hear each sentence slowly, then write the key instruction in your own words.',
  },
  {
    id: 'everyday-2',
    title: 'Workplace & Business · Clear Communication',
    text: 'Good morning. Please find attached my completed invoice for this week. Kindly confirm when payment has been processed. Thank you.',
    tip: 'Practice writing short, polite, confident work messages.',
  },
  {
    id: 'everyday-3',
    title: 'Money & Receipts · Checking Totals',
    text: 'Item one costs two thousand naira and item two costs one thousand five hundred naira. The correct total is three thousand five hundred naira.',
    tip: 'Reading numbers in words helps verify receipts and bank alerts.',
  },
];

const REAL_WORLD_WINS = [
  {
    id: 'bank-sms',
    label: 'Bank Alert SMS',
    badge: 'Money & Safety',
    chunks: ['CREDIT ALERT:', '₦5,000', 'RECEIVED FROM', 'AMINA BELLO.', 'BALANCE: ₦18,400'],
  },
  {
    id: 'market-price',
    label: 'Market Price Tag',
    badge: 'Shopping',
    chunks: ['FRESH RICE', '2 CUPS = ₦1,200', 'FRESH TOMATOES', '1 BASKET = ₦1,500'],
  },
  {
    id: 'street-sign',
    label: 'Street & Bus Sign',
    badge: 'Directions',
    chunks: ['OPEN DAILY:', '8 AM TO 6 PM', 'BUS STOP', 'NORTH GATE →'],
  },
  {
    id: 'clinic-rx',
    label: 'Medicine Label',
    badge: 'Health',
    chunks: ['TAKE 1 TABLET', 'MORNING', 'AND NIGHT', 'AFTER FOOD'],
  },
];

export function AdultDashboardStudio({ dashboard, variant }: AdultDashboardStudioProps) {
  const isLiteracy = variant === 'adult_literacy';
  const firstName =
    dashboard.firstName || dashboard.profile.fullName?.split(' ')[0] || 'Learner';
  const nextLesson = [...dashboard.upcomingLessons].sort(
    (a, b) => new Date(a.scheduledStartAt).getTime() - new Date(b.scheduledStartAt).getTime()
  )[0];

  const [voiceOn, setVoiceOn] = useState(dashboard.audioGuidanceEnabled ?? isLiteracy);
  const [passageIdx, setPassageIdx] = useState(0);
  const [phonicsInput, setPhonicsInput] = useState('market');
  const [phonicsResult, setPhonicsResult] = useState<{
    word: string;
    letterSounds: string[];
    syllables: string[];
    twoLetterFamily: string[];
    threeLetterFamily: string[];
    sentence: string;
    spokenGuide: string;
  } | null>(null);
  const [loadingPhonics, setLoadingPhonics] = useState(false);
  const [activePhonicsStage, setActivePhonicsStage] = useState<string | null>(null);
  const [activeWinId, setActiveWinId] = useState<string>('bank-sms');
  const [activeWinChunkIdx, setActiveWinChunkIdx] = useState<number | null>(null);
  const [writtenText, setWrittenText] = useState('');

  const phonicsSpeech = useSpeechInput((transcript) => {
    const clean = transcript.replace(/[^a-zA-Z\s]/g, '').trim();
    if (clean) {
      setPhonicsInput(clean);
      void handleBreakDownWord(clean);
    }
  });
  const writingSpeech = useSpeechInput((transcript) => {
    setWrittenText((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const playRealWorldWin = (winItem: (typeof REAL_WORLD_WINS)[number]) => {
    const stepPlay = (idx: number) => {
      if (idx >= winItem.chunks.length) {
        setActiveWinChunkIdx(null);
        return;
      }
      setActiveWinChunkIdx(idx);
      speakGuidanceText(winItem.chunks[idx], {
        rate: 0.86,
        onDone: () => stepPlay(idx + 1),
      });
    };
    stepPlay(0);
  };

  const playPhonicsStepByStep = (p: NonNullable<typeof phonicsResult>) => {
    const stages = [
      { key: 'letters', spoken: `First, sound each letter of ${p.word}: ${p.letterSounds.join(', ')}.` },
      { key: 'syllables', spoken: `Next, blend the syllables: ${p.syllables.join('. ')}.` },
      { key: 'twoLetter', spoken: `Two-letter roots you know: ${p.twoLetterFamily.slice(0, 3).join(', ')}.` },
      { key: 'threeLetter', spoken: `Three-letter words like it: ${p.threeLetterFamily.slice(0, 3).join(', ')}.` },
      { key: 'sentence', spoken: p.sentence },
    ];
    const run = (idx: number) => {
      if (idx >= stages.length) {
        setActivePhonicsStage(null);
        return;
      }
      setActivePhonicsStage(stages[idx].key);
      speakGuidanceText(stages[idx].spoken, {
        rate: 0.88,
        onDone: () => run(idx + 1),
      });
    };
    run(0);
  };
  const [isCheckingWriting, setIsCheckingWriting] = useState(false);
  const [writingFeedback, setWritingFeedback] = useState<{
    score?: number;
    feedback?: string;
    nextSteps?: string;
  } | null>(null);

  // Simple guided handwriting pad for Adult Literacy practice
  const [traceLetter, setTraceLetter] = useState('A');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const activePassage = READING_PASSAGES[passageIdx] ?? READING_PASSAGES[0];

  useEffect(() => {
    if (isLiteracy && (dashboard.audioGuidanceEnabled ?? true)) {
      speakGuidanceText(
        `Welcome ${firstName}. This is your quiet Reading and Writing space. Tap Read Aloud on any passage, practice writing below, or join your tutor when ready.`
      );
    }
    return () => {
      stopGuidanceAudio();
    };
  }, [isLiteracy, dashboard.audioGuidanceEnabled, firstName]);

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleBreakDownWord = async (rawWord?: string) => {
    const wordToCheck = (rawWord ?? phonicsInput).trim();
    if (!wordToCheck || loadingPhonics) return;
    setLoadingPhonics(true);
    try {
      const res = await fetch('/api/edina/teach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'phonics',
          question: wordToCheck,
          learnerTrack: variant,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        phonics?: {
          word: string;
          letterSounds: string[];
          syllables: string[];
          twoLetterFamily: string[];
          threeLetterFamily: string[];
          sentence: string;
          spokenGuide: string;
        };
      };
      if (json.phonics) {
        setPhonicsResult(json.phonics);
        if (voiceOn) {
          speakGuidanceText(json.phonics.spokenGuide, { rate: 0.88 });
        }
      }
    } finally {
      setLoadingPhonics(false);
    }
  };

  const handleCheckWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writtenText.trim()) return;
    setIsCheckingWriting(true);
    setWritingFeedback(null);
    try {
      const res = await fetch('/api/ai/grade-assignment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: isLiteracy ? 'Adult Reading & Writing' : 'Professional Writing',
          title: activePassage.title,
          answerText: writtenText.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        grading?: { score?: number; feedback?: string; nextSteps?: string };
      };
      if (data.grading) {
        setWritingFeedback(data.grading);
        if (voiceOn && data.grading.feedback) {
          speakGuidanceText(data.grading.feedback);
        }
      }
    } finally {
      setIsCheckingWriting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Calm, Respectful Welcome Banner — Large Typography, High Contrast, Zero Childish Clutter */}
      <section className="rounded-[26px] border-[3px] border-dark bg-[#0A1628] text-white p-6 sm:p-8 shadow-[6px_6px_0px_#F5C518] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-extrabold text-emerald-200">
            <BookOpen className="w-3.5 h-3.5" />
            {isLiteracy ? 'Adult Reading & Writing Studio' : 'Adult Continuing Learning'}
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl font-black tracking-tight">
            Welcome, {firstName}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
            {isLiteracy
              ? 'Everything here focuses gently on reading, everyday writing, and 1-on-1 tutor guidance at your own pace.'
              : 'A calm workspace focused on reading comprehension, clear written communication, and scheduled 1-on-1 tutor coaching.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (voiceOn) {
                stopGuidanceAudio();
                setVoiceOn(false);
              } else {
                setVoiceOn(true);
                speakGuidanceText(
                  `Hello ${firstName}. Tap Read Aloud to listen to today's reading passage, or type a few sentences in the Writing Practice box.`
                );
              }
            }}
            className={`inline-flex items-center gap-2 rounded-2xl border-2 px-4 py-3 text-sm font-black cursor-pointer transition-colors ${
              voiceOn
                ? 'bg-emerald-500 text-dark border-emerald-300'
                : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
            }`}
          >
            {voiceOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            {voiceOn ? 'Voice Help: ON' : 'Voice Help: OFF'}
          </button>

          <div className="rounded-2xl bg-white/10 border border-white/20 px-4 py-2.5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-yellow">Progress</div>
            <div className="text-lg font-black">{dashboard.skillPoints ?? 0} pts</div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/dash/student/virtual-class"
              className="rounded-xl border-2 border-dark bg-yellow px-3.5 py-2 text-xs font-black uppercase text-dark"
            >
              Start Class (Edina)
            </Link>
            <Link
              href="/dash/student/podcast"
              className="rounded-xl border-2 border-white/30 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-black uppercase text-white"
            >
              Live Podcast
            </Link>
            <Link
              href="/dash/student/practice"
              className="rounded-xl border-2 border-white/30 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-black uppercase text-white"
            >
              Practice &amp; Goals
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Big Simple Entry Cards — Clear Reading, Writing, Tutor, Words */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href={isLiteracy ? '/dash/student/literacy' : '/dash/student/library'}
          className="rounded-2xl border-[3px] border-dark bg-emerald-100 p-5 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-2px] transition-all flex flex-col gap-2"
        >
          <div className="w-11 h-11 rounded-xl bg-white border-2 border-dark flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-emerald-800" />
          </div>
          <h2 className="text-lg font-black text-dark">
            {isLiteracy ? 'Phonics & Letters' : 'Reading Library'}
          </h2>
          <p className="text-xs font-bold text-dark/70">
            {isLiteracy
              ? 'Tap big letters & words with slow audio.'
              : 'Short clear articles, books & comprehension.'}
          </p>
        </Link>

        <Link
          href="/dash/student/assignments"
          className="rounded-2xl border-[3px] border-dark bg-yellow p-5 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-2px] transition-all flex flex-col gap-2"
        >
          <div className="w-11 h-11 rounded-xl bg-white border-2 border-dark flex items-center justify-center">
            <Upload className="w-6 h-6 text-dark" />
          </div>
          <h2 className="text-lg font-black text-dark">Writing &amp; Upload</h2>
          <p className="text-xs font-bold text-dark/70">
            Write a short passage or upload paper photos ({dashboard.stats.pendingAssignments}).
          </p>
        </Link>

        <Link
          href="/dash/student/live"
          className="rounded-2xl border-[3px] border-dark bg-sky-100 p-5 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-2px] transition-all flex flex-col gap-2"
        >
          <div className="w-11 h-11 rounded-xl bg-white border-2 border-dark flex items-center justify-center">
            <Video className="w-6 h-6 text-blue-800" />
          </div>
          <h2 className="text-lg font-black text-dark">Live Tutor Class</h2>
          <p className="text-xs font-bold text-dark/70">
            Join your private 1-on-1 reading &amp; coaching session.
          </p>
        </Link>

        <Link
          href="/dash/student/vocabulary"
          className="rounded-2xl border-[3px] border-dark bg-white p-5 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-2px] transition-all flex flex-col gap-2"
        >
          <div className="w-11 h-11 rounded-xl bg-slate-100 border-2 border-dark flex items-center justify-center">
            <FileText className="w-6 h-6 text-dark" />
          </div>
          <h2 className="text-lg font-black text-dark">Word Builder</h2>
          <p className="text-xs font-bold text-dark/70">
            Everyday vocabulary with clear spoken examples.
          </p>
        </Link>
      </section>

      {/* 0 · Today's 5-Minute Real-World Reading Win */}
      <section className="rounded-[24px] border-[3px] border-dark bg-gradient-to-br from-[#FFFDF7] to-[#EFFDF5] p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-dark bg-emerald-300 px-3 py-0.5 text-[11px] font-black uppercase text-dark">
              <CheckCircle2 className="w-3.5 h-3.5" /> Today&apos;s 5-Minute Reading Win
            </span>
            <h2 className="text-lg sm:text-xl font-black text-dark mt-1.5">
              Tap Real-Life Signs, Alerts &amp; Prices to Hear Every Part Clearly
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {REAL_WORLD_WINS.map((win) => (
              <button
                key={win.id}
                type="button"
                onClick={() => {
                  setActiveWinId(win.id);
                  setActiveWinChunkIdx(null);
                }}
                className={`px-3 py-1.5 rounded-xl border-2 border-dark text-xs font-black cursor-pointer ${
                  activeWinId === win.id ? 'bg-yellow text-dark' : 'bg-white text-dark/70 hover:bg-slate-50'
                }`}
              >
                {win.label}
              </button>
            ))}
          </div>
        </div>

        {(() => {
          const activeWin = REAL_WORLD_WINS.find((w) => w.id === activeWinId) || REAL_WORLD_WINS[0];
          return (
            <div className="rounded-2xl border-2 border-dark bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-800">
                  {activeWin.badge} · {activeWin.label}
                </span>
                <button
                  type="button"
                  onClick={() => playRealWorldWin(activeWin)}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-emerald-400 hover:bg-emerald-500 px-3.5 py-1.5 text-xs font-black text-dark cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Guide Step-by-Step
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeWin.chunks.map((chunk, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveWinChunkIdx(idx);
                      speakGuidanceText(chunk, {
                        rate: 0.85,
                        onDone: () => setActiveWinChunkIdx((curr) => (curr === idx ? null : curr)),
                      });
                    }}
                    className={`rounded-xl border-2 px-3.5 py-2 text-sm sm:text-base font-black transition-all cursor-pointer ${
                      activeWinChunkIdx === idx
                        ? 'border-blue-600 bg-yellow text-dark scale-[1.03] shadow-sm'
                        : 'border-dark/20 bg-[#FAF7F0] hover:border-dark text-dark'
                    }`}
                  >
                    {chunk}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* Main Two-Column Calm Reading & Writing Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Reading Aloud + Writing Practice (Left 7 cols) */}
        <section className="lg:col-span-7 space-y-6">
          <div className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
                1 · Guided Reading Practice
              </span>
              <div className="flex gap-1.5">
                {READING_PASSAGES.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPassageIdx(idx)}
                    className={`px-3 py-1 rounded-lg text-xs font-black border-2 border-dark cursor-pointer ${
                      idx === passageIdx ? 'bg-yellow text-dark' : 'bg-slate-50 text-dark/60'
                    }`}
                  >
                    Lesson {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <h2 className="text-xl font-black text-dark">{activePassage.title}</h2>
            <p className="rounded-2xl bg-[#FAF7F0] border-2 border-dark/20 p-5 text-lg sm:text-xl leading-relaxed font-semibold text-dark">
              {activePassage.text}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-bold text-slate-600">{activePassage.tip}</p>
              <button
                type="button"
                onClick={() => speakGuidanceText(activePassage.text, { rate: 0.9 })}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-dark bg-emerald-400 hover:bg-emerald-500 px-4 py-2 text-xs font-black text-dark cursor-pointer shrink-0"
              >
                <Volume2 className="w-4 h-4" /> Read Aloud Slowly
              </button>
            </div>
          </div>

          {/* 1B · Tutor Edina Phonics & Word-Formation Studio (2-letter -> 3-letter -> Full Words) */}
          <div className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-950 bg-yellow px-3 py-1 rounded-full border border-dark">
                <Sparkles className="w-3.5 h-3.5" /> Word Breakdown &amp; Phonics With Tutor Edina
              </span>
              <span className="text-xs font-bold text-slate-500">2-letter &rarr; 3-letter &rarr; Full Words</span>
            </div>

            <div>
              <p className="text-xs font-black uppercase text-slate-500 mb-2">
                Step 1 · Tap Any 2-Letter or 3-Letter Sound Blend
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { w: 'AT', spoken: 'a . t . at' },
                  { w: 'IN', spoken: 'i . n . in' },
                  { w: 'ON', spoken: 'o . n . on' },
                  { w: 'CAT', spoken: 'cuh . at . cat' },
                  { w: 'MAT', spoken: 'mmm . at . mat' },
                  { w: 'SUN', spoken: 'sss . un . sun' },
                  { w: 'BAG', spoken: 'buh . ag . bag' },
                  { w: 'PEN', spoken: 'puh . en . pen' },
                ].map((item) => (
                  <button
                    key={item.w}
                    type="button"
                    onClick={() => {
                      setPhonicsInput(item.w.toLowerCase());
                      speakGuidanceText(item.spoken, { rate: 0.86 });
                      void handleBreakDownWord(item.w);
                    }}
                    className="px-3.5 py-2 rounded-xl border-2 border-dark bg-[#FAF7F0] hover:bg-yellow text-sm font-black text-dark cursor-pointer"
                  >
                    {item.w}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleBreakDownWord();
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                value={phonicsInput}
                onChange={(e) => setPhonicsInput(e.target.value)}
                placeholder="Type any word you want to read (e.g., market, bread, family)..."
                className="flex-1 rounded-xl border-2 border-dark px-3.5 py-2.5 text-sm font-bold text-dark outline-none focus:border-blue-600"
              />
              {phonicsSpeech.supported && (
                <button
                  type="button"
                  onClick={phonicsSpeech.toggleListening}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-dark px-3.5 py-2.5 text-xs font-black cursor-pointer shrink-0 ${
                    phonicsSpeech.isListening ? 'bg-rose-500 text-white animate-pulse' : 'bg-white hover:bg-amber-50 text-dark'
                  }`}
                >
                  {phonicsSpeech.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {phonicsSpeech.isListening ? 'Listening' : 'Speak Word'}
                </button>
              )}
              <button
                type="submit"
                disabled={loadingPhonics || !phonicsInput.trim()}
                className="rounded-xl border-2 border-dark bg-emerald-400 hover:bg-emerald-500 px-4 py-2.5 text-xs font-black text-dark cursor-pointer shrink-0"
              >
                {loadingPhonics ? 'Breaking Down...' : 'Break Down Word →'}
              </button>
            </form>

            {phonicsResult && (
              <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-lg font-black text-emerald-950">{phonicsResult.word}</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => playPhonicsStepByStep(phonicsResult)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dark bg-yellow px-3 py-1 text-xs font-black text-dark cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Light Up &amp; Teach
                    </button>
                    <button
                      type="button"
                      onClick={() => speakGuidanceText(phonicsResult.spokenGuide, { rate: 0.86 })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dark bg-white px-3 py-1 text-xs font-black text-dark cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Hear Word Slowly
                    </button>
                  </div>
                </div>
                <p className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${activePhonicsStage === 'letters' ? 'bg-yellow text-dark ring-2 ring-dark' : 'text-emerald-900'}`}>
                  <strong>Letters:</strong> {phonicsResult.letterSounds.join(' • ')}
                </p>
                <p className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${activePhonicsStage === 'syllables' ? 'bg-yellow text-dark ring-2 ring-dark' : 'text-emerald-900'}`}>
                  <strong>Word Parts:</strong> {phonicsResult.syllables.join(' · ')}
                </p>
                <p className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${activePhonicsStage === 'twoLetter' ? 'bg-yellow text-dark ring-2 ring-dark' : 'text-emerald-900'}`}>
                  <strong>2-Letter Roots:</strong> {phonicsResult.twoLetterFamily.join(', ')}
                </p>
                <p className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${activePhonicsStage === 'threeLetter' ? 'bg-yellow text-dark ring-2 ring-dark' : 'text-emerald-900'}`}>
                  <strong>3-Letter Practice:</strong> {phonicsResult.threeLetterFamily.join(', ')}
                </p>
                <p className={`rounded-lg px-2.5 py-1 text-xs font-semibold italic transition-all ${activePhonicsStage === 'sentence' ? 'bg-yellow text-dark ring-2 ring-dark' : 'text-emerald-950'}`}>
                  &ldquo;{phonicsResult.sentence}&rdquo;
                </p>
              </div>
            )}
          </div>

          {/* 2 · Simple Writing & Sentence Practice */}
          <div className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-blue-900 bg-sky-100 px-3 py-1 rounded-full border border-sky-300">
              <PenTool className="w-3.5 h-3.5" /> 2 · Everyday Writing Practice
            </span>
            <p className="text-sm font-bold text-dark/75">
              Write 1–3 short sentences below about today&apos;s lesson or a note you want checked. Tutor Edina will review your spelling and clarity gently.
            </p>
            <form onSubmit={handleCheckWriting} className="space-y-3">
              <textarea
                value={writtenText}
                onChange={(e) => setWrittenText(e.target.value)}
                rows={4}
                placeholder="Type your sentences slowly here..."
                className="w-full rounded-2xl border-[2.5px] border-dark p-4 text-base font-semibold text-dark focus:border-blue-600 outline-none"
              />
              <div className="flex flex-wrap gap-2">
                {writingSpeech.supported && (
                  <button
                    type="button"
                    onClick={writingSpeech.toggleListening}
                    className={`inline-flex items-center gap-2 rounded-xl border-[3px] border-dark px-4 py-3 text-xs sm:text-sm font-black cursor-pointer ${
                      writingSpeech.isListening ? 'bg-rose-500 text-white animate-pulse' : 'bg-white hover:bg-amber-50 text-dark'
                    }`}
                  >
                    {writingSpeech.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    {writingSpeech.isListening ? 'Listening...' : 'Speak Sentence'}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isCheckingWriting || !writtenText.trim()}
                  className="inline-flex items-center gap-2 rounded-xl border-[3px] border-dark bg-yellow hover:bg-yellow/90 px-5 py-3 text-sm font-black text-dark shadow-[3px_3px_0px_#060E1C] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {isCheckingWriting ? 'Checking Gently...' : 'Check My Writing & Save'}
                </button>
              </div>
            </form>

            {writingFeedback && (
              <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-900 font-black text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Writing Checked {typeof writingFeedback.score === 'number' ? `· ${writingFeedback.score}%` : ''}
                </div>
                {writingFeedback.feedback && (
                  <p className="text-sm font-semibold text-emerald-950">{writingFeedback.feedback}</p>
                )}
                {writingFeedback.nextSteps && (
                  <p className="text-xs font-bold text-emerald-800">Tip: {writingFeedback.nextSteps}</p>
                )}
              </div>
            )}
          </div>

          {isLiteracy && (
            <div className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-900 bg-amber-100 px-3 py-1 rounded-full border border-amber-300">
                  3 · Letter &amp; Number Trace Pad
                </span>
                <div className="flex gap-1.5">
                  {['A', 'B', 'M', 'S', '1', '2', '5'].map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        setTraceLetter(ch);
                        clearPad();
                        if (voiceOn) speakGuidanceText(`Practice writing ${ch}`);
                      }}
                      className={`w-9 h-9 rounded-lg border-2 border-dark font-black text-sm cursor-pointer ${
                        traceLetter === ch ? 'bg-yellow text-dark' : 'bg-white text-dark'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clearPad}
                    className="inline-flex items-center gap-1 px-3 h-9 rounded-lg border-2 border-dark bg-slate-100 text-xs font-bold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Clear
                  </button>
                </div>
              </div>
              <div className="relative rounded-2xl border-2 border-dashed border-dark/40 bg-[#FAF7F0] h-48 overflow-hidden touch-none">
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-8xl font-black text-slate-300/60 select-none">
                  {traceLetter}
                </div>
                <canvas
                  ref={canvasRef}
                  width={600}
                  height={192}
                  onPointerDown={(e) => {
                    drawingRef.current = true;
                    const ctx = canvasRef.current?.getContext('2d');
                    if (!ctx) return;
                    const pos = getPos(e);
                    ctx.beginPath();
                    ctx.moveTo(pos.x, pos.y);
                  }}
                  onPointerMove={(e) => {
                    if (!drawingRef.current) return;
                    const ctx = canvasRef.current?.getContext('2d');
                    if (!ctx) return;
                    const pos = getPos(e);
                    ctx.lineWidth = 7;
                    ctx.lineCap = 'round';
                    ctx.strokeStyle = '#0A1628';
                    ctx.lineTo(pos.x, pos.y);
                    ctx.stroke();
                  }}
                  onPointerUp={() => {
                    drawingRef.current = false;
                  }}
                  onPointerLeave={() => {
                    drawingRef.current = false;
                  }}
                  className="w-full h-full relative z-10 cursor-crosshair"
                />
              </div>
            </div>
          )}
        </section>

        {/* Right 5 Cols: Next Tutor Session + Notes From Tutor (Clean & Real Data Only) */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <h2 className="text-lg font-black text-dark uppercase tracking-tight flex items-center gap-2">
              <Video className="w-5 h-5 text-blue-700" /> Your Scheduled Tutor Class
            </h2>
            {nextLesson ? (
              <div className="rounded-2xl border-2 border-dark bg-[#FAF7F0] p-4 space-y-3">
                <p className="text-base font-black text-dark">{nextLesson.title}</p>
                <p className="text-xs font-bold text-slate-600">
                  {nextLesson.subjectName} · {new Date(nextLesson.scheduledStartAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
                {nextLesson.joinUrl || dashboard.profile.personalMeetUrl ? (
                  <a
                    href={nextLesson.joinUrl || dashboard.profile.personalMeetUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center w-full py-3 rounded-xl border-2 border-dark bg-emerald-400 font-black text-sm text-dark"
                  >
                    Join Tutor Session →
                  </a>
                ) : (
                  <Link
                    href="/dash/student/live"
                    className="inline-flex items-center justify-center w-full py-3 rounded-xl border-2 border-dark bg-yellow font-black text-sm text-dark"
                  >
                    Open Classroom Room →
                  </Link>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-semibold text-slate-600">
                No session booked right now. When your tutor schedules a 1-on-1 reading or writing lesson, your join button will appear right here.
              </div>
            )}
          </div>

          <div className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-3">
            <h2 className="text-lg font-black text-dark uppercase tracking-tight">
              Messages From Your Tutor
            </h2>
            <StudentLiveContentPanel
              studentUserId={dashboard.profile.userId}
              gradeLevelCode={dashboard.profile.gradeLevelCode}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
