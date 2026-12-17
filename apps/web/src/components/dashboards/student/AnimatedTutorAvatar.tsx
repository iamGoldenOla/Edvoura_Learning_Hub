'use client';

import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';

interface AnimatedTutorAvatarProps {
  src?: string;
  alt?: string;
  isSpeaking: boolean;
  wordProgress?: number;
  sizeClass?: string;
  roundedClass?: string;
  showEqualizer?: boolean;
}

export default function AnimatedTutorAvatar({
  src = TUTOR_EDINA_AVATAR.src,
  alt = 'Tutor Edina',
  isSpeaking,
  wordProgress = 0,
  sizeClass = 'w-11 h-11',
  roundedClass = 'rounded-full',
  showEqualizer = false,
}: AnimatedTutorAvatarProps) {
  const [pulseStep, setPulseStep] = useState(0);

  // Smooth audio equalizer wave animation driven by active audio state
  useEffect(() => {
    if (!isSpeaking) return;
    const timer = window.setInterval(() => {
      setPulseStep((prev) => (prev + 1) % 8);
    }, 115);
    return () => window.clearInterval(timer);
  }, [isSpeaking, wordProgress]);

  const activePulse = isSpeaking ? pulseStep : 0;

  return (
    <div className="relative inline-flex items-center gap-2 shrink-0">
      <div
        className={`relative aspect-square overflow-hidden transition-all duration-300 ${sizeClass} ${roundedClass} ${
          isSpeaking
            ? 'ring-[3px] ring-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.55)]'
            : 'ring-1 ring-white/25'
        }`}
        style={{
          transform: isSpeaking
            ? `translateY(${activePulse % 2 === 0 ? '-1px' : '0.5px'}) scale(1.015)`
            : 'scale(1)',
        }}
      >
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-cover object-top"
        />

        {/* Crisp studio audio-active badge when speaking (clean Webbo3 style, zero fake face overlays) */}
        {isSpeaking && (
          <div className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-full bg-emerald-500 text-slate-950 p-1 shadow-md flex items-center justify-center">
            <Volume2 className="w-3 h-3 stroke-[2.6] animate-pulse" />
          </div>
        )}
      </div>

      {/* Equalizer bars matching Webbo3 speaking audio signal */}
      {showEqualizer && isSpeaking && (
        <div className="flex items-end gap-[2.5px] h-4 px-1" aria-hidden="true">
          {[0, 1, 2, 3].map((bar) => (
            <span
              key={bar}
              className="w-[3px] rounded-full bg-emerald-400 transition-all duration-100"
              style={{
                height: `${30 + ((activePulse * 19 + bar * 31) % 70)}%`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
