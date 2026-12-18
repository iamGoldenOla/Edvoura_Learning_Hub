'use client';

import { useEffect, useState } from 'react';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import type { EdinaVirtualLesson } from '@/lib/edina/virtualLessonEngine';
import AnimatedTutorAvatar from './AnimatedTutorAvatar';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';

interface AnimatedWhiteboardStageProps {
  slide: EdinaVirtualLesson['slides'][number] | undefined;
  slideIdx: number;
  slideImageUrl: string;
  topic: string;
  isSpeaking: boolean;
  spokenWordIdx?: number;
  spokenText?: string;
  curriculumLabel?: string;
  keyVocabulary?: string[];
}

function MarkerNib() {
  return (
    <span
      className="inline-flex items-center align-middle ml-1 -translate-y-0.5 transition-transform duration-150"
      aria-hidden="true"
    >
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        className="drop-shadow-[0_2px_4px_rgba(15,23,42,0.35)] -rotate-12"
      >
        <path
          d="M16.5 3.5L20.5 7.5L8.2 19.8L3.2 20.8L4.2 15.8L16.5 3.5Z"
          fill="#0F172A"
          stroke="#FFFFFF"
          strokeWidth="1.4"
        />
        <path d="M14.2 5.8L18.2 9.8" stroke="#38BDF8" strokeWidth="1.8" />
        <circle cx="3.2" cy="20.8" r="1.4" fill="#2563EB" />
      </svg>
    </span>
  );
}

