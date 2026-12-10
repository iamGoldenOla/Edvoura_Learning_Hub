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
      {/* Left & Right Architectural Gallery Curtains with Instant Sunlit Campus Poster Backdrop */}
      <div
        aria-hidden="true"
        className={`fixed inset-y-0 left-0 w-1/2 border-r border-[#0A1628]/10 transition-transform duration-700 ease-[cubic-bezier(0.77,0,0.175,1)] overflow-hidden ${
          opening ? '-translate-x-full' : 'translate-x-0'
        }`}
        style={{
          background:
            'linear-gradient(180deg, #E8F2FC 0%, #F7F9FB 56%, #E4F0E0 100%)',
        }}
      >
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(10,22,40,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(10,22,40,0.035) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>
      <div
        aria-hidden="true"
        className={`fixed inset-y-0 right-0 w-1/2 border-l border-[#0A1628]/10 transition-transform duration-700 ease-[cubic-bezier(0.77,0,0.175,1)] overflow-hidden ${
          opening ? 'translate-x-full' : 'translate-x-0'
        }`}
        style={{
          background:
            'linear-gradient(180deg, #E8F2FC 0%, #F7F9FB 56%, #E4F0E0 100%)',
        }}
      >
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(10,22,40,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(10,22,40,0.035) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* Instant First-Paint Full-Color Architectural School Campus Skyline Illustration (Cross-fades seamlessly into WebGL) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 flex items-end justify-center transition-opacity duration-500 ${
          opening ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <svg
          viewBox="0 0 1440 460"
          preserveAspectRatio="xMidYMax slice"
          className="w-full h-[55vh] min-h-[280px] opacity-85"
        >
          <defs>
            <linearGradient id="introHill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8BC285" />
              <stop offset="100%" stopColor="#5F9A58" />
            </linearGradient>
          </defs>
          {/* Rolling Lawn & Horizon */}
          <path d="M0,330 Q360,275 720,310 T1440,295 L1440,460 L0,460 Z" fill="url(#introHill)" opacity="0.45" />
          <path d="M0,365 Q480,330 960,355 T1440,345 L1440,460 L0,460 Z" fill="#74AE6E" opacity="0.55" />

          {/* Left U-Shaped Junior Courtyard Wing (Amber Timber + Green Eco Roof) */}
          <g transform="translate(150, 210)" opacity="0.55">
            <rect x="0" y="28" width="210" height="105" rx="4" fill="#D98A36" />
            <rect x="0" y="18" width="210" height="14" rx="2" fill="#FBF9F5" />
            <rect x="8" y="12" width="194" height="8" rx="2" fill="#4D9E59" />
            <rect x="20" y="45" width="44" height="30" rx="2" fill="#7DD3FC" />
            <rect x="80" y="45" width="50" height="30" rx="2" fill="#7DD3FC" />
            <rect x="146" y="45" width="44" height="30" rx="2" fill="#7DD3FC" />
          </g>

          {/* Center-Left Iconic L-Shaped Elementary Complex (Terracotta + Sky-Blue Roof + Yellow Canopy) */}
          <g transform="translate(460, 175)" opacity="0.72">
            <rect x="0" y="34" width="320" height="130" rx="4" fill="#E38B61" />
            <rect x="220" y="55" width="110" height="115" rx="4" fill="#E38B61" />
            <rect x="0" y="24" width="324" height="14" rx="2" fill="#2B8AE2" />
            <rect x="24" y="54" width="60" height="34" rx="2" fill="#BAE6FD" />
            <rect x="104" y="54" width="60" height="34" rx="2" fill="#BAE6FD" />
            <rect x="108" y="112" width="68" height="52" fill="#F5C518" />
            <rect x="120" y="122" width="44" height="42" fill="#0EA5E9" />
          </g>

          {/* Center-Right Brick Senior High Academy + Clock Spire */}
          <g transform="translate(880, 155)" opacity="0.62">
            <rect x="0" y="44" width="340" height="140" rx="4" fill="#BA4937" />
            <rect x="105" y="28" width="130" height="156" rx="4" fill="#FBF9F5" />
            <polygon points="170,0 138,28 202,28" fill="#2B8AE2" />
            <circle cx="170" cy="48" r="11" fill="#F5C518" />
            <rect x="16" y="64" width="68" height="32" rx="2" fill="#BAE6FD" />
            <rect x="256" y="64" width="68" height="32" rx="2" fill="#BAE6FD" />
          </g>

          {/* Boulevard & Yellow School Buses */}
          <rect x="0" y="388" width="1440" height="72" fill="#3B4758" opacity="0.45" />
          <g transform="translate(560, 366)" opacity="0.82">
            <rect x="0" y="0" width="76" height="28" rx="6" fill="#FACC15" />
            <rect x="8" y="6" width="44" height="10" rx="2" fill="#1E293B" />
            <circle cx="16" cy="28" r="6" fill="#111827" />
            <circle cx="60" cy="28" r="6" fill="#111827" />
          </g>
        </svg>
      </div>

      {/* Framed Architectural Corner Accents */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-5 sm:inset-8 border border-[#0A1628]/10 rounded-3xl transition-opacity duration-400 ${
          opening ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Synchronized Center Welcome Stage: Logo + Typewriter + Enter School CTA */}
      <div
        className={`relative z-10 w-full max-w-[660px] mx-4 rounded-[28px] bg-white/92 border border-[#0A1628]/12 px-6 py-9 sm:px-10 sm:py-11 text-center shadow-[0_28px_80px_rgba(10,22,40,0.08)] transition-all duration-400 ${
          opening ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        {/* Full Edvoura Logo Crest & Wordmark (synchronized with typewriter) */}
        <div className="inline-flex items-center gap-3.5 mb-7 animate-fade-up">
          <div className="relative h-11 w-11 sm:h-12 sm:w-12 shrink-0">
            <div className="absolute inset-0 rotate-12 rounded-xl bg-[#F5C518] shadow-[3px_3px_0px_rgba(10,22,40,0.18)]" />
            <div className="absolute inset-0 -rotate-6 flex items-center justify-center rounded-xl border-2 border-[#F5C518] bg-[#0A1628] shadow-md">
              <span className="font-heading text-xl font-black text-[#F5C518]">E</span>
            </div>
            <div className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#22C55E]" />
          </div>
          <div className="text-left">
            <span className="block font-heading text-xl sm:text-2xl font-black tracking-[-0.04em] uppercase text-[#0A1628] leading-none">
              EDVOURA
            </span>
            <span className="block font-heading text-[9px] font-black tracking-[0.18em] uppercase text-[#475569] mt-1">
              LEARNING <span className="text-[#D97706]">HUB</span>.
            </span>
          </div>
        </div>

        {/* Typewriter Headline */}
        <p className="font-heading font-extrabold text-xs sm:text-sm uppercase tracking-[0.22em] text-[#0A1628] min-h-[1.5rem]">
          {typedOne}
          {!typingDone && typedOne.length < LINE_ONE.length && (
            <span className="inline-block w-[2px] h-4 bg-[#F5C518] ml-1 align-middle animate-pulse" />
          )}
        </p>

        {/* Typewriter Tagline */}
        <h2
          style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
          className="mt-3 text-3xl sm:text-[2.65rem] font-bold tracking-tight text-[#0A1628] leading-[1.12] min-h-[3.5rem]"
        >
          <span className="relative inline-block">
            {typedTwo}
            {!opening && typedOne.length >= LINE_ONE.length && (
              <span className="inline-block w-[3px] h-8 sm:h-10 bg-[#F5C518] ml-1.5 align-middle animate-pulse" />
            )}
          </span>
        </h2>

        {/* Program Tags */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold text-[#475569]">
          <span className="px-3 py-1 rounded-full bg-[#F8F6F1] border border-[#0A1628]/10">Early Years</span>
          <span className="px-3 py-1 rounded-full bg-[#F8F6F1] border border-[#0A1628]/10">Grades 1–12</span>
          <span className="px-3 py-1 rounded-full bg-[#F8F6F1] border border-[#0A1628]/10">Exam Prep</span>
          <span className="px-3 py-1 rounded-full bg-[#F8F6F1] border border-[#0A1628]/10">Adult Education</span>
        </div>

        {/* Enter School CTA appearing with Logo & Typewriter */}
        <div className="mt-7 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={triggerOpen}
            className="inline-flex items-center gap-2.5 px-7 py-3 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] shadow-[4px_4px_0_0_#0A1628] hover:-translate-x-[1px] hover:-translate-y-[1px] transition-all cursor-pointer"
          >
            Enter School
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Hairline reveal progress indicator */}
          <div className="w-40 h-1 rounded-full bg-[#0A1628]/10 overflow-hidden mt-1">
            <div
              className="h-full bg-[#F5C518] transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
