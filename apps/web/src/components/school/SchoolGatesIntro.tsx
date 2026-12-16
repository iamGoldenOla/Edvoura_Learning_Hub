'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface SchoolGatesIntroProps {
  isLite: boolean;
  reducedMotion: boolean;
  sceneReady: boolean;
  onRevealStart?: () => void;
}

const LINE_ONE = 'WELCOME TO EDVOURA LEARNING HUB';
const LINE_TWO = "Where Learners' Dreams Come True.";

export default function SchoolGatesIntro({
  isLite,
  reducedMotion,
  sceneReady,
  onRevealStart,
}: SchoolGatesIntroProps) {
  const [typedOne, setTypedOne] = useState(LINE_ONE.slice(0, 1));
  const [typedTwo, setTypedTwo] = useState(reducedMotion ? LINE_TWO : '');
  const [typingDone, setTypingDone] = useState(reducedMotion);
  const [opening, setOpening] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const revealFiredRef = useRef(false);

  const triggerOpen = () => {
    if (revealFiredRef.current) return;
    revealFiredRef.current = true;
    setOpening(true);
    onRevealStart?.();
    window.setTimeout(() => {
      setDismissed(true);
    }, 850);
  };

  useEffect(() => {
    if (reducedMotion) {
      setTypedOne(LINE_ONE);
      setTypedTwo(LINE_TWO);
      setTypingDone(true);
      return;
    }

    let i1 = 1;
    let i2 = 0;
    let timer2: number | undefined;
    setTypedOne(LINE_ONE.slice(0, 1));

    const timer1 = window.setInterval(() => {
      i1 += 1;
      setTypedOne(LINE_ONE.slice(0, i1));
      if (i1 >= LINE_ONE.length) {
        window.clearInterval(timer1);
        timer2 = window.setInterval(() => {
          i2 += 1;
          setTypedTwo(LINE_TWO.slice(0, i2));
          if (i2 >= LINE_TWO.length) {
            if (timer2) window.clearInterval(timer2);
            setTypingDone(true);
          }
        }, 12);
      }
    }, 10);

    return () => {
      window.clearInterval(timer1);
      if (timer2) window.clearInterval(timer2);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (opening || dismissed) return;
    if (typingDone && (sceneReady || isLite)) {
      const t = window.setTimeout(triggerOpen, reducedMotion ? 120 : 240);
      return () => window.clearTimeout(t);
    }
    const maxWait = window.setTimeout(triggerOpen, 1500);
    return () => window.clearTimeout(maxWait);
  }, [typingDone, sceneReady, isLite, reducedMotion, opening, dismissed]);

  if (dismissed) return null;

  const progressPct = Math.min(
    100,
    Math.round(((typedOne.length + typedTwo.length) / (LINE_ONE.length + LINE_TWO.length)) * 100),
  );

  return (
    <div
      role="region"
      aria-label="Edvoura School Gates Introduction"
      data-intro-mode={reducedMotion || isLite ? 'fade' : 'gates'}
      className="fixed inset-0 z-[70] pointer-events-auto overflow-hidden flex items-center justify-center"
    >
      {/* Solid Daylight Sky Left Gallery Door with Gentle Clouds (Zero Gradients / Zero Heavy Navy) */}
      <div
        aria-hidden="true"
        className={`fixed inset-y-0 left-0 w-1/2 bg-[#DCEFFF] border-r-2 border-[#F5C518] transition-transform duration-700 ease-[cubic-bezier(0.77,0,0.175,1)] overflow-hidden ${
          opening ? '-translate-x-full' : 'translate-x-0'
        }`}
      >
        <style>{`
          @keyframes edvCloudDrop {
            0% { transform: translateY(-22px); opacity: 0.75; }
            50% { transform: translateY(8px); opacity: 1; }
            100% { transform: translateY(-22px); opacity: 0.75; }
          }
          @keyframes edvCloudDrift {
            0% { transform: translateX(-18px); }
            50% { transform: translateX(22px); }
            100% { transform: translateX(-18px); }
          }
        `}</style>
        {/* Solid crisp puffy clouds drifting gently */}
        <div
          className="absolute top-[11%] left-[10%] w-48 h-14 bg-white rounded-full hidden sm:block"
          style={reducedMotion ? undefined : { animation: 'edvCloudDrop 7s ease-in-out infinite' }}
        >
          <span className="absolute -top-6 left-7 w-16 h-16 bg-white rounded-full" />
          <span className="absolute -top-9 left-16 w-20 h-20 bg-white rounded-full" />
          <span className="absolute -top-4 right-5 w-12 h-12 bg-white rounded-full" />
        </div>
        <div
          className="absolute top-[28%] right-[14%] w-36 h-11 bg-[#F4FAFF] rounded-full hidden md:block"
          style={reducedMotion ? undefined : { animation: 'edvCloudDrift 9s ease-in-out infinite' }}
        >
          <span className="absolute -top-5 left-5 w-12 h-12 bg-[#F4FAFF] rounded-full" />
          <span className="absolute -top-7 left-12 w-14 h-14 bg-[#F4FAFF] rounded-full" />
        </div>
        <div
          className="absolute bottom-[28%] left-[18%] w-32 h-10 bg-white rounded-full hidden md:block"
          style={reducedMotion ? undefined : { animation: 'edvCloudDrop 8.5s ease-in-out infinite 1s' }}
        >
          <span className="absolute -top-4 left-6 w-12 h-12 bg-white rounded-full" />
          <span className="absolute -top-6 right-5 w-14 h-14 bg-white rounded-full" />
        </div>

        {/* Clean solid meadow horizon & minimal architectural trim */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#CBE7D5] border-t-2 border-[#A7D7BA]" />
        <div className="absolute bottom-0 left-0 right-0 h-5 bg-[#FAF7F0] border-t-2 border-[#0A1628]/15" />
      </div>

      {/* Solid Daylight Sky Right Gallery Door with Sun Crest & Clouds (Zero Gradients) */}
      <div
        aria-hidden="true"
        className={`fixed inset-y-0 right-0 w-1/2 bg-[#DCEFFF] border-l-2 border-[#F5C518] transition-transform duration-700 ease-[cubic-bezier(0.77,0,0.175,1)] overflow-hidden ${
          opening ? 'translate-x-full' : 'translate-x-0'
        }`}
      >
        {/* Crisp solid sun crest */}
        <div className="absolute top-[10%] right-[14%] w-20 h-20 rounded-full bg-white/80 flex items-center justify-center hidden sm:flex">
          <div className="w-12 h-12 rounded-full bg-[#F5C518]" />
        </div>

        {/* Solid crisp puffy clouds drifting gently */}
        <div
          className="absolute top-[20%] left-[14%] w-44 h-13 bg-white rounded-full hidden sm:block"
          style={reducedMotion ? undefined : { animation: 'edvCloudDrift 8s ease-in-out infinite 0.5s' }}
        >
          <span className="absolute -top-5 left-6 w-14 h-14 bg-white rounded-full" />
          <span className="absolute -top-8 left-16 w-18 h-18 bg-white rounded-full" />
          <span className="absolute -top-4 right-5 w-12 h-12 bg-white rounded-full" />
        </div>
        <div
          className="absolute bottom-[30%] right-[16%] w-36 h-11 bg-[#F4FAFF] rounded-full hidden md:block"
          style={reducedMotion ? undefined : { animation: 'edvCloudDrop 7.5s ease-in-out infinite 1.4s' }}
        >
          <span className="absolute -top-5 left-5 w-12 h-12 bg-[#F4FAFF] rounded-full" />
          <span className="absolute -top-7 left-12 w-14 h-14 bg-[#F4FAFF] rounded-full" />
        </div>

        {/* Clean solid meadow horizon & minimal architectural trim */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#CBE7D5] border-t-2 border-[#A7D7BA]" />
        <div className="absolute bottom-0 left-0 right-0 h-5 bg-[#FAF7F0] border-t-2 border-[#0A1628]/15" />
      </div>

      {/* Crisp Solid White School Crest Plaque Centered Across the Sky Gates (Zero Gradients / Zero Heavy Shadows) */}
      <div
        className={`relative z-10 w-full max-w-[640px] mx-4 rounded-3xl bg-white border-[3px] border-[#0A1628] overflow-hidden text-center transition-all duration-400 ${
          opening ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <div className="h-2.5 w-full bg-[#F5C518] border-b-2 border-[#0A1628]" />
        <div className="px-6 py-8 sm:px-10 sm:py-10">
          {/* Solid Edvoura Logo Crest & Wordmark */}
          <div className="inline-flex items-center gap-3.5 mb-5 animate-fade-up">
            <div className="relative h-12 w-12 shrink-0 flex items-center justify-center rounded-xl border-[3px] border-[#0A1628] bg-[#F5C518]">
              <span className="font-heading text-2xl font-black text-[#0A1628] leading-none">E</span>
              <span className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#22C55E]" />
            </div>
            <div className="text-left">
              <span className="block font-heading text-xl sm:text-2xl font-black tracking-[-0.04em] uppercase text-[#0A1628] leading-none">
                EDVOURA
              </span>
              <span className="block font-heading text-[9px] font-black tracking-[0.18em] uppercase text-[#0A1628] mt-1">
                LEARNING <span className="text-[#D97706]">HUB</span>.
              </span>
            </div>
          </div>

          {/* Typewriter Headline */}
          <p className="font-heading font-black text-xs sm:text-sm uppercase tracking-[0.22em] text-[#0A1628] min-h-[1.5rem]">
            {typedOne}
            {!typingDone && typedOne.length < LINE_ONE.length && (
              <span className="inline-block w-[2px] h-4 bg-[#0A1628] ml-1 align-middle" />
            )}
          </p>

          {/* Typewriter Tagline */}
          <h2
            style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
            className="mt-3 text-3xl sm:text-[2.6rem] font-bold tracking-tight text-[#0A1628] leading-[1.12] min-h-[3.5rem]"
          >
            <span className="relative inline-block">
              {typedTwo}
              {!opening && typedOne.length >= LINE_ONE.length && (
                <span className="inline-block w-[3px] h-8 sm:h-10 bg-[#0A1628] ml-1.5 align-middle" />
              )}
            </span>
          </h2>

          {/* Clean Program Tags */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold text-[#0A1628]">
            <span className="px-3 py-1 rounded-full bg-[#FAF7F0] border border-[#0A1628]/25">Early Years</span>
            <span className="px-3 py-1 rounded-full bg-[#FAF7F0] border border-[#0A1628]/25">Grades 1–12</span>
            <span className="px-3 py-1 rounded-full bg-[#FAF7F0] border border-[#0A1628]/25">Exam Prep</span>
            <span className="px-3 py-1 rounded-full bg-[#FAF7F0] border border-[#0A1628]/25">Adult Education</span>
          </div>

          {/* Enter School Flat Solid CTA */}
          <div className="mt-7 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={triggerOpen}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#0A1628] text-[#F5C518] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] hover:bg-[#132645] transition-colors cursor-pointer"
            >
              Enter School
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Flat Solid Reveal Bar */}
            <div className="w-40 h-1.5 rounded-full bg-[#0A1628]/15 overflow-hidden mt-1">
              <div
                className="h-full bg-[#0A1628] transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
