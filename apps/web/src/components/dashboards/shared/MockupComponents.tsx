'use client';

import React from 'react';

export const ActivityGraph = () => (
  <div className="brutalist-card p-6 bg-white">
    <h3 className="text-lg font-black uppercase tracking-tight">Activity Telemetry</h3>
    <p className="mt-2 text-xs font-bold text-dark/60">No activity recorded yet.</p>
  </div>
);

export const RadialRetention = ({ value = 0 }: { value?: number }) => (
  <div className="brutalist-card p-6 bg-white">
    <span className="text-3xl font-black">{value}%</span>
    <p className="mt-1 text-xs font-bold text-dark/60">Verified completion rate</p>
  </div>
);

export const LiveClassCard = () => (
  <div className="brutalist-card p-6 bg-white">
    <h3 className="text-lg font-black text-dark">Live Sessions</h3>
    <p className="mt-2 text-xs font-bold text-dark/60">No live session currently active.</p>
  </div>
);

export const ActionButton = ({ label, icon: Icon, primary }: { label: string; icon: React.ComponentType<{ className?: string }>; primary?: boolean }) => (
  <button className={`w-full brutalist-card h-16 flex items-center justify-between px-6 ${primary ? 'bg-yellow' : 'bg-white'}`}>
    <div className="flex items-center gap-4">
      <Icon className="w-5 h-5" />
      <span className="text-xs font-black uppercase tracking-wider">{label}</span>
    </div>
  </button>
);

export const ObsidianCard = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={`brutalist-card p-6 bg-white ${className ?? ''}`}>{children}</div>
);

export const RankingTable = () => (
  <div className="brutalist-card bg-white p-6">
    <h3 className="text-lg font-black uppercase tracking-tight">Standings</h3>
    <p className="mt-2 text-xs font-bold text-dark/60">Standings appear once graded scores are published.</p>
  </div>
);
