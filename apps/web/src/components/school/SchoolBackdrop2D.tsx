'use client';

import React, { useEffect, useState } from 'react';
import { SCHOOL_GRADES } from '@/lib/school/grades';

/**
 * Rich 2D Isometric School Campus Backdrop (Lite fallback).
 * Renders asphalt perimeter road, moving school bus, central quad, sports pitch,
 * multi-part school buildings with glass bays, and walking student sprites.
 * Pauses animation when tab is hidden or scene is off-screen.
 */
export default function SchoolBackdrop2D({
  isActive = true,
  forceDusk = false,
}: {
  isActive?: boolean;
  forceDusk?: boolean;
}) {
  const [progress, setProgress] = useState(0);
  const [busOffset, setBusOffset] = useState(0);

  useEffect(() => {
    let rafId = 0;
    let busRaf = 0;
    let start = performance.now();

    const updateScroll = () => {
      if (document.hidden || !isActive) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };

    const tickBus = (now: number) => {
      if (document.hidden || !isActive) {
        busRaf = 0;
        return;
      }
      const elapsed = (now - start) / 1000;
      setBusOffset((elapsed * 75) % 1600);
      busRaf = requestAnimationFrame(tickBus);
    };

    const onScroll = () => {
      if (document.hidden || !isActive) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScroll);
    };

    const onVisibility = () => {
      if (document.hidden || !isActive) {
        if (rafId) cancelAnimationFrame(rafId);
        if (busRaf) cancelAnimationFrame(busRaf);
        rafId = 0;
        busRaf = 0;
      } else {
        start = performance.now();
        updateScroll();
        if (!busRaf) busRaf = requestAnimationFrame(tickBus);
      }
    };

    updateScroll();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && isActive && !document.hidden) {
      busRaf = requestAnimationFrame(tickBus);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (busRaf) cancelAnimationFrame(busRaf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isActive]);

  const duskOpacity = forceDusk ? 1 : Math.min(1, Math.max(0, (progress - 0.78) / 0.18));
  const panX = Math.round(progress * 260);
  const winFill = duskOpacity > 0.5 ? '#FFD166' : '#BAE6FD';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Daylight Sky */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#DCEEFF] via-[#E8F6EE] to-[#C8EED6]" />

      {/* Dusk Overlay */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#060E1C] via-[#0E1E3A] to-[#192D4E] transition-opacity duration-300"
        style={{ opacity: duskOpacity }}
      />

      {/* Sun / Dusk Moon */}
      <div
        className="absolute right-10 top-20 h-14 w-14 rounded-full border-3 border-[#060E1C] sm:right-20 sm:top-24 sm:h-20 sm:w-20"
        style={{
          backgroundColor: duskOpacity > 0.5 ? '#F5C518' : '#FFD84D',
          transform: `translateY(${Math.round(progress * 40)}px)`,
          boxShadow: '4px 4px 0px #060E1C',
        }}
      />

      <svg
        viewBox="0 0 1500 760"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-[85vh] w-full"
      >
        {/* Campus Lawn & Asphalt Perimeter Road */}
        <path
          d="M0 440 L1500 440 L1500 760 L0 760 Z"
          fill={duskOpacity > 0.5 ? '#132A20' : '#C8EED6'}
          stroke="#060E1C"
          strokeWidth="4"
        />
        <rect x="0" y="625" width="1500" height="72" fill="#334155" stroke="#060E1C" strokeWidth="4" />
        <line
          x1="0"
          y1="661"
          x2="1500"
          y2="661"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeDasharray="24 18"
        />

        {/* Moving School Bus & Parent Car on Perimeter Road */}
        <g transform={`translate(${busOffset - 140}, 630)`}>
          <rect x="0" y="4" width="96" height="36" rx="6" fill="#F5C518" stroke="#060E1C" strokeWidth="3" />
          <rect x="10" y="10" width="20" height="14" rx="2" fill={winFill} stroke="#060E1C" strokeWidth="2" />
          <rect x="35" y="10" width="20" height="14" rx="2" fill={winFill} stroke="#060E1C" strokeWidth="2" />
          <rect x="60" y="10" width="24" height="14" rx="2" fill={winFill} stroke="#060E1C" strokeWidth="2" />
          <circle cx="22" cy="42" r="8" fill="#060E1C" />
          <circle cx="74" cy="42" r="8" fill="#060E1C" />
        </g>

        {/* Scroll-Panned Campus Master Plan */}
        <g style={{ transform: `translateX(${-panX}px)` }}>
          {/* Sports Pitch */}
          <g transform="translate(1240, 465)">
            <rect x="0" y="0" width="210" height="120" rx="8" fill="#15803D" stroke="#060E1C" strokeWidth="4" />
            <rect x="14" y="12" width="182" height="96" fill="none" stroke="#FFFFFF" strokeWidth="3" />
            <line x1="105" y1="12" x2="105" y2="108" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="105" cy="60" r="18" fill="none" stroke="#FFFFFF" strokeWidth="3" />
          </g>

          {/* Main Entrance Gatehouse */}
          <g transform="translate(520, 445)">
            <rect x="0" y="26" width="24" height="155" fill="#CBD5E1" stroke="#060E1C" strokeWidth="4" />
            <rect x="148" y="26" width="24" height="155" fill="#CBD5E1" stroke="#060E1C" strokeWidth="4" />
            <rect x="-10" y="4" width="192" height="32" rx="6" fill="#F5C518" stroke="#060E1C" strokeWidth="4" />
            <text x="86" y="25" textAnchor="middle" fill="#060E1C" fontSize="13" fontWeight="900">
              EDVOURA SCHOOL
            </text>
          </g>

          {/* Multi-Part School Grade Buildings */}
          {SCHOOL_GRADES.slice(0, 8).map((grade, idx) => {
            const bx = 735 + idx * 118;
            const floors = idx < 3 ? 1 : idx < 6 ? 2 : 3;
            const h = 76 + floors * 22;
            const by = 520 - h;
            return (
              <g key={grade.id} transform={`translate(${bx}, ${by})`}>
                {/* Stone Plinth */}
                <rect x="-4" y={h} width="104" height="12" fill="#CBD5E1" stroke="#060E1C" strokeWidth="3" />
                {/* Cream Hall */}
                <rect x="0" y="24" width="96" height={h - 24} fill="#F7F8FC" stroke="#060E1C" strokeWidth="4" />
                {/* Pitched Gemstone Roof */}
                <polygon points="-8,24 48,0 104,24" fill={grade.accentColor} stroke="#060E1C" strokeWidth="4" />
                {/* Glazed Windows */}
                {Array.from({ length: floors }).map((_, r) =>
                  [0, 1, 2].map((c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={12 + c * 28}
                      y={36 + r * 24}
                      width="16"
                      height="14"
                      rx="2"
                      fill={winFill}
                      stroke="#060E1C"
                      strokeWidth="2"
                    />
                  )),
                )}
                {/* Portico Entrance */}
                <rect x="30" y={h - 26} width="36" height="26" fill={grade.accentColor} stroke="#060E1C" strokeWidth="3" />
                <text x="48" y="20" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">
                  G{grade.gradeNumber}
                </text>
              </g>
            );
          })}

          {/* Walking Student Sprites */}
          {[590, 640, 710, 835, 960, 1085, 1175].map((sx, idx) => (
            <g key={sx} transform={`translate(${sx}, ${575 + (idx % 2) * 16})`}>
              <circle cx="8" cy="6" r="5" fill="#F1C27D" stroke="#060E1C" strokeWidth="2" />
              <rect x="3" y="12" width="10" height="14" rx="3" fill={SCHOOL_GRADES[idx].accentColor} stroke="#060E1C" strokeWidth="2" />
              <line x1="6" y1="26" x2="4" y2="35" stroke="#060E1C" strokeWidth="2.5" />
              <line x1="10" y1="26" x2="12" y2="35" stroke="#060E1C" strokeWidth="2.5" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
