'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { usePWAInstallPrompt } from '@/hooks/usePWAInstallPrompt';
import {
  Download,
  Smartphone,
  Share,
  PlusSquare,
  CheckCircle2,
  X,
  Sparkles,
  Monitor,
} from 'lucide-react';

interface PWAInstallConnectorProps {
  variant?: 'button' | 'card' | 'banner';
  className?: string;
}

export function PWAInstallConnector({
  variant = 'button',
  className = '',
}: PWAInstallConnectorProps) {
  const pathname = usePathname();
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstallPrompt();
  const [showIosModal, setShowIosModal] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (variant !== 'banner' || typeof window === 'undefined') return;
    // Never cover public/campus/auth pages with a permanent install toast
    if (!pathname?.startsWith('/dash')) {
      setDismissed(true);
      return;
    }
    const lastDismissed = Number(localStorage.getItem('edvoura_pwa_dismissed_at') || '0');
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    setDismissed(Boolean(lastDismissed && Date.now() - lastDismissed < thirtyDaysMs));
  }, [variant, pathname]);

  const dismissBannerPermanently = () => {
    setDismissed(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('edvoura_pwa_dismissed_at', String(Date.now()));
    }
  };

  // If already running inside standalone installed PWA
  if (isInstalled) {
    if (variant === 'button') {
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase ${className}`}>
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          <span>App Installed</span>
        </span>
      );
    }
    return null;
  }

  // If not installable and not iOS, don't show
  if (!isInstallable && !isIOS) {
    return null;
  }

  if (dismissed && variant === 'banner') {
    return null;
  }

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIosModal(true);
      return;
    }
    await promptInstall();
  };

  // 1. Compact Button Variant (for Header / Navbar)
  if (variant === 'button') {
    return (
      <>
        <button
          onClick={handleInstallClick}
          className={`px-3 py-1.5 rounded-xl bg-yellow hover:bg-yellow/90 text-dark font-black text-xs uppercase tracking-wider border-[2px] border-dark shadow-[2px_2px_0px_#060E1C] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${className}`}
          title="Install Edvoura Learning Hub as a standalone desktop or mobile app"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>

        {/* iOS Instruction Modal */}
        {showIosModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-[#0B192C] border-[3px] border-dark rounded-3xl p-6 max-w-sm w-full text-white shadow-2xl relative">
              <button
                onClick={() => setShowIosModal(false)}
                className="absolute top-4 right-4 text-white/60 hover:text-white font-black"
              >
                ✕
              </button>
              <div className="w-12 h-12 rounded-2xl bg-yellow text-dark border-2 border-dark flex items-center justify-center font-black text-2xl mb-4 shadow-[2px_2px_0px_#060E1C]">
                📲
              </div>
              <h3 className="font-heading font-black text-lg text-white uppercase mb-2">
                Install on iPhone or iPad
              </h3>
              <p className="text-xs text-white/80 leading-relaxed mb-4">
                To install Edvoura on your iOS home screen with full offline access:
              </p>
              <ol className="space-y-3 text-xs text-white/90 font-medium mb-6">
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-black shrink-0">1</span>
                  <span>Tap the <strong>Share</strong> button <Share className="w-3.5 h-3.5 inline mx-1 text-sky-400" /> at bottom of Safari</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-black shrink-0">2</span>
                  <span>Scroll down and tap <strong>Add to Home Screen</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-emerald-400" /></span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-black shrink-0">3</span>
                  <span>Tap <strong>Add</strong> in the top-right corner</span>
                </li>
              </ol>
              <button
                onClick={() => setShowIosModal(false)}
                className="w-full py-2.5 rounded-xl bg-yellow text-dark font-black text-xs uppercase border-2 border-dark shadow-[2px_2px_0px_#060E1C] active:scale-95"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // 2. Rich Dashboard Card Variant
  if (variant === 'card') {
    return (
      <div className={`bg-gradient-to-br from-[#0F233D] to-[#0A1627] border-[2.5px] border-dark rounded-3xl p-5 text-white shadow-[4px_4px_0px_#060E1C] flex flex-col sm:flex-row items-center justify-between gap-4 ${className}`}>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-yellow text-dark border-2 border-dark flex items-center justify-center text-2xl shadow-[2px_2px_0px_#060E1C] shrink-0">
            📲
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-heading font-black text-sm uppercase text-white">
                Install Edvoura App
              </h4>
              <span className="px-2 py-0.5 rounded-full bg-yellow/20 text-yellow text-[9px] font-black uppercase">
                PWA Ready
              </span>
            </div>
            <p className="text-xs text-white/70 font-medium">
              Launch directly from your home screen or desktop with offline mode and zero browser clutter.
            </p>
          </div>
        </div>
        <button
          onClick={handleInstallClick}
          className="px-4 py-2 rounded-xl bg-yellow hover:bg-yellow/90 text-dark font-black text-xs uppercase tracking-wider border-2 border-dark shadow-[2px_2px_0px_#060E1C] active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          {isIOS ? 'Show iOS Steps' : 'Install App Now'}
        </button>
      </div>
    );
  }

  // 3. Floating Bottom Banner Variant
  return (
    <div className={`fixed bottom-4 left-4 z-40 max-w-sm bg-[#060E1C]/95 backdrop-blur-md border-[2.5px] border-yellow rounded-2xl p-3 shadow-2xl text-white animate-in slide-in-from-bottom-2 ${className}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">📲</span>
          <span className="text-xs font-black uppercase text-yellow">
            Install Edvoura App
          </span>
        </div>
        <button
          onClick={dismissBannerPermanently}
          className="text-white/60 hover:text-white text-xs font-black p-0.5"
          title="Dismiss"
        >
          ✕
        </button>
      </div>
      <p className="text-[11px] text-white/80 leading-snug mb-3">
        Install the official Edvoura app for one-click access and offline learning.
      </p>
      <div className="flex items-center gap-2">
        <button
          onClick={handleInstallClick}
          className="px-3 py-1.5 rounded-xl bg-yellow text-dark font-black text-[11px] uppercase shadow-[2px_2px_0px_#060E1C] active:scale-95 transition-all flex-1"
        >
          {isIOS ? 'Instructions' : 'Install App'}
        </button>
        <button
          onClick={dismissBannerPermanently}
          className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 text-[11px] font-bold"
        >
          Later
        </button>
      </div>
    </div>
  );
}
