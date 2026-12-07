'use client';

import React, { useEffect, useState } from 'react';

/**
 * Fixed 2D Neo-Brutalist school campus backdrop.
 * Tracks native window.scrollY progress (0..1) via requestAnimationFrame without
 * intercepting wheel or touch events. Decorative only (aria-hidden).
 */
export default function SchoolBackdrop2D({
  isActive = true,
}: {
  isActive?: boolean;
}) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      if (document.hidden || !isActive) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const next = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setProgress(next);
    };

    const onScroll = () => {
      if (document.hidden || !isActive) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && isActive) {
        update();
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isActive]);

  // Dusk transition kicks in smoothly across the final 25% of the campus walk
  const duskOpacity = Math.min(1, Math.max(0, (progress - 0.72) / 0.25));
  const cloudShift = Math.round(progress * 48);
  const skylineShift = Math.round(progress * 24);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Daylight sky base */}
      <div className="absolute inset-0 bg-[#F7F8FC]" />

      {/* Subtle architectural grid */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(#060E1C 1px, transparent 1px), linear-gradient(90deg, #060E1C 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Dusk sky overlay for Sheet 09 (Gates at Dusk) */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#060E1C] via-[#0A1628] to-[#112240] transition-opacity duration-200"
        style={{ opacity: duskOpacity }}
      />

      {/* Sun / Dusk Moon orb */}
      <div
        className="absolute right-6 top-20 h-16 w-16 rounded-full border-4 border-[#060E1C] sm:right-16 sm:top-24 sm:h-24 sm:w-24"
        style={{
          backgroundColor: duskOpacity > 0.5 ? '#F5C518' : '#FFD84D',
          transform: `translateY(${Math.round(progress * 60)}px)`,
          boxShadow: '6px 6px 0px #060E1C',
          opacity: 0.9,
        }}
      />

      {/* Geometric Neo-Brutalist Clouds */}
      <svg
        viewBox="0 0 1200 220"
        className="absolute left-0 top-14 w-full opacity-70"
        style={{ transform: `translateX(${-cloudShift}px)` }}
      >
        <g stroke="#060E1C" strokeWidth="4" fill="#FFFFFF">
          <rect x="70" y="55" width="130" height="40" rx="20" />
          <rect x="460" y="30" width="160" height="44" rx="22" />
          <rect x="920" y="70" width="140" height="38" rx="19" />
        </g>
      </svg>

      {/* Distant Campus Silhouette Strip (bottom) */}
      <svg
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-40 w-full sm:h-56"
        style={{ transform: `translateY(${Math.round(skylineShift * 0.4)}px)` }}
      >
        {/* Distant hills */}
        <path
          d="M0 190 Q240 130 480 185 T960 175 T1440 190 L1440 260 L0 260 Z"
          fill={duskOpacity > 0.5 ? '#112240' : '#E8ECF2'}
          stroke="#060E1C"
          strokeWidth="4"
        />
        {/* Stylized campus roofline silhouettes */}
        <g
          fill={duskOpacity > 0.5 ? '#1B3461' : '#FFFFFF'}
          stroke="#060E1C"
          strokeWidth="4"
        >
          <rect x="60" y="130" width="110" height="90" />
          <polygon points="50,130 115,90 180,130" />

          <rect x="240" y="110" width="90" height="110" />
          <rect x="270" y="80" width="30" height="30" />

          <rect x="1080" y="100" width="120" height="120" />
          <polygon points="1070,100 1140,65 1210,100" />

          <rect x="1260" y="125" width="110" height="95" />
        </g>
        {/* Campus ground */}
        <rect
          x="0"
          y="215"
          width="1440"
          height="45"
          fill={duskOpacity > 0.5 ? '#060E1C' : '#F7F8FC'}
          stroke="#060E1C"
          strokeWidth="4"
        />
      </svg>
    </div>
  );
}
