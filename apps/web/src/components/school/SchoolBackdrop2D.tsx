'use client';

import React, { useEffect, useState } from 'react';
import { SCHOOL_GRADES } from '@/lib/school/grades';

/**
 * Vibrant 2D Neo-Brutalist illustrated campus backdrop (Lite fallback).
 * Tracks native window.scrollY progress (0..1) via requestAnimationFrame and pauses
 * when the tab is hidden or the scene is off-screen.
 */
export default function SchoolBackdrop2D({
  isActive = true,
  forceDusk = false,
}: {
  isActive?: boolean;
  forceDusk?: boolean;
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

  const duskOpacity = forceDusk ? 1 : Math.min(1, Math.max(0, (progress - 0.76) / 0.2));
  const panX = Math.round(progress * 180);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Daylight sky + mint-green campus lawn */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#E6F2FF] via-[#EBF7EF] to-[#D4F0DE]" />

      {/* Dusk sky overlay */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#060E1C] via-[#0F1E3A] to-[#1A2D4F] transition-opacity duration-300"
        style={{ opacity: duskOpacity }}
      />

      {/* Sun / Dusk Moon orb */}
      <div
        className="absolute right-8 top-20 h-14 w-14 rounded-full border-3 border-[#060E1C] sm:right-20 sm:top-24 sm:h-20 sm:w-20"
        style={{
          backgroundColor: duskOpacity > 0.5 ? '#F5C518' : '#FFD84D',
          transform: `translateY(${Math.round(progress * 42)}px)`,
          boxShadow: '4px 4px 0px #060E1C',
        }}
      />

      {/* Illustrated Campus Panorama (right-weighted so it shines beside the left sheet) */}
      <svg
        viewBox="0 0 1400 720"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-[82vh] w-full"
      >
        <g style={{ transform: `translateX(${-panX * 0.25}px)` }}>
          {/* Distant Campus Lawn & Pond */}
          <ellipse
            cx="1060"
            cy="430"
            rx="210"
            ry="70"
            fill="#60A5FA"
            stroke="#060E1C"
            strokeWidth="4"
            opacity="0.85"
          />
          <path
            d="M0 470 Q 380 410 740 465 T 1400 440 L 1400 720 L 0 720 Z"
            fill={duskOpacity > 0.5 ? '#1B3B2B' : '#BCE8CA'}
            stroke="#060E1C"
            strokeWidth="4"
          />
          {/* Campus Walkway */}
          <path
            d="M520 720 L 660 470 L 820 470 L 980 720 Z"
            fill={duskOpacity > 0.5 ? '#334155' : '#FFFFFF'}
            stroke="#060E1C"
            strokeWidth="4"
          />
        </g>

        {/* Campus Landmarks & Gemstone Buildings */}
        <g style={{ transform: `translateX(${-panX}px)` }}>
          {/* Grand Campus Gate */}
          <g transform="translate(560, 355)">
            <rect x="0" y="30" width="22" height="105" fill="#060E1C" />
            <rect x="138" y="30" width="22" height="105" fill="#060E1C" />
            <rect
              x="-8"
              y="10"
              width="176"
              height="30"
              rx="6"
              fill="#F5C518"
              stroke="#060E1C"
              strokeWidth="4"
            />
            <text
              x="80"
              y="30"
              textAnchor="middle"
              fill="#060E1C"
              fontSize="12"
              fontWeight="900"
            >
              EDVOURA GATES
            </text>
          </g>

          {/* Clock Tower */}
          <g transform="translate(790, 250)">
            <rect
              x="0"
              y="40"
              width="58"
              height="185"
              fill="#F7F8FC"
              stroke="#060E1C"
              strokeWidth="4"
            />
            <polygon
              points="-4,40 29,0 62,40"
              fill="#1D4ED8"
              stroke="#060E1C"
              strokeWidth="4"
            />
            <circle cx="29" cy="72" r="18" fill="#FFFFFF" stroke="#060E1C" strokeWidth="3" />
            <line x1="29" y1="72" x2="29" y2="60" stroke="#060E1C" strokeWidth="3" />
            <line x1="29" y1="72" x2="39" y2="75" stroke="#DC2626" strokeWidth="2.5" />
          </g>

          {/* 6 Representative Gemstone Buildings */}
          {SCHOOL_GRADES.slice(0, 6).map((grade, idx) => {
            const x = 900 + idx * 115;
            const h = 95 + (idx % 3) * 28;
            const y = 470 - h;
            return (
              <g key={grade.id} transform={`translate(${x}, ${y})`}>
                <rect
                  x="0"
                  y="24"
                  width="92"
                  height={h}
                  rx="4"
                  fill="#F7F8FC"
                  stroke="#060E1C"
                  strokeWidth="4"
                />
                <polygon
                  points={`-6,24 46,0 98,24`}
                  fill={grade.accentColor}
                  stroke="#060E1C"
                  strokeWidth="4"
                />
                {/* Windows */}
                {[0, 1].map((row) =>
                  [0, 1, 2].map((col) => (
                    <rect
                      key={`${row}-${col}`}
                      x={12 + col * 26}
                      y={38 + row * 24}
                      width="16"
                      height="14"
                      rx="2"
                      fill={duskOpacity > 0.5 ? '#FFD166' : '#CFE4FF'}
                      stroke="#060E1C"
                      strokeWidth="2"
                    />
                  )),
                )}
                <rect
                  x="34"
                  y={h - 8}
                  width="24"
                  height="32"
                  fill={grade.accentColor}
                  stroke="#060E1C"
                  strokeWidth="3"
                />
              </g>
            );
          })}

          {/* Trees */}
          {[470, 520, 745, 865, 1180, 1340].map((tx, i) => (
            <g key={tx} transform={`translate(${tx}, ${435 + (i % 2) * 18})`}>
              <rect x="10" y="26" width="8" height="22" fill="#78350F" stroke="#060E1C" strokeWidth="2" />
              <circle cx="14" cy="18" r="18" fill="#16A34A" stroke="#060E1C" strokeWidth="3" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
