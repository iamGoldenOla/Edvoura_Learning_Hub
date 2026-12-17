'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles, X, XCircle } from 'lucide-react';
import type { SlideQuizQuestion } from '@/lib/edina/virtualLessonEngine';
import { speakGuidanceText } from '@/lib/voice/speak';

interface ClassroomQuizModalProps {
  open: boolean;
  quizTitle: string;
  quizSubtitle: string;
  questions: SlideQuizQuestion[];
  continueLabel: string;
  spPerCorrect?: number;
  onComplete: (correctCount: number, totalCount: number, spEarned: number) => void;
  onClose: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function ClassroomQuizModal({
  open,
  quizTitle,
  quizSubtitle,
  questions,
  continueLabel,
  spPerCorrect = 25,
  onComplete,
  onClose,
}: ClassroomQuizModalProps) {
  const [qIdx, setQIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  if (!open || questions.length === 0) return null;

  const total = questions.length;
  const currentQ = questions[Math.min(qIdx, total - 1)];
  const answered = selectedIdx !== null;
  const isCorrect = selectedIdx === currentQ.correctIndex;
  const pct = Math.round((correctCount / total) * 100);
  const spEarned = correctCount * spPerCorrect;

  const handleSelectOption = (idx: number) => {
    if (answered) return;
    setSelectedIdx(idx);
    const right = idx === currentQ.correctIndex;
    if (right) {
      setCorrectCount((c) => c + 1);
      speakGuidanceText(`Correct! ${currentQ.explanation}`, { rate: 1.02 });
    } else {
      speakGuidanceText(`Good try. ${currentQ.explanation}`, { rate: 1.0 });
    }
  };

  const handleNextOrFinish = () => {
    if (qIdx < total - 1) {
      setQIdx((i) => i + 1);
      setSelectedIdx(null);
    } else {
      setShowSummary(true);
      const finalPct = Math.round((correctCount / total) * 100);
      speakGuidanceText(
        `You scored ${finalPct} percent, with ${correctCount} out of ${total} questions correct!`,
        { rate: 1.0 }
      );
    }
  };

  const handleContinue = () => {
    const finalCorrect = correctCount;
    setQIdx(0);
    setSelectedIdx(null);
    setCorrectCount(0);
    setShowSummary(false);
    onComplete(finalCorrect, total, finalCorrect * spPerCorrect);
  };

  // Summary Circular Ring Screen (matches Webbo3 Screenshot #1)
  if (showSummary) {
    const radius = 48;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (pct / 100) * circumference;
    const ringColor = pct >= 70 ? '#22C55E' : '#F59E0B';

    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#151821] text-white p-8 text-center space-y-6 shadow-2xl">
          <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r={radius} fill="none" stroke="#262B38" strokeWidth="9" />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
              />
            </svg>
            <span className="absolute text-3xl font-black tracking-tight text-white">{pct}%</span>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">
              {correctCount} CORRECT OF {total} QUESTIONS
            </p>
            <h3 className="text-lg font-bold text-slate-100">
              {pct >= 80
                ? `Excellent work on ${quizTitle.toLowerCase()}!`
                : pct >= 50
                ? `Good job! Reviewing key points will sharpen your mastery even further.`
                : `Nice effort! Review the slides and try again anytime.`}
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-400/40 px-3 py-1 text-xs font-black text-amber-300">
              <Sparkles className="w-3.5 h-3.5" /> +{spEarned} SP Earned
            </span>
          </div>

          <button
            type="button"
            onClick={handleContinue}
            className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 py-3.5 px-5 text-xs sm:text-sm font-black uppercase tracking-wider text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            {continueLabel} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // Question Flow Screen (matches Webbo3 Screenshot #5)
  const progressPct = Math.round(((qIdx + (answered ? 1 : 0)) / total) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-[#151821] text-white overflow-hidden shadow-2xl">
        {/* Progress Stripe */}
        <div className="h-1.5 w-full bg-white/10">
          <div
            className="h-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-black text-white">{quizTitle}</h3>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400 mt-0.5">
                {quizSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-blue-600/25 border border-sky-400/40 px-2.5 py-1 text-xs font-black text-sky-300">
                Q {qIdx + 1} / {total}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quiz"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-base sm:text-lg font-bold text-white leading-snug">
            {currentQ.question}
          </p>

          <div className="space-y-2.5">
            {currentQ.options.map((opt, idx) => {
              const isPicked = selectedIdx === idx;
              const isRightOpt = idx === currentQ.correctIndex;
              let cardCls = 'border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-slate-200';
              if (answered) {
                if (isRightOpt) {
                  cardCls = 'border-emerald-500 bg-emerald-500/20 text-emerald-200';
                } else if (isPicked) {
                  cardCls = 'border-rose-500 bg-rose-500/20 text-rose-200';
                } else {
                  cardCls = 'border-white/10 bg-white/[0.02] text-slate-500 opacity-70';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-left rounded-xl border px-4 py-3 text-sm font-semibold flex items-center gap-3 transition-all ${cardCls} ${
                    answered ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-black shrink-0 ${
                      answered && isRightOpt
                        ? 'bg-emerald-500 text-dark'
                        : answered && isPicked
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {OPTION_LETTERS[idx] || idx + 1}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {answered && isRightOpt && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                  {answered && isPicked && !isRightOpt && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`rounded-xl border p-3.5 text-xs font-semibold leading-relaxed ${
                isCorrect
                  ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                  : 'border-amber-500/40 bg-amber-950/50 text-amber-200'
              }`}
            >
              {isCorrect ? '✓ Correct! ' : 'Note: '}
              {currentQ.explanation}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">SCORE</p>
              <p className="text-base font-black text-white">
                {correctCount} / {total}
              </p>
            </div>
            <button
              type="button"
              disabled={!answered}
              onClick={handleNextOrFinish}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white cursor-pointer"
            >
              {qIdx < total - 1 ? 'Next Question →' : 'Finish'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
