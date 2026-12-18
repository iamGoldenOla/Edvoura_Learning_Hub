'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';

interface AnimatedTutorAvatarProps {
  src?: string;
  alt?: string;
  isSpeaking: boolean;
  wordProgress?: number;
  activeText?: string;
  voiceRole?: 'edina' | 'eddy';
  sizeClass?: string;
  roundedClass?: string;
  showEqualizer?: boolean;
}

// Phoneme-weighted syllable aperture sequence driven by spoken words so jaw
// openings correspond cleanly to vowels vs bilabial closures rather than random flicker.
const PHONEME_CADENCE = [0.22, 0.78, 0.96, 0.48, 0.14, 0.85, 0.62, 0.34];

function computeWordApertureTarget(word: string, tick: number): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return PHONEME_CADENCE[tick % PHONEME_CADENCE.length];
  const ch = clean[tick % clean.length] || 'a';
  if ('ao'.includes(ch)) return 0.95;
  if ('eu'.includes(ch)) return 0.76;
  if ('iy'.includes(ch)) return 0.56;
  if ('mbp'.includes(ch)) return 0.08;
  return 0.42;
}

export default function AnimatedTutorAvatar({
  src = TUTOR_EDINA_AVATAR.src,
  alt = 'Tutor Edina',
  isSpeaking,
  wordProgress = 0,
  activeText = '',
  voiceRole = 'edina',
  sizeClass = 'w-11 h-11',
  roundedClass = 'rounded-full',
  showEqualizer = false,
}: AnimatedTutorAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const [pulseStep, setPulseStep] = useState(0);

  const words = useMemo(
    () => activeText.trim().split(/\s+/).filter(Boolean),
    [activeText]
  );

  // Smooth audio cadence (~78ms) synced with active word index for real lip-sync articulation
  useEffect(() => {
    if (!isSpeaking) return;
    const timer = window.setInterval(() => {
      setPulseStep((prev) => (prev + 1) % 64);
    }, 78);
    return () => window.clearInterval(timer);
  }, [isSpeaking]);

  const currentWord =
    words.length > 0 ? words[Math.min(words.length - 1, Math.max(0, wordProgress))] || '' : '';

  const jawOpenRatio = isSpeaking
    ? Math.min(
        1,
        Math.max(
          0.12,
          computeWordApertureTarget(currentWord, pulseStep) *
            (0.75 + 0.25 * Math.sin(pulseStep * 1.15))
        )
      )
    : 0;

  // Calibrated anatomical lip-seam & chin zone inside 2:3 top-cropped square avatars
  const isEddy = voiceRole === 'eddy' || src.includes('mentor-tech');
  const mouthCenterX = isEddy ? 55 : 54.5;
  const mouthSeamY = isEddy ? 70.9 : 71.3;
  const mouthWidthPct = isEddy ? 20.5 : 21.5;

  // Subtle vertical jaw drop & micro head nod while speaking
  const jawDropPct = jawOpenRatio * 3.1;
  const headTiltDeg = isSpeaking ? Math.sin(pulseStep * 0.28) * 1.65 : 0;
  const headBobPx = isSpeaking ? Math.sin(pulseStep * 0.55) * 1.2 : 0;

  const accentRing = isSpeaking
    ? isEddy
      ? 'ring-[3px] ring-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.55)]'
      : 'ring-[3px] ring-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.55)]'
    : 'ring-1 ring-white/25';

  const barColor = isEddy ? 'bg-sky-400' : 'bg-emerald-400';

  return (
    <div className="relative inline-flex items-center gap-2 shrink-0">
      <div
        className={`relative aspect-square overflow-hidden transition-shadow duration-300 ${sizeClass} ${roundedClass} ${accentRing}`}
        style={{
          transform: isSpeaking
            ? `translateY(${headBobPx.toFixed(2)}px) rotate(${headTiltDeg.toFixed(2)}deg) scale(1.02)`
            : 'translateY(0px) rotate(0deg) scale(1)',
          transition: 'transform 95ms ease-out, box-shadow 300ms ease',
        }}
      >
        {/* Base high-res portrait layer (upper head + fixed upper lip) */}
        <img
          src={src}
          alt={alt}
          className="absolute inset-0 w-full h-full object-cover object-top select-none"
        />

        {/* Hidden SVG soft feathered mask matching the lower lip & chin curve */}
        <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
          <defs>
            <filter id={`jaw-feather-${uid}`}>
              <feGaussianBlur stdDeviation="0.012" />
            </filter>
            <mask id={`jaw-mask-${uid}`} maskContentUnits="objectBoundingBox">
              <rect x="0" y="0" width="1" height="1" fill="black" />
              <path
                d={
                  isEddy
                    ? 'M 0.37,0.708 Q 0.55,0.728 0.72,0.704 L 0.73,0.92 Q 0.55,0.96 0.37,0.92 Z'
                    : 'M 0.37,0.710 Q 0.545,0.732 0.72,0.700 L 0.71,0.88 Q 0.545,0.91 0.38,0.88 Z'
                }
                fill="white"
                filter={`url(#jaw-feather-${uid})`}
              />
            </mask>
          </defs>
        </svg>

        {/* Natural shaded interior mouth cavity revealed strictly between parted lips */}
        {isSpeaking && jawOpenRatio > 0.14 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 overflow-hidden rounded-[50%]"
            style={{
              left: `${mouthCenterX}%`,
              top: `${mouthSeamY - 0.35}%`,
              width: `${mouthWidthPct * (0.72 + jawOpenRatio * 0.24)}%`,
              height: `${(jawOpenRatio * 4.2).toFixed(2)}%`,
              background:
                'radial-gradient(ellipse at 50% 35%, #2D0C0C 0%, #160404 72%, rgba(22,4,4,0.6) 100%)',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.85)',
              transition: 'height 70ms linear, width 70ms linear',
            }}
          >
            {/* Subtle upper teeth edge visible on open vowel phonemes */}
            {jawOpenRatio > 0.52 && (
              <div
                className="w-[74%] mx-auto rounded-b-full"
                style={{
                  height: '32%',
                  background: 'rgba(255, 248, 240, 0.85)',
                }}
              />
            )}
          </div>
        )}

        {/* Articulated actual lower lip & chin slice shifting dynamically with jawOpenRatio */}
        {isSpeaking && (
          <img
            src={src}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-top select-none"
            style={{
              maskImage: `url(#jaw-mask-${uid})`,
              WebkitMaskImage: `url(#jaw-mask-${uid})`,
              transform: `translateY(${jawDropPct.toFixed(2)}%)`,
              transition: 'transform 70ms linear',
            }}
          />
        )}

        {/* Crisp studio audio-active badge when speaking */}
        {isSpeaking && (
          <div
            className={`pointer-events-none absolute bottom-1 right-1 rounded-full p-1 shadow-md flex items-center justify-center ${
              isEddy ? 'bg-sky-400 text-slate-950' : 'bg-emerald-400 text-slate-950'
            }`}
          >
            <Volume2 className="w-2.5 h-2.5 stroke-[2.8] animate-pulse" />
          </div>
        )}
      </div>

      {/* Equalizer bars */}
      {showEqualizer && isSpeaking && (
        <div className="flex items-end gap-[2.5px] h-4 px-1" aria-hidden="true">
          {[0, 1, 2, 3].map((bar) => (
            <span
              key={bar}
              className={`w-[3px] rounded-full ${barColor} transition-all duration-100`}
              style={{
                height: `${28 + ((pulseStep * 17 + bar * 29) % 72)}%`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
