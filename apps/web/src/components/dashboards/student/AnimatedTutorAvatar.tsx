'use client';

import { useEffect, useState } from 'react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';

interface AnimatedTutorAvatarProps {
  src?: string;
  alt?: string;
  isSpeaking: boolean;
  wordProgress?: number;
  sizeClass?: string;
  roundedClass?: string;
  showEqualizer?: boolean;
  lipCenterX?: number; // percentage (default calibrated to Tutor Edina portrait: 53.5%)
  lipCenterY?: number; // percentage on square object-top frame (default: 70.5%)
}

export default function AnimatedTutorAvatar({
  src = TUTOR_EDINA_AVATAR.src,
  alt = 'Tutor Edina',
  isSpeaking,
  wordProgress = 0,
  sizeClass = 'w-11 h-11',
  roundedClass = 'rounded-full',
  showEqualizer = false,
  lipCenterX = 53.5,
  lipCenterY = 70.5,
}: AnimatedTutorAvatarProps) {
  const [visemePhase, setVisemePhase] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);

  // Smooth syllable mouth cadence synchronized with speaking state and word ticks
  useEffect(() => {
    if (!isSpeaking) {
      setVisemePhase(0);
      return;
    }
    const timer = window.setInterval(() => {
      setVisemePhase((prev) => (prev + 1) % 6);
    }, 95);
    return () => window.clearInterval(timer);
  }, [isSpeaking, wordProgress]);

  // Subtle periodic natural blink
  useEffect(() => {
    const blinkLoop = window.setInterval(() => {
      setIsBlinking(true);
      window.setTimeout(() => setIsBlinking(false), 130);
    }, 4200);
    return () => window.clearInterval(blinkLoop);
  }, []);

  // Map viseme index to natural lip aperture & width
  const mouthProfiles = [
    { scaleY: 0.25, scaleX: 1.02, teeth: 0.15 }, // gently parted
    { scaleY: 0.92, scaleX: 0.94, teeth: 0.85 }, // clear open 'ah'
    { scaleY: 0.55, scaleX: 0.78, teeth: 0.35 }, // rounded 'oh'
    { scaleY: 1.05, scaleX: 1.02, teeth: 0.95 }, // wide syllable
    { scaleY: 0.4, scaleX: 1.06, teeth: 0.55 },  // 'ee' / smile transition
    { scaleY: 0.75, scaleX: 0.88, teeth: 0.7 },   // mid vowel
  ];
  const profile = mouthProfiles[visemePhase] || mouthProfiles[0];

  return (
    <div className="relative inline-flex items-center gap-2 shrink-0">
      <div
        className={`relative aspect-square overflow-hidden transition-all duration-300 ${sizeClass} ${roundedClass} ${
          isSpeaking
            ? 'ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.5)]'
            : 'ring-1 ring-white/25'
        }`}
        style={{
          transform: isSpeaking
            ? `translateY(${visemePhase % 2 === 0 ? '-0.8px' : '0.6px'}) scale(${
                isBlinking ? '0.995' : '1.02'
              })`
            : 'scale(1)',
        }}
      >
        <img
          src={src}
          alt={alt}
          className={`w-full h-full object-cover object-top transition-transform duration-150 ${
            isBlinking ? 'brightness-95' : 'brightness-100'
          }`}
        />

        {/* Animated anatomical lip/jaw articulation overlay calibrated to Tutor Edina's face */}
        {src === TUTOR_EDINA_AVATAR.src && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute transition-opacity duration-100"
            style={{
              left: `${lipCenterX}%`,
              top: `${lipCenterY}%`,
              width: '21%',
              height: '12%',
              transform: 'translate(-50%, -50%)',
              opacity: isSpeaking ? 0.92 : 0,
            }}
          >
            {/* Subtle chin shadow motion */}
            <div
              className="w-full h-full rounded-full flex items-center justify-center relative"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(58,20,14,0.88) 38%, rgba(164,84,58,0.45) 75%, transparent 100%)',
                transform: `scaleX(${profile.scaleX}) scaleY(${profile.scaleY})`,
                transition: 'transform 75ms ease-out',
              }}
            >
              {/* Soft upper lip contour */}
              <div
                className="absolute top-[6%] w-[78%] h-[28%] rounded-full"
                style={{ backgroundColor: 'rgba(182, 95, 68, 0.85)' }}
              />
              {/* Subtle upper teeth glimmer during open vowels */}
              <div
                className="w-[54%] h-[26%] rounded-sm bg-[#F7ECE6]"
                style={{ opacity: profile.teeth * 0.72 }}
              />
              {/* Warm lower lip highlight */}
              <div
                className="absolute bottom-[4%] w-[74%] h-[32%] rounded-full"
                style={{ backgroundColor: 'rgba(208, 122, 92, 0.9)' }}
              />
            </div>
          </div>
        )}

        {/* Active studio glow wash when speaking */}
        {isSpeaking && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-emerald-500/15 via-transparent to-transparent animate-pulse"
          />
        )}
      </div>

      {/* Equalizer bars matching Webbo3 speaking waveform indicator */}
      {showEqualizer && isSpeaking && (
        <div className="flex items-end gap-[2.5px] h-4 px-1" aria-hidden="true">
          {[0, 1, 2, 3].map((bar) => (
            <span
              key={bar}
              className="w-[3px] rounded-full bg-emerald-400 transition-all duration-100"
              style={{
                height: `${35 + ((visemePhase * 17 + bar * 29) % 65)}%`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
