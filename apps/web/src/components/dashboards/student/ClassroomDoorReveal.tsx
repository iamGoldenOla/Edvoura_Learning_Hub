'use client';

import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface ClassroomDoorRevealProps {
  campusLabel?: string;
  gradeLabel: string;
  alwaysPlay?: boolean;
  storageKey?: string;
  onUnlocked?: () => void;
}

export function ClassroomDoorReveal({
  campusLabel = 'EDVOURA DIGITAL SCHOOL',
  gradeLabel,
  alwaysPlay = false,
  storageKey = 'edvoura_door_unlocked',
  onUnlocked,
}: ClassroomDoorRevealProps) {
  const [visible, setVisible] = useState(alwaysPlay);
  const [progress, setProgress] = useState(12);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!alwaysPlay && sessionStorage.getItem(storageKey) === '1') {
      onUnlocked?.();
      return;
    }

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      if (!alwaysPlay) sessionStorage.setItem(storageKey, '1');
      setVisible(false);
      onUnlocked?.();
      return;
    }

    setVisible(true);
    setOpening(false);
    setProgress(12);
    const t1 = setTimeout(() => setProgress(62), 180);
    const t2 = setTimeout(() => {
      setProgress(100);
      setOpening(true);
    }, 620);
    const t3 = setTimeout(() => {
      if (!alwaysPlay) sessionStorage.setItem(storageKey, '1');
      setVisible(false);
      onUnlocked?.();
    }, 1150);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [alwaysPlay, storageKey, gradeLabel, onUnlocked]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Entering your classroom"
      className={`fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#F4F1EA] transition-opacity duration-300 ${
        opening ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top School Wing Banner */}
      <div className="mb-8 rounded-2xl bg-[#0A2463] px-7 py-3.5 text-center shadow-lg border-2 border-[#060E1C]">
        <p className="text-[10px] font-black uppercase tracking-[0.22em] text-yellow">
          {campusLabel}
        </p>
        <p className="font-heading text-lg sm:text-xl font-extrabold text-white mt-0.5">
          {gradeLabel}
        </p>
        <p className="text-[11px] font-semibold text-white/75 mt-0.5">Classroom</p>
      </div>

      {/* Warm Wooden Double Classroom Door Frame */}
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-t-xl border-[6px] border-[#593318] bg-[#40230F] shadow-2xl overflow-hidden flex">
        <div
          className={`w-1/2 h-full bg-[#7A4926] border-r-2 border-[#4C2A12] flex flex-col items-center pt-5 transition-transform duration-500 origin-left ${
            opening ? '-translate-x-10 scale-x-75' : 'translate-x-0'
          }`}
        >
          <div className="w-16 h-16 rounded-md bg-sky-200 border-2 border-[#593318] relative overflow-hidden">
            <div className="absolute -inset-2 rotate-12 w-3 bg-white/40 h-24" />
          </div>
          <div className="mt-10 ml-auto mr-2 w-2 h-9 rounded-full bg-amber-300 border border-[#593318]" />
        </div>
        <div
          className={`w-1/2 h-full bg-[#7A4926] border-l-2 border-[#4C2A12] flex flex-col items-center pt-5 transition-transform duration-500 origin-right ${
            opening ? 'translate-x-10 scale-x-75' : 'translate-x-0'
          }`}
        >
          <div className="w-16 h-16 rounded-md bg-sky-200 border-2 border-[#593318] relative overflow-hidden">
            <div className="absolute -inset-2 rotate-12 w-3 bg-white/40 h-24" />
          </div>
          <div className="mt-10 mr-auto ml-2 w-2 h-9 rounded-full bg-amber-300 border border-[#593318]" />
        </div>
      </div>
      <div className="w-full max-w-md h-4 bg-[#C4A484] rounded-b-lg" />

      <div className="mt-6 flex flex-col items-center gap-2.5 w-60">
        <p className="text-xs font-extrabold text-[#40230F] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Unlocking the door
        </p>
        <div className="w-full h-2 rounded-full bg-[#DED6C6] overflow-hidden">
          <div
            className="h-full bg-[#0A2463] rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (!alwaysPlay) sessionStorage.setItem(storageKey, '1');
            setVisible(false);
            onUnlocked?.();
          }}
          className="mt-2 text-[11px] font-bold text-[#0A2463]/70 hover:text-[#0A2463] underline cursor-pointer"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
