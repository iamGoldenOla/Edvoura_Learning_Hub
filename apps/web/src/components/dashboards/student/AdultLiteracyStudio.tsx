'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Volume2, VolumeX, BookOpen, Calculator, PenTool, Sparkles, CheckCircle2, RotateCcw } from 'lucide-react';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';

interface AdultLiteracyStudioProps {
  studentName: string;
  initialSkillPoints: number;
  initialStreak: number;
  initialAudioEnabled: boolean;
}

const PHONICS_CARDS = [
  { letter: 'A', sound: 'ah', word: 'Apple', color: 'bg-rose-100 border-rose-300 text-rose-950', spoken: 'Letter A. Sound ah. A for Apple.' },
  { letter: 'B', sound: 'buh', word: 'Bread', color: 'bg-amber-100 border-amber-300 text-amber-950', spoken: 'Letter B. Sound buh. B for Bread.' },
  { letter: 'C', sound: 'kuh', word: 'Cup', color: 'bg-sky-100 border-sky-300 text-sky-950', spoken: 'Letter C. Sound kuh. C for Cup.' },
  { letter: 'M', sound: 'mmm', word: 'Market', color: 'bg-emerald-100 border-emerald-300 text-emerald-950', spoken: 'Letter M. Sound mmm. M for Market.' },
  { letter: 'S', sound: 'sss', word: 'Sun', color: 'bg-yellow-100 border-yellow-300 text-yellow-950', spoken: 'Letter S. Sound sss. S for Sun.' },
  { letter: 'W', sound: 'wuh', word: 'Water', color: 'bg-indigo-100 border-indigo-300 text-indigo-950', spoken: 'Letter W. Sound wuh. W for Water.' },
];

const EVERYDAY_WORDS = [
  { word: 'FAMILY', parts: 'FAM · I · LY', sentence: 'My family is safe and happy today.' },
  { word: 'MARKET', parts: 'MAR · KET', sentence: 'I can read signs and prices at the market.' },
  { word: 'CLINIC', parts: 'CLIN · IC', sentence: 'Reading labels at the clinic helps my health.' },
  { word: 'RECEIPT', parts: 'RE · CEIPT', sentence: 'Check the total amount on your payment receipt.' },
];

const MONEY_DRILLS = [
  { prompt: '₦500 + ₦200 = ?', choices: ['₦600', '₦700', '₦800'], answer: '₦700', spoken: 'Five hundred naira plus two hundred naira equals how much?' },
  { prompt: '₦1,000 − ₦300 = ?', choices: ['₦700', '₦650', '₦800'], answer: '₦700', spoken: 'One thousand naira minus three hundred naira equals how much?' },
  { prompt: '₦200 × 3 = ?', choices: ['₦500', '₦600', '₦900'], answer: '₦600', spoken: 'Three notes of two hundred naira make how much?' },
];

const TRACE_TARGETS = ['A', 'B', 'M', '1', '2', '5'];

