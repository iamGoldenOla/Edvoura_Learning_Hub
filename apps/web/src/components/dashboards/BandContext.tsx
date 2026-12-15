'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

const BAND_STORAGE_KEY = 'edvoura_learner_band';
export type LearnerBand = '1-3' | '4-6' | '7-12';

interface BandContextValue {
  band: LearnerBand;
  setBand: (newBand: LearnerBand) => void;
}

const BandContext = createContext<BandContextValue>({
  band: '7-12',
  setBand: () => {},
});

export function BandProvider({
  initialBand,
  canSwitchBand = false,
  children,
}: {
  initialBand: LearnerBand;
  canSwitchBand?: boolean;
  children: React.ReactNode;
}) {
  // Use server-provided band for first render to keep SSR/CSR output consistent.
  const [band, setBandState] = useState<LearnerBand>(initialBand);

  // Only non-student preview roles may switch band views; students stay locked to their enrolled grade band.
  const setBand = useCallback(
    (newBand: '1-3' | '4-6' | '7-12') => {
      if (!canSwitchBand) return;
      setBandState(newBand);
      if (typeof window !== 'undefined') {
        localStorage.setItem(BAND_STORAGE_KEY, newBand);
      }
    },
    [canSwitchBand],
  );

  const activeBand = canSwitchBand ? band : initialBand;

  return (
    <BandContext.Provider value={{ band: activeBand, setBand }}>
      {children}
    </BandContext.Provider>
  );
}

export function useBand() {
  return useContext(BandContext);
}
