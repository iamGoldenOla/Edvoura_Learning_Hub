'use client';

import React, { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  SCHOOL_GRADES,
  type BuildingCrest,
  type GradeBuilding,
  type SchoolWing,
} from '@/lib/school/grades';

interface GradeBuildingsRowProps {
  selectedGradeId: string | null;
  onSelectGrade: (grade: GradeBuilding) => void;
}

function CrestIcon({ crest }: { crest: BuildingCrest }) {
  switch (crest) {
    case 'leaf':
      return <path d="M12 4 C17 6 19 12 12 19 C5 12 7 6 12 4 Z" />;
    case 'sun':
      return <circle cx="12" cy="12" r="5" />;
    case 'star':
      return <polygon points="12,3 14.8,9 21,9.5 16.2,13.8 17.6,20 12,16.6 6.4,20 7.8,13.8 3,9.5 9.2,9" />;
    case 'shield':
      return <path d="M6 5 H18 V12 C18 16 12 20 12 20 C12 20 6 16 6 12 Z" />;
    case 'hex':
      return <polygon points="12,3 19,7.5 19,16.5 12,21 5,16.5 5,7.5" />;
    case 'amber':
      return <polygon points="12,3 20,12 12,21 4,12" />;
    case 'prism':
      return <polygon points="12,4 20,19 4,19" />;
    case 'wave':
      return <path d="M4 13 Q8 7 12 13 T20 13" fill="none" strokeWidth="3" />;
    case 'pillar':
      return <rect x="7" y="4" width="10" height="16" rx="1" />;
    case 'crown':
      return <polygon points="4,18 4,8 9,12 12,5 15,12 20,8 20,18" />;
    case 'compass':
      return <polygon points="12,3 15,12 12,21 9,12" />;
    case 'spire':
      return <polygon points="12,2 17,11 15,20 9,20 7,11" />;
  }
}

function BuildingIllustration({ grade }: { grade: GradeBuilding }) {
  const isExplorer = grade.wing === 'Explorer';
  const isBuilder = grade.wing === 'Builder';

  return (
    <svg
      viewBox="0 0 120 104"
      aria-hidden="true"
      className="h-24 w-full"
    >
      {/* Roof & Wing Silhouette (accent colour ONLY on roof/tower/flag/door) */}
      {isExplorer ? (
        <>
          {/* Low, wide rounded roof + banner flag */}
          <path
            d="M12 42 L60 18 L108 42 Z"
            fill={grade.accentColor}
            stroke="#060E1C"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <line x1="60" y1="6" x2="60" y2="18" stroke="#060E1C" strokeWidth="3" />
          <rect
            x="60"
            y="6"
            width="16"
            height="9"
            fill={grade.accentColor}
            stroke="#060E1C"
            strokeWidth="2.5"
          />
          {/* Shared Cream Wall */}
          <rect
            x="18"
            y="42"
            width="84"
            height="54"
            fill="#F7F8FC"
            stroke="#060E1C"
            strokeWidth="3.5"
          />
          {/* Rounded Arch Door */}
          <path
            d="M48 96 V70 A12 12 0 0 1 72 70 V96 Z"
            fill={grade.accentColor}
            stroke="#060E1C"
            strokeWidth="3"
          />
          {/* Windows */}
          <rect x="26" y="54" width="14" height="14" rx="3" fill="#E8ECF2" stroke="#060E1C" strokeWidth="2.5" />
          <rect x="80" y="54" width="14" height="14" rx="3" fill="#E8ECF2" stroke="#060E1C" strokeWidth="2.5" />
        </>
      ) : isBuilder ? (
        <>
          {/* Medium building with central clock tower */}
          <rect
            x="44"
            y="10"
            width="32"
            height="26"
            fill={grade.accentColor}
            stroke="#060E1C"
            strokeWidth="3.5"
          />
          <circle cx="60" cy="23" r="6" fill="#F7F8FC" stroke="#060E1C" strokeWidth="2.5" />
          <polygon
            points="16,38 60,26 104,38"
            fill={grade.accentColor}
            stroke="#060E1C"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Shared Cream Wall */}
          <rect
            x="22"
            y="38"
            width="76"
            height="58"
            fill="#F7F8FC"
            stroke="#060E1C"
            strokeWidth="3.5"
          />
          {/* Chunky Rectangular Door */}
          <rect
            x="49"
            y="64"
            width="22"
            height="32"
            fill={grade.accentColor}
            stroke="#060E1C"
            strokeWidth="3"
          />
          <rect x="29" y="48" width="13" height="15" fill="#E8ECF2" stroke="#060E1C" strokeWidth="2.5" />
          <rect x="78" y="48" width="13" height="15" fill="#E8ECF2" stroke="#060E1C" strokeWidth="2.5" />
        </>
      ) : (
        <>
          {/* Achiever: taller formal hall with stepped pediment & banner */}
          <polygon
            points="20,26 60,10 100,26"
            fill={grade.accentColor}
            stroke="#060E1C"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <rect
            x="24"
            y="26"
            width="72"
            height="70"
            fill="#F7F8FC"
            stroke="#060E1C"
            strokeWidth="3.5"
          />
          {/* Formal double-column door */}
          <rect
            x="47"
            y="62"
            width="26"
            height="34"
            fill={grade.accentColor}
            stroke="#060E1C"
            strokeWidth="3"
          />
          <line x1="60" y1="62" x2="60" y2="96" stroke="#060E1C" strokeWidth="2.5" />
          {/* Tall upper windows */}
          <rect x="32" y="36" width="11" height="16" fill="#E8ECF2" stroke="#060E1C" strokeWidth="2.5" />
          <rect x="54.5" y="36" width="11" height="16" fill="#E8ECF2" stroke="#060E1C" strokeWidth="2.5" />
          <rect x="77" y="36" width="11" height="16" fill="#E8ECF2" stroke="#060E1C" strokeWidth="2.5" />
        </>
      )}

      {/* Distinct Geometric Crest Badge on Roof/Wall */}
      <g transform="translate(88, 8)">
        <circle cx="12" cy="12" r="11" fill={grade.accentColor} stroke="#060E1C" strokeWidth="2.5" />
        <g fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="1.5" transform="scale(0.65) translate(6.5, 6.5)">
          <CrestIcon crest={grade.crest} />
        </g>
      </g>
    </svg>
  );
}

