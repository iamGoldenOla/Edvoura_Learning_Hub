'use client';

import React, { useCallback, useEffect, useState } from 'react';

interface SchoolGatesIntroProps {
  isLite: boolean;
  reducedMotion: boolean;
}

const SESSION_KEY = 'edvoura_gates_seen';

export default function SchoolGatesIntro({ isLite, reducedMotion }: SchoolGatesIntroProps) {
  const [visible, setVisible] = useState(false);
  const [opening, setOpening] = useState(false);

  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setVisible(false);
  }, []);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        return;
      }
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Proceed once if sessionStorage is unavailable
    }

    setVisible(true);
    const startTimer = window.setTimeout(() => setOpening(true), 120);
    const endTimer = window.setTimeout(() => setVisible(false), 1450);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(endTimer);
    };
  }, []);

  if (!visible) return null;

  const fadeOnly = reducedMotion || isLite;

  return (
    <div
      role="region"
      aria-label="Edvoura School Gates Introduction"
      data-intro-mode={fadeOnly ? 'fade' : 'gates'}
      className={`fixed inset-0 z-[150] flex items-center justify-center transition-opacity duration-500 ${
        opening && fadeOnly ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {fadeOnly ? (
        <div className="absolute inset-0 bg-[#060E1C]/90 flex flex-col items-center justify-center px-6 text-center">
          <div className="px-4 py-2 rounded-xl bg-[#F5C518] text-[#060E1C] font-black text-sm uppercase tracking-wider border-2 border-[#060E1C]">
            Edvoura Online School
          </div>
          <p className="mt-3 text-white font-black text-2xl sm:text-3xl tracking-tight">
            Walk Through the Gates.
          </p>
        </div>
      ) : (
        <>
          {/* Left Gate */}
          <div
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 w-1/2 bg-[#060E1C] border-r-4 border-[#F5C518] transition-transform duration-[1100ms] ease-out flex items-center justify-end pr-6 ${
              opening ? '-translate-x-full' : 'translate-x-0'
            }`}
          >
            <div className="w-16 h-32 rounded-l-2xl border-4 border-[#F5C518] bg-[#0B162C]" />
          </div>
          {/* Right Gate */}
          <div
            aria-hidden="true"
            className={`absolute inset-y-0 right-0 w-1/2 bg-[#060E1C] border-l-4 border-[#F5C518] transition-transform duration-[1100ms] ease-out flex items-center justify-start pl-6 ${
              opening ? 'translate-x-full' : 'translate-x-0'
            }`}
          >
            <div className="w-16 h-32 rounded-r-2xl border-4 border-[#F5C518] bg-[#0B162C]" />
          </div>
        </>
      )}

      <button
        type="button"
        onClick={dismiss}
        aria-label="Skip opening gates"
        className="relative z-10 px-4 py-2 rounded-xl bg-[#F5C518] text-[#060E1C] font-black text-xs uppercase tracking-wider border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] hover:bg-white transition-colors cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}
