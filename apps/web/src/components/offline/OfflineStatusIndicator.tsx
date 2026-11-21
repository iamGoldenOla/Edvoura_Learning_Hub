'use client';

import React, { useState, useEffect } from 'react';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { Wifi, WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export function OfflineStatusIndicator() {
  const { isOnline, pendingCount, isSyncing, syncNow } = useNetworkStatus();
  const [showRestored, setShowRestored] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setShowRestored(false);
    } else if (wasOffline) {
      setShowRestored(true);
      const timer = setTimeout(() => {
        setShowRestored(false);
        setWasOffline(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  // If online, no pending items, and not recovering from offline, render nothing
  if (isOnline && pendingCount === 0 && !isSyncing && !showRestored) {
    return null;
  }

  return (
    <aside
      aria-label="Network Connection Status"
      className="fixed bottom-4 right-4 z-50 pointer-events-auto animate-in slide-in-from-bottom-2 duration-300"
    >
      {!isOnline ? (
        <div className="bg-[#060E1C]/95 backdrop-blur-md border-[2.5px] border-amber-400 rounded-2xl p-2.5 px-3.5 shadow-[4px_4px_0px_#060E1C] flex items-center gap-3 text-white max-w-sm">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-400 border border-amber-400/40 flex items-center justify-center shrink-0">
            <WifiOff className="w-4 h-4 animate-pulse" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-black uppercase text-amber-400 tracking-wide">
                Offline Mode Active
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
            </div>
            <p className="text-[10px] text-white/80 font-bold truncate">
              Backpack active • All work saved on device
            </p>
          </div>
          <Link
            href="/offline"
            className="px-2.5 py-1 rounded-lg bg-yellow text-dark font-black text-[10px] uppercase shadow-[1.5px_1.5px_0px_#060E1C] hover:bg-yellow/90 shrink-0"
          >
            Open Station
          </Link>
        </div>
      ) : isSyncing ? (
        <div className="bg-[#060E1C]/95 backdrop-blur-md border-[2.5px] border-sky-400 rounded-2xl p-2.5 px-3.5 shadow-[4px_4px_0px_#060E1C] flex items-center gap-2.5 text-white">
          <RefreshCw className="w-4 h-4 text-sky-400 animate-spin" />
          <span className="text-[11px] font-black uppercase text-sky-400 tracking-wide">
            Syncing {pendingCount} offline items to Cloud...
          </span>
        </div>
      ) : showRestored ? (
        <div className="bg-[#060E1C]/95 backdrop-blur-md border-[2.5px] border-emerald-400 rounded-2xl p-2.5 px-3.5 shadow-[4px_4px_0px_#060E1C] flex items-center gap-2.5 text-white">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-black uppercase text-emerald-400 tracking-wide">
            Back Online • Backpack Synchronized
          </span>
        </div>
      ) : pendingCount > 0 ? (
        <button
          onClick={syncNow}
          className="bg-[#060E1C]/95 backdrop-blur-md border-[2.5px] border-yellow rounded-2xl p-2 px-3 shadow-[4px_4px_0px_#060E1C] flex items-center gap-2 text-white hover:scale-105 transition-all cursor-pointer"
        >
          <Wifi className="w-4 h-4 text-yellow" />
          <span className="text-[11px] font-black uppercase text-yellow tracking-wide">
            Sync {pendingCount} offline items
          </span>
        </button>
      ) : null}
    </aside>
  );
}