export default function GradeBuildingsRow({
  selectedGradeId,
  onSelectGrade,
}: GradeBuildingsRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeWingLabel, setActiveWingLabel] = useState<SchoolWing>('Explorer');

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const ratio = el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth);
    if (ratio < 0.25) setActiveWingLabel('Explorer');
    else if (ratio < 0.55) setActiveWingLabel('Builder');
    else setActiveWingLabel('Achiever');
  };

  return (
    <div className="mt-8">
      {/* Mobile sticky wing indicator + swipe cue */}
      <div className="mb-3 flex items-center justify-between gap-2 md:hidden">
        <span className="inline-flex items-center gap-2 rounded-xl border-[3px] border-[#060E1C] bg-white px-3 py-1.5 font-heading text-xs font-extrabold uppercase tracking-wider text-[#0A1628] shadow-[3px_3px_0px_#060E1C]">
          {activeWingLabel} Wing
        </span>
        <span className="inline-flex items-center gap-1 font-heading text-xs font-bold uppercase tracking-wider text-[#0A1628]">
          Swipe buildings <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>

      {/* Desktop wing legend */}
      <div className="mb-4 hidden flex-wrap items-center gap-3 md:flex">
        {(['Explorer', 'Builder', 'Achiever'] as SchoolWing[]).map((wing) => (
          <span
            key={wing}
            className="rounded-xl border-[3px] border-[#060E1C] bg-white px-3 py-1 font-heading text-xs font-extrabold uppercase tracking-wider text-[#0A1628] shadow-[3px_3px_0px_#060E1C]"
          >
            {wing} Wing (
            {wing === 'Explorer'
              ? 'Grades 1–3'
              : wing === 'Builder'
                ? 'Grades 4–6'
                : 'Grades 7–12'}
            )
          </span>
        ))}
      </div>

      {/* 12 Grade Buildings — real <button> elements in DOM order */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 pt-2 md:grid md:grid-cols-4 md:overflow-visible lg:grid-cols-6"
      >
        {SCHOOL_GRADES.map((grade) => {
          const isSelected = selectedGradeId === grade.id;
          return (
            <button
              key={grade.id}
              type="button"
              onClick={() => onSelectGrade(grade)}
              aria-label={`Grade ${grade.gradeNumber}, ${grade.gemstoneName} building, ${grade.wing} wing`}
              aria-pressed={isSelected}
              className={`group relative flex min-h-[156px] min-w-[144px] shrink-0 snap-start flex-col justify-between rounded-2xl border-[3px] border-[#060E1C] bg-[#F7F8FC] p-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C518] md:min-w-0 ${
                isSelected
                  ? '-translate-x-1 -translate-y-1 shadow-[8px_8px_0px_#060E1C] ring-4 ring-[#F5C518]'
                  : 'shadow-[5px_5px_0px_#060E1C] hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[9px_9px_0px_#060E1C] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0px_#060E1C]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="rounded-lg border-2 border-[#060E1C] bg-white px-2 py-0.5 font-heading text-[11px] font-extrabold uppercase tracking-tight text-[#060E1C]">
                  G{grade.gradeNumber}
                </span>
                <span className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#0A1628]/75">
                  {grade.wing}
                </span>
              </div>

              <div className="my-1">
                <BuildingIllustration grade={grade} />
              </div>

              {/* High-contrast sign plate */}
              <div
                className="w-full rounded-xl border-2 border-[#060E1C] px-2.5 py-1.5 text-center transition-transform group-hover:scale-[1.03]"
                style={{ backgroundColor: grade.accentColor }}
              >
                <span className="block font-heading text-xs font-extrabold uppercase tracking-[-0.02em] text-white">
                  {grade.gemstoneName}
                </span>
                <span className="block text-[10px] font-semibold text-white/95">
                  Grade {grade.gradeNumber}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
