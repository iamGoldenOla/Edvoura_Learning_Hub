'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Award, Flower2, Sparkles, Star, X } from 'lucide-react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';
import { speakGuidanceText } from '@/lib/voice/speak';

interface EdvouraCelebrationModalProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  headline: string;
  praiseMessage: string;
  starsAwarded?: number;
  unlockedSticker?: string;
  gardenHref?: string;
}

const CONFETTI_PIECES = [
  'bg-yellow top-3 left-6 rotate-12',
  'bg-emerald-400 top-6 left-20 -rotate-12',
  'bg-sky-400 top-4 right-20 rotate-45',
  'bg-rose-400 top-8 right-8 -rotate-45',
  'bg-amber-300 top-16 left-12 rotate-12',
  'bg-purple-400 top-14 right-14 -rotate-12',
];

export function EdvouraCelebrationModal({
  open,
  onClose,
  studentName,
  headline,
  praiseMessage,
  starsAwarded = 10,
  unlockedSticker = 'Bright Sprout Sticker',
  gardenHref = '/dash/student/garden',
}: EdvouraCelebrationModalProps) {
  useEffect(() => {
    if (!open) return;
    const firstName = studentName.split(' ')[0] || 'Explorer';
    speakGuidanceText(
      `Well done, ${firstName}! You earned ${starsAwarded} stars! ${praiseMessage}`,
      { rate: 0.94 }
    );
  }, [open, praiseMessage, starsAwarded, studentName]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="relative w-full max-w-md rounded-[28px] border-[4px] border-dark bg-white p-6 sm:p-7 shadow-[10px_10px_0px_#060E1C] text-center space-y-5 overflow-hidden">
        {CONFETTI_PIECES.map((cls, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`absolute w-3 h-3 rounded-sm border border-dark animate-bounce ${cls}`}
          />
        ))}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration"
          className="absolute top-3 right-3 w-8 h-8 rounded-full border-2 border-dark bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer z-10"
        >
          <X className="w-4 h-4 text-dark" />
        </button>

        <div className="flex flex-col items-center gap-2 pt-2">
          <div className="relative">
            <img
              src={TUTOR_EDINA_AVATAR.src}
              alt="Tutor Edina"
              className="w-16 h-16 rounded-full object-cover object-top border-[3px] border-dark shadow-[3px_3px_0px_#060E1C]"
            />
            <span className="absolute -bottom-1 -right-2 rounded-full bg-yellow border-2 border-dark px-2 py-0.5 text-[10px] font-black text-dark flex items-center gap-0.5">
              <Star className="w-3 h-3 fill-current" /> +{starsAwarded}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border-2 border-dark px-3 py-0.5 text-[10px] font-black uppercase text-emerald-950">
            <Sparkles className="w-3 h-3" /> Achievement Unlocked!
          </span>
        </div>

        <div className="space-y-2">
          <h3 className="text-2xl font-black text-dark tracking-tight">{headline}</h3>
          <p className="text-sm font-bold text-slate-600 leading-relaxed">{praiseMessage}</p>
        </div>

        <div className="rounded-2xl border-2 border-dark bg-amber-50 p-3.5 flex items-center justify-center gap-2.5 text-xs font-black text-dark">
          <Award className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Garden Reward: {unlockedSticker}</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Link
            href={gardenHref}
            onClick={onClose}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-dark bg-emerald-400 hover:bg-emerald-500 px-4 py-3 text-xs font-black text-dark shadow-[3px_3px_0px_#060E1C]"
          >
            <Flower2 className="w-4 h-4" /> Visit Magic Garden
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border-2 border-dark bg-yellow hover:bg-yellow/90 px-4 py-3 text-xs font-black text-dark cursor-pointer"
          >
            Keep Going!
          </button>
        </div>
      </div>
    </div>
  );
}
