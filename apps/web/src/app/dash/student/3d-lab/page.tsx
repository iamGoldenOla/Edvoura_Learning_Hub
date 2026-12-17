'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Glasses, Trophy, Video } from 'lucide-react';
import { VRLabExplorer, VRModuleId } from '@/components/classroom/VRLabExplorer';

const LAB_MODULES: { id: VRModuleId; label: string; badge: string }[] = [
  { id: 'solar-system', label: '🪐 Solar System', badge: 'Space' },
  { id: 'human-heart', label: '🫀 Human Heart', badge: 'Biology' },
  { id: 'geometry-volume', label: '📐 3D Geometry', badge: 'Math' },
  { id: 'earth-volcano', label: '🌋 Earth Core', badge: 'Geography' },
  { id: 'dna-helix', label: '🧬 DNA Helix', badge: 'Genetics' },
  { id: 'plant-cell', label: '🌿 Plant Cell', badge: 'Botany' },
  { id: 'bohr-atom', label: '⚛️ Bohr Atom', badge: 'Chemistry' },
  { id: 'ancient-pyramid', label: '🏛️ Pyramid', badge: 'History' },
];

export default function StudentVRLabPage() {
  const [activeModule, setActiveModule] = useState<VRModuleId>('solar-system');
  const [explored, setExplored] = useState<Set<VRModuleId>>(() => new Set(['solar-system']));

  const handlePickModule = (id: VRModuleId) => {
    setActiveModule(id);
    setExplored((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  return (
    <div className="w-full flex flex-col rounded-[24px] border-[3px] border-dark overflow-hidden bg-[#060E1C] text-white shadow-[8px_8px_0px_#060E1C] select-none font-sans">
      {/* Unified Sleek Observatory Header */}
      <header className="border-b-[2px] border-white/10 bg-[#081022] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <Link
            href="/dash/student"
            className="flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-[11px] font-black text-white transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-purple-600 rounded-lg border border-white/20">
              <Glasses className="w-3.5 h-3.5 text-white" />
            </span>
            <h1 className="text-xs sm:text-sm font-black uppercase tracking-tight text-white">
              Edvoura 3D &amp; VR Lab
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2.5 py-1 bg-yellow/15 border border-yellow/40 rounded-full text-[11px] font-black text-yellow">
            <Trophy className="w-3 h-3 text-yellow" />
            <span>{explored.size} / {LAB_MODULES.length} Worlds</span>
          </div>
          <Link
            href="/dash/student/live"
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-black transition-all"
          >
            <Video className="w-3 h-3" />
            <span className="hidden sm:inline">Live Class</span>
          </Link>
        </div>
      </header>

      {/* Single Clean World Selector Strip (no ugly scrollbar or duplicate inner tabs) */}
      <div className="bg-[#0C1730] border-b border-white/10 px-3 py-2 flex flex-wrap items-center gap-1.5">
        {LAB_MODULES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => handlePickModule(m.id)}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-black border transition-all flex items-center gap-1.5 cursor-pointer ${
              activeModule === m.id
                ? 'bg-yellow text-dark border-dark shadow-[2px_2px_0px_#000]'
                : 'bg-white/5 hover:bg-white/15 text-white/80 border-white/10'
            }`}
          >
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      {/* Expanded 3D Viewport */}
      <div className="w-full h-[calc(100vh-11rem)] min-h-[600px] relative">
        <VRLabExplorer initialModule={activeModule} role="student" hideModuleBar />
      </div>
    </div>
  );
}