export function AdultLiteracyStudio({
  studentName,
  initialSkillPoints,
  initialStreak,
  initialAudioEnabled,
}: AdultLiteracyStudioProps) {
  const [voiceOn, setVoiceOn] = useState(initialAudioEnabled);
  const [activeTab, setActiveTab] = useState<'phonics' | 'words' | 'numbers' | 'write'>('phonics');
  const [sp, setSp] = useState(initialSkillPoints);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [moneyIdx, setMoneyIdx] = useState(0);
  const [traceChar, setTraceChar] = useState('A');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const speakIfOn = (msg: string, force = false) => {
    if (voiceOn || force) {
      speakGuidanceText(msg);
    }
  };

  useEffect(() => {
    if (initialAudioEnabled) {
      speakGuidanceText(`Welcome back, ${studentName}. Tap any big coloured box to hear letters, words, and numbers.`);
    }
    return () => {
      stopGuidanceAudio();
    };
  }, [initialAudioEnabled, studentName]);

  const awardSkillPoints = async (points: number, reason: string) => {
    setSp((prev) => prev + points);
    setStatusMessage(`+${points} SP earned for ${reason}!`);
    speakIfOn(`Well done! You earned ${points} skill points.`);
    try {
      await fetch('/api/student/pods', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deltaSp: points, reason }),
      });
    } catch {
      // Keep UI optimistic and silent if network hiccups
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Dignity-First Voice Banner */}
      <div className="rounded-3xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-950 via-navy to-emerald-900 p-6 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/25 border border-emerald-300/40 px-3 py-1 text-xs font-extrabold text-emerald-200 mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Adult Literacy Studio · Private &amp; Audio-Guided
          </div>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl">
            Hello, {studentName}
          </h1>
          <p className="text-white/80 text-sm mt-1">
            Tap any card to hear it read clearly aloud. Take your time — every step builds mastery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-2xl bg-white/10 border border-white/20 px-4 py-2.5 text-center">
            <div className="text-[11px] uppercase tracking-wider text-yellow font-bold">Skill Points</div>
            <div className="text-xl font-black text-white">{sp.toLocaleString()} SP · 🔥 {initialStreak}d</div>
          </div>

          <button
            type="button"
            onClick={() => {
              const nextState = !voiceOn;
              setVoiceOn(nextState);
              if (nextState) {
                speakGuidanceText('Voice helper turned on. Tap any box to listen.');
              } else {
                stopGuidanceAudio();
              }
            }}
            className={`inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all shadow ${
              voiceOn ? 'bg-yellow text-navy' : 'bg-white/15 text-white border border-white/25'
            }`}
          >
            {voiceOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            {voiceOn ? 'Voice Guide: ON' : 'Voice Guide: OFF'}
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-4 py-3 flex items-center gap-2 text-emerald-950 font-bold text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* 4 Big Color-Coded Studio Buttons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { id: 'phonics' as const, label: '1. Letter Sounds', icon: Volume2, bg: 'from-amber-400 to-yellow-500 text-navy', speak: 'Letter sounds. Tap a letter to hear how it sounds.' },
          { id: 'words' as const, label: '2. Everyday Words', icon: BookOpen, bg: 'from-sky-500 to-indigo-600 text-white', speak: 'Everyday reading words for family, market, and daily life.' },
          { id: 'numbers' as const, label: '3. Money & Numbers', icon: Calculator, bg: 'from-emerald-500 to-teal-600 text-white', speak: 'Numbers and naira counting practice.' },
          { id: 'write' as const, label: '4. Trace & Write', icon: PenTool, bg: 'from-purple-500 to-fuchsia-600 text-white', speak: 'Write letters and numbers with your finger or mouse.' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              speakIfOn(tab.speak);
            }}
            className={`rounded-2xl p-4 text-left bg-gradient-to-br ${tab.bg} transition-transform ${
              activeTab === tab.id ? 'ring-4 ring-navy shadow-xl scale-[1.01]' : 'opacity-85 hover:opacity-100'
            }`}
          >
            <tab.icon className="w-7 h-7 mb-2" />
            <div className="font-heading font-extrabold text-base sm:text-lg leading-tight">{tab.label}</div>
          </button>
        ))}
      </div>

      {/* Tab 1: Phonics */}
      {activeTab === 'phonics' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {PHONICS_CARDS.map((card) => (
            <button
              key={card.letter}
              type="button"
              onClick={() => {
                speakIfOn(card.spoken, true);
                void awardSkillPoints(10, `practising letter ${card.letter}`);
              }}
              className={`rounded-3xl border-2 p-6 text-left shadow-sm hover:shadow-md transition-all ${card.color}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-5xl font-black font-heading">{card.letter}</span>
                <span className="w-11 h-11 rounded-full bg-white/80 flex items-center justify-center shadow-sm">
                  <Volume2 className="w-6 h-6" />
                </span>
              </div>
              <div className="text-lg font-extrabold">{card.word}</div>
              <div className="text-xs font-bold opacity-80 mt-0.5">Sound: &ldquo;{card.sound}&rdquo; · Tap to Hear</div>
            </button>
          ))}
        </div>
      )}

      {/* Tab 2: Everyday Words */}
      {activeTab === 'words' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EVERYDAY_WORDS.map((item) => (
            <button
              key={item.word}
              type="button"
              onClick={() => {
                speakIfOn(`${item.word}. ${item.sentence}`, true);
                void awardSkillPoints(15, `reading word ${item.word}`);
              }}
              className="rounded-3xl border-2 border-sky-200 bg-white p-6 text-left hover:border-sky-500 shadow-sm transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-3xl font-black tracking-wide text-navy">{item.word}</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-navy text-yellow text-xs font-bold">
                  <Volume2 className="w-4 h-4" /> Hear Word
                </span>
              </div>
              <div className="text-sm font-extrabold text-sky-700 tracking-widest mb-2">{item.parts}</div>
              <p className="text-sm text-navy/80 font-medium">{item.sentence}</p>
            </button>
          ))}
        </div>
      )}

      {/* Tab 3: Money & Numbers */}
      {activeTab === 'numbers' && (
        <div className="rounded-3xl border-2 border-emerald-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                Real-Life Number Practice
              </p>
              <h2 className="text-3xl sm:text-4xl font-black text-navy mt-1">
                {MONEY_DRILLS[moneyIdx].prompt}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => speakGuidanceText(MONEY_DRILLS[moneyIdx].spoken)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy text-yellow text-sm font-extrabold"
            >
              <Volume2 className="w-5 h-5" /> Hear Question
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {MONEY_DRILLS[moneyIdx].choices.map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => {
                  if (choice === MONEY_DRILLS[moneyIdx].answer) {
                    void awardSkillPoints(20, 'money math');
                    setMoneyIdx((prev) => (prev + 1) % MONEY_DRILLS.length);
                  } else {
                    speakGuidanceText(`Not ${choice}. Tap Hear Question and try again.`);
                    setStatusMessage(`Almost! Try another amount.`);
                  }
                }}
                className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 py-5 text-2xl font-black text-emerald-950 transition-all"
              >
                {choice}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Write & Trace */}
      {activeTab === 'write' && (
        <div className="rounded-3xl border-2 border-purple-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {TRACE_TARGETS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setTraceChar(ch);
                    clearCanvas();
                    speakIfOn(`Trace and write ${ch}`, true);
                  }}
                  className={`w-12 h-12 rounded-2xl text-xl font-black border-2 transition-all ${
                    traceChar === ch
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-purple-50 text-purple-950 border-purple-200'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCanvas}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-grey-light text-xs font-bold text-navy hover:bg-off-white"
              >
                <RotateCcw className="w-4 h-4" /> Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  void awardSkillPoints(15, `writing ${traceChar}`);
                  clearCanvas();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold"
              >
                <CheckCircle2 className="w-4 h-4" /> Done! +15 SP
              </button>
            </div>
          </div>

          <div className="relative rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/40 overflow-hidden">
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[150px] font-black text-purple-200/70 select-none">
              {traceChar}
            </div>
            <canvas
              ref={canvasRef}
              width={640}
              height={260}
              onPointerDown={(e) => {
                drawingRef.current = true;
                const ctx = canvasRef.current?.getContext('2d');
                if (!ctx) return;
                const pos = getPointerPos(e);
                ctx.beginPath();
                ctx.moveTo(pos.x, pos.y);
                ctx.lineWidth = 10;
                ctx.lineCap = 'round';
                ctx.strokeStyle = '#1E1B4B';
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current) return;
                const ctx = canvasRef.current?.getContext('2d');
                if (!ctx) return;
                const pos = getPointerPos(e);
                ctx.lineTo(pos.x, pos.y);
                ctx.stroke();
              }}
              onPointerUp={() => {
                drawingRef.current = false;
              }}
              onPointerLeave={() => {
                drawingRef.current = false;
              }}
              className="relative z-10 w-full h-[240px] touch-none cursor-crosshair"
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link
          href="/dash/student"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-navy/20 bg-white text-navy text-xs font-bold hover:bg-off-white"
        >
          Go to Main Student Workspace →
        </Link>
        <p className="text-xs text-grey font-medium">
          Sign in anytime with your Phone Number + 4-Digit PIN.
        </p>
      </div>
    </div>
  );
}