export default function AnimatedWhiteboardStage({
  slide,
  slideIdx,
  slideImageUrl,
  topic,
  isSpeaking,
  spokenWordIdx = 0,
  spokenText = '',
  curriculumLabel,
  keyVocabulary = [],
}: AnimatedWhiteboardStageProps) {
  const titleText = (slide?.title || topic).replace(/^\d+\.\s*/, '');
  const coreText = slide?.corePoint || '';
  const bullets = (slide?.bullets || []).slice(0, 3);
  const exampleText = slide?.workedExample || '';

  const [timerStep, setTimerStep] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [wipeActive, setWipeActive] = useState(false);

  const totalChars =
    titleText.length +
    coreText.length +
    bullets.reduce((sum, b) => sum + b.length, 0) +
    exampleText.length +
    12;

  const totalSpokenWords = Math.max(
    1,
    (spokenText || slide?.spokenScript || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length
  );

  // Trigger calm dry-erase wipe sweep + smooth ink timer on slide change
  useEffect(() => {
    const startWipe = window.setTimeout(() => {
      setWipeActive(true);
      setTimerStep(0);
    }, 0);
    const wipeOff = window.setTimeout(() => setWipeActive(false), 420);

    const gentleTimer = window.setInterval(() => {
      setTimerStep((prev) => {
        if (prev >= totalChars) {
          window.clearInterval(gentleTimer);
          return totalChars;
        }
        return prev + 1;
      });
    }, isSpeaking ? 65 : 42);

    return () => {
      window.clearTimeout(startWipe);
      window.clearTimeout(wipeOff);
      window.clearInterval(gentleTimer);
    };
  }, [slideIdx, topic, replayNonce, totalChars, isSpeaking]);

  const charStep =
    isSpeaking && spokenWordIdx > 0
      ? Math.max(
          timerStep,
          Math.min(
            totalChars,
            Math.round(((spokenWordIdx + 2) / totalSpokenWords) * totalChars)
          )
        )
      : timerStep;

  // Pure cumulative character slicing so React render stays 100% pure & immutable
  const titleOffset = 0;
  const coreOffset = titleText.length;
  const bulletOffsets = bullets.reduce<number[]>((acc, _b, i) => {
    const prevStart = i === 0 ? coreOffset + coreText.length : acc[i - 1] + bullets[i - 1].length;
    acc.push(prevStart);
    return acc;
  }, []);
  const bulletsEnd =
    bullets.length > 0
      ? bulletOffsets[bullets.length - 1] + bullets[bullets.length - 1].length
      : coreOffset + coreText.length;

  const shownTitle = titleText.slice(0, Math.max(0, charStep - titleOffset));
  const writingTitle = charStep < coreOffset;

  const shownCore = coreText.slice(0, Math.max(0, charStep - coreOffset));
  const writingCore = !writingTitle && charStep > coreOffset && charStep < coreOffset + coreText.length;

  const shownBullets = bullets.map((b, i) => {
    const start = bulletOffsets[i];
    const rel = Math.max(0, charStep - start);
    return {
      full: b,
      slice: b.slice(0, rel),
      activeHere: charStep > start && charStep < start + b.length,
    };
  });

  const shownExample = exampleText.slice(0, Math.max(0, charStep - bulletsEnd));
  const writingExample =
    !writingTitle &&
    !writingCore &&
    !shownBullets.some((b) => b.activeHere) &&
    charStep > bulletsEnd &&
    charStep < bulletsEnd + exampleText.length;

  const isWriting = charStep < totalChars;

  return (
    <div className="w-full max-w-5xl mx-auto">
      {/* Classroom Stage: Standing Tutor Edina + Interactive Dry-Erase Smartboard */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Left Presenter Podium: Tutor Edina Standing Beside the Board */}
        <div className="lg:col-span-3 rounded-2xl border-[2.5px] border-sky-400/50 bg-gradient-to-b from-[#0C2756] via-[#0B1E42] to-[#08132B] text-white p-3.5 flex flex-col items-center justify-between gap-2.5 shadow-[0_14px_32px_rgba(0,0,0,0.45)]">
          <div className="w-full flex items-center justify-between text-[9px] font-black uppercase tracking-wider">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-emerald-300">
              <span className={`w-1.5 h-1.5 rounded-full ${isSpeaking ? 'bg-emerald-400 animate-ping' : 'bg-emerald-400'}`} />
              {isSpeaking ? 'Teaching Board' : 'Standing By'}
            </span>
            <span className="text-amber-300">Board →</span>
          </div>

          <div className="relative flex flex-col items-center">
            <AnimatedTutorAvatar
              src={TUTOR_EDINA_AVATAR.src}
              alt="Tutor Edina at Classroom Board"
              voiceRole="edina"
              isSpeaking={isSpeaking}
              wordProgress={spokenWordIdx}
              activeText={spokenText || slide?.spokenScript || topic}
              sizeClass="w-24 h-24 sm:w-28 sm:h-28"
              roundedClass="rounded-2xl"
              showEqualizer
            />
            <div className="mt-2 text-center">
              <p className="text-xs font-black text-white">Tutor Edina</p>
              <p className="text-[10px] font-bold text-sky-300">21st-Century Lead Educator</p>
            </div>
          </div>

          {curriculumLabel ? (
            <div className="w-full rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-center">
              <p className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                Curriculum Lesson
              </p>
              <p className="text-[10px] font-bold text-slate-200 mt-0.5 leading-snug">
                {curriculumLabel}
              </p>
            </div>
          ) : (
            <div className="w-full rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-center text-[10px] font-semibold text-slate-300">
              Explaining concept step-by-step directly on the board.
            </div>
          )}
        </div>

        {/* Right Interactive Dry-Erase Smartboard */}
        <div className="lg:col-span-9 relative rounded-2xl border-[3px] border-slate-300 bg-[#FFFFFF] text-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.45),inset_0_2px_0_#FFFFFF] overflow-hidden">
        {/* Eraser Wipe Sweep Transition */}
        {wipeActive && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-transparent via-sky-200/70 to-white/95 animate-[pulse_0.4s_ease-out]"
          />
        )}

        {/* Faint Dry-Erase Grid Lines */}
        <div
          className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center min-h-[275px]"
          style={{
            backgroundImage:
              'radial-gradient(#CBD5E1 0.8px, transparent 0.8px)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* Left Side: Speech-Synced Handwritten Ink Notes */}
          <div className="lg:col-span-7 space-y-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-blue-700">
                <Sparkles className="w-3 h-3" /> Live Teaching Board
              </span>
              <button
                type="button"
                onClick={() => setReplayNonce((n) => n + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Replay Writing
              </button>
            </div>

            {/* Cobalt Blue Handwritten Heading */}
            <h2
              className="text-lg sm:text-2xl font-black text-blue-700 tracking-tight underline decoration-blue-300/80 decoration-2 underline-offset-4"
              style={{ fontFamily: '"Comic Sans MS", "Trebuchet MS", cursive, sans-serif' }}
            >
              {shownTitle}
              {writingTitle && <MarkerNib />}
            </h2>

            {/* Crimson Key Rule + Yellow Highlighter Box */}
            {shownCore && (
              <div className="rounded-xl bg-amber-100/75 border-l-4 border-rose-500 px-3 py-2 transition-all duration-300">
                <p
                  className="text-xs sm:text-sm font-extrabold text-rose-700 leading-snug"
                  style={{ fontFamily: '"Comic Sans MS", "Trebuchet MS", cursive, sans-serif' }}
                >
                  {shownCore}
                  {writingCore && <MarkerNib />}
                </p>
              </div>
            )}

            {/* Marker Bullet Notes */}
            <ul className="space-y-1.5 pl-1">
              {shownBullets.map(
                (item, idx) =>
                  item.slice && (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs sm:text-[13px] font-bold text-slate-800"
                    >
                      <span className="mt-0.5 text-emerald-600 font-black">✓</span>
                      <span>
                        {item.slice}
                        {item.activeHere && <MarkerNib />}
                      </span>
                    </li>
                  )
              )}
            </ul>

            {/* Worked Example Strip */}
            {shownExample && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/85 px-3 py-2 text-xs font-bold text-emerald-950">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 block">
                  Board Working
                </span>
                {shownExample}
                {writingExample && <MarkerNib />}
              </div>
            )}
          </div>

          {/* Right Side: Live Concept Diagram + Key Lesson Vocabulary */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center gap-2.5">
            <div className="w-full rounded-xl border-2 border-slate-200 bg-white p-2 shadow-sm">
              <img
                src={slideImageUrl}
                alt={titleText}
                className="w-full h-auto max-h-[195px] object-contain mx-auto rounded-lg"
              />
            </div>
            {keyVocabulary.length > 0 && (
              <div className="w-full rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-left">
                <p className="text-[9px] font-black uppercase tracking-wider text-sky-800 flex items-center gap-1">
                  <BookOpen className="w-3 h-3" /> Lesson Key Terms
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {keyVocabulary.slice(0, 5).map((term) => (
                    <span
                      key={term}
                      className="rounded-md bg-white border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-slate-800"
                    >
                      {term}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Whiteboard Marker & Eraser Tray matching Webbo3 Board */}
        <div className="h-5 bg-gradient-to-b from-slate-200 to-slate-300 border-t border-slate-300 px-4 flex items-center justify-between text-[10px] font-bold text-slate-600">
          <div className="flex items-center gap-2">
            <span className="inline-block w-6 h-1.5 rounded-full bg-blue-600 shadow-sm" />
            <span className="inline-block w-6 h-1.5 rounded-full bg-rose-600 shadow-sm" />
            <span className="inline-block w-6 h-1.5 rounded-full bg-emerald-600 shadow-sm" />
            <span className="inline-block w-8 h-2 rounded-sm bg-slate-800 border border-slate-600 ml-2" />
          </div>
          <span>{isWriting ? 'Tutor Edina is writing cleanly...' : 'Board notes complete'}</span>
        </div>
        </div>
      </div>
    </div>
  );
}
