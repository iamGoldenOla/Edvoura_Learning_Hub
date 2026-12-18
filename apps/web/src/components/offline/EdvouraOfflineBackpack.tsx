'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  DownloadCloud,
  CheckCircle2,
  HardDrive,
  Compass,
  ArrowRight,
  Loader2,
  Wifi,
  WifiOff,
  Glasses,
  BookOpen,
} from 'lucide-react';
import {
  packOfflineBackpack,
  getBackpackSummary,
  getPendingSyncCount,
  flushOfflineSyncQueue,
  isBrowserOnline,
} from '@/lib/offline/offlineSyncEngine';

interface EdvouraOfflineBackpackProps {
  grade?: string;
  region?: string;
}

export function EdvouraOfflineBackpack({
  grade = 'grade-4',
  region = 'GLOBAL',
}: EdvouraOfflineBackpackProps) {
  const [summary, setSummary] = useState<{
    packedAt: number | null;
    questionsCount: number;
    subjects: string[];
  }>({ packedAt: null, questionsCount: 0, subjects: [] });

  const [isPacking, setIsPacking] = useState(false);
  const [packingProgress, setPackingProgress] = useState(0);
  const [justPacked, setJustPacked] = useState(false);
  const [pendingSyncs, setPendingSyncs] = useState(0);
  const [isOnline, setIsOnline] = useState(true);

  const loadStatus = useCallback(async () => {
    const s = await getBackpackSummary();
    setSummary(s);
    const count = await getPendingSyncCount();
    setPendingSyncs(count);
    setIsOnline(isBrowserOnline());
  }, []);

  useEffect(() => {
    loadStatus();

    const handleSyncStatus = () => loadStatus();
    const handleNetChange = () => setIsOnline(isBrowserOnline());

    window.addEventListener('edvoura:sync-status-changed', handleSyncStatus);
    window.addEventListener('online', handleNetChange);
    window.addEventListener('offline', handleNetChange);

    return () => {
      window.removeEventListener('edvoura:sync-status-changed', handleSyncStatus);
      window.removeEventListener('online', handleNetChange);
      window.removeEventListener('offline', handleNetChange);
    };
  }, [loadStatus]);

  const handlePackNow = async () => {
    setIsPacking(true);
    setPackingProgress(15);

    const stepInterval = setInterval(() => {
      setPackingProgress((prev) => (prev < 85 ? prev + 20 : prev));
    }, 250);

    try {
      await packOfflineBackpack({
        grade,
        region,
        subjects: ['Mathematics', 'English', 'Science'],
      });
      clearInterval(stepInterval);
      setPackingProgress(100);
      setJustPacked(true);
      await loadStatus();
      setTimeout(() => setJustPacked(false), 5000);
    } catch (err) {
      console.error('Failed to pack backpack:', err);
    } finally {
      clearInterval(stepInterval);
      setIsPacking(false);
      setPackingProgress(0);
    }
  };

  const handleManualSync = async () => {
    await flushOfflineSyncQueue();
    await loadStatus();
  };

  const formatPackedTime = (timestamp: number | null) => {
    if (!timestamp) return 'Not packed yet';
    const minsAgo = Math.floor((Date.now() - timestamp) / 60000);
    if (minsAgo < 1) return 'Just now';
    if (minsAgo < 60) return `${minsAgo}m ago`;
    const hoursAgo = Math.floor(minsAgo / 60);
    if (hoursAgo < 24) return `${hoursAgo}h ago`;
    return new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="bg-gradient-to-br from-[#0B192C] via-[#0E203B] to-[#081220] border-[3px] border-dark rounded-3xl p-5 sm:p-6 text-white shadow-[6px_6px_0px_#060E1C] relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-yellow/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full blur-2xl pointer-events-none -ml-16 -mb-16" />

      {/* Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-yellow text-dark border-2 border-dark flex items-center justify-center font-black text-xl shadow-[2px_2px_0px_#060E1C] shrink-0">
            🎒
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-black text-base sm:text-lg text-white uppercase tracking-tight">
                Edvoura Offline Backpack
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-yellow/20 border border-yellow/40 text-yellow text-[9px] font-black uppercase tracking-wider">
                Learn Anywhere
              </span>
            </div>
            <p className="text-xs text-white/70 font-semibold">
              Take your lessons, 3D labs, and practice quizzes on flights, road trips, or without internet.
            </p>
          </div>
        </div>

        {/* Network status chip */}
        <div className="flex items-center gap-2">
          {isOnline ? (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase">
              <Wifi className="w-3 h-3 text-emerald-400" /> Cloud Connected
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black uppercase animate-pulse">
              <WifiOff className="w-3 h-3 text-amber-400" /> Offline Mode Active
            </span>
          )}
        </div>
      </div>

      {/* Content Stats Grid */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-3">
          <div className="text-[10px] font-black uppercase tracking-wider text-white/60 mb-0.5 flex items-center gap-1">
            <Compass className="w-3 h-3 text-yellow" /> Status
          </div>
          <p className="text-sm font-black text-white">
            {summary.packedAt ? '🎒 Packed & Ready' : 'Empty'}
          </p>
          <span className="text-[10px] font-semibold text-white/60">
            {formatPackedTime(summary.packedAt)}
          </span>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-3">
          <div className="text-[10px] font-black uppercase tracking-wider text-white/60 mb-0.5 flex items-center gap-1">
            <BookOpen className="w-3 h-3 text-sky-400" /> Quiz Bank
          </div>
          <p className="text-sm font-black text-white">
            {summary.questionsCount > 0 ? `${summary.questionsCount} Questions` : '0 Questions'}
          </p>
          <span className="text-[10px] font-semibold text-white/60">
            {summary.subjects.length > 0 ? summary.subjects.join(', ') : 'All subjects'}
          </span>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-3">
          <div className="text-[10px] font-black uppercase tracking-wider text-white/60 mb-0.5 flex items-center gap-1">
            <Glasses className="w-3 h-3 text-purple-400" /> 3D VR Lab
          </div>
          <p className="text-sm font-black text-white">
            {summary.questionsCount > 0 ? 'Ready Offline' : 'Not Packed Yet'}
          </p>
          <span className="text-[10px] font-semibold text-white/60">Tap Pack Now to save</span>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-3">
          <div className="text-[10px] font-black uppercase tracking-wider text-white/60 mb-0.5 flex items-center gap-1">
            <HardDrive className="w-3 h-3 text-emerald-400" /> Device Queue
          </div>
          <p className="text-sm font-black text-white">
            {pendingSyncs > 0 ? `${pendingSyncs} to sync` : 'All Synced'}
          </p>
          <span className="text-[10px] font-semibold text-white/60">Auto-syncs on WiFi</span>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handlePackNow}
            disabled={isPacking}
            className="px-4 py-2.5 rounded-xl bg-yellow hover:bg-yellow/90 text-dark font-black text-xs uppercase tracking-wider border-2 border-dark shadow-[3px_3px_0px_#060E1C] active:scale-95 transition-all flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {isPacking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Packing Backpack... {packingProgress}%</span>
              </>
            ) : justPacked ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                <span>Backpack Packed!</span>
              </>
            ) : (
              <>
                <DownloadCloud className="w-4 h-4" />
                <span>Pack My Backpack Now</span>
              </>
            )}
          </button>

          <Link
            href="/offline"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-wider border border-white/20 active:scale-95 transition-all flex items-center gap-1.5"
          >
            <span>Launch Offline Learning Station</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {pendingSyncs > 0 && isOnline && (
          <button
            onClick={handleManualSync}
            className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sync {pendingSyncs} Pending Items</span>
          </button>
        )}
      </div>
    </div>
  );
}
