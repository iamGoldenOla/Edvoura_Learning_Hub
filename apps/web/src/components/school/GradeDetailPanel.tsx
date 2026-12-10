'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, Users, User, Clock, BookOpen, Calendar, ArrowRight } from 'lucide-react';
import { getGradeDestinationRoute, type GradeBuilding } from '@/lib/school/grades';

interface GradeDetailPanelProps {
  grade: GradeBuilding | null;
  onClose: () => void;
}

type ClassFormat = 'group' | 'oneOnOne';

function ClassroomIllustration({
  format,
  accentColor,
}: {
  format: ClassFormat;
  accentColor: string;
}) {
  if (format === 'group') {
    return (
      <svg
        viewBox="0 0 280 120"
        className="w-full h-28 rounded-xl border-2 border-[#060E1C] bg-white"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="280" height="120" fill="#FFFFFF" />
        {/* Chalkboard */}
        <rect x="65" y="10" width="150" height="42" rx="4" fill="#060E1C" />
        <rect x="71" y="16" width="138" height="30" rx="2" fill={accentColor} opacity="0.22" />
        <line x1="84" y1="26" x2="155" y2="26" stroke="#F7F8FC" strokeWidth="3" strokeLinecap="round" />
        <line x1="84" y1="36" x2="128" y2="36" stroke="#F5C518" strokeWidth="3" strokeLinecap="round" />
        {/* Tutor at board */}
        <circle cx="192" cy="30" r="8" fill="#F5C518" stroke="#060E1C" strokeWidth="2.5" />
        <rect x="182" y="40" width="20" height="16" rx="4" fill={accentColor} stroke="#060E1C" strokeWidth="2.5" />
        {/* Shared round table */}
        <ellipse cx="140" cy="86" rx="74" ry="18" fill="#F7F8FC" stroke="#060E1C" strokeWidth="3" />
        {/* 4 student avatars around table */}
        <circle cx="82" cy="74" r="9" fill={accentColor} stroke="#060E1C" strokeWidth="2.5" />
        <circle cx="118" cy="68" r="9" fill="#F5C518" stroke="#060E1C" strokeWidth="2.5" />
        <circle cx="162" cy="68" r="9" fill={accentColor} stroke="#060E1C" strokeWidth="2.5" />
        <circle cx="198" cy="74" r="9" fill="#060E1C" stroke="#060E1C" strokeWidth="2.5" />
        <circle cx="198" cy="74" r="4" fill="#F7F8FC" />
        {/* Table notebooks */}
        <rect x="108" y="81" width="18" height="10" rx="2" fill="#FFFFFF" stroke="#060E1C" strokeWidth="2" />
        <rect x="154" y="81" width="18" height="10" rx="2" fill="#FFFFFF" stroke="#060E1C" strokeWidth="2" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 280 120"
      className="w-full h-28 rounded-xl border-2 border-[#060E1C] bg-white"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="280" height="120" fill="#FFFFFF" />
      {/* Focused study desk */}
      <rect x="44" y="72" width="192" height="14" rx="4" fill="#F7F8FC" stroke="#060E1C" strokeWidth="3" />
      <rect x="58" y="86" width="10" height="22" fill="#060E1C" />
      <rect x="212" y="86" width="10" height="22" fill="#060E1C" />
      {/* Shared screen */}
      <rect x="108" y="22" width="64" height="44" rx="4" fill="#060E1C" />
      <rect x="114" y="28" width="52" height="32" rx="2" fill={accentColor} opacity="0.28" />
      <line x1="122" y1="38" x2="158" y2="38" stroke="#F7F8FC" strokeWidth="3" strokeLinecap="round" />
      <line x1="122" y1="48" x2="146" y2="48" stroke="#F5C518" strokeWidth="3" strokeLinecap="round" />
      {/* Tutor on left */}
      <circle cx="76" cy="42" r="11" fill={accentColor} stroke="#060E1C" strokeWidth="2.5" />
      <rect x="62" y="55" width="28" height="17" rx="6" fill={accentColor} stroke="#060E1C" strokeWidth="2.5" />
      {/* Student on right */}
      <circle cx="204" cy="44" r="10" fill="#F5C518" stroke="#060E1C" strokeWidth="2.5" />
      <rect x="191" y="56" width="26" height="16" rx="6" fill="#FFFFFF" stroke="#060E1C" strokeWidth="2.5" />
    </svg>
  );
}

export default function GradeDetailPanel({ grade, onClose }: GradeDetailPanelProps) {
  const [format, setFormat] = useState<ClassFormat>('group');

  useEffect(() => {
    if (!grade) return;
    setFormat('group');
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [grade, onClose]);

  if (!grade) return null;

  const activeFormat = format === 'group' ? grade.classTypes.group : grade.classTypes.oneOnOne;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none flex items-end md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="grade-panel-title"
    >
      <div
        className="pointer-events-auto w-full md:max-w-[430px] max-h-[82vh] md:max-h-none md:h-full overflow-y-auto bg-[#F8F6F1] border-t-2 md:border-t-0 md:border-l-2 border-[#0A1628] rounded-t-3xl md:rounded-none shadow-[-12px_0_40px_rgba(6,14,28,0.2)] flex flex-col"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Top Gemstone Header Strip */}
        <div className="sticky top-0 z-10 px-6 py-5 border-b border-[#0A1628]/12 flex items-start justify-between gap-4 bg-[#F8F6F1]">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white rounded-full"
                style={{ backgroundColor: grade.accentColor }}
              >
                Grade {grade.gradeNumber}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0A1628]/65">
                {grade.wing} Wing · {grade.ageRange}
              </span>
            </div>
            <h2
              id="grade-panel-title"
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628]"
            >
              {grade.gemstoneName} Building
            </h2>
            <p className="text-sm font-medium text-[#334155] mt-1">{grade.tagline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close grade details"
            className="shrink-0 w-9 h-9 rounded-full bg-white border border-[#0A1628]/15 flex items-center justify-center text-[#0A1628] hover:bg-[#F5C518] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Panel Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Group vs One-on-One Toggle */}
          <section className="bg-white border-2 border-[#060E1C] rounded-2xl p-4 shadow-[4px_4px_0_0_#060E1C]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-black uppercase tracking-wider text-[#060E1C]">
                Class Format
              </span>
              <div
                className="inline-flex rounded-xl border-2 border-[#060E1C] bg-[#F7F8FC] p-0.5"
                role="tablist"
                aria-label="Choose class format"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={format === 'group'}
                  onClick={() => setFormat('group')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                    format === 'group'
                      ? 'bg-[#060E1C] text-white'
                      : 'text-[#060E1C] hover:bg-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Group
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={format === 'oneOnOne'}
                  onClick={() => setFormat('oneOnOne')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                    format === 'oneOnOne'
                      ? 'bg-[#060E1C] text-white'
                      : 'text-[#060E1C] hover:bg-white'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  One-on-One
                </button>
              </div>
            </div>

            <ClassroomIllustration format={format} accentColor={grade.accentColor} />

            <div className="mt-3 space-y-2">
              <p className="text-sm font-semibold text-[#060E1C] leading-snug">
                {activeFormat.summary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-[#F7F8FC] border border-[#060E1C]/25 rounded-lg p-2.5">
                  <span className="block font-black uppercase tracking-wider text-[#060E1C]/60 mb-0.5">
                    Schedule
                  </span>
                  <span className="font-semibold text-[#060E1C]">{activeFormat.scheduleNote}</span>
                </div>
                <div className="bg-[#F7F8FC] border border-[#060E1C]/25 rounded-lg p-2.5">
                  <span className="block font-black uppercase tracking-wider text-[#060E1C]/60 mb-0.5">
                    Ideal For
                  </span>
                  <span className="font-semibold text-[#060E1C]">{activeFormat.idealFor}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Core Subjects */}
          <section>
            <div className="flex items-center gap-2 mb-2.5">
              <BookOpen className="w-4 h-4 text-[#060E1C]" />
              <h3 className="text-xs font-black uppercase tracking-wider text-[#060E1C]">
                Core Subjects
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {grade.subjects.map((subject) => (
                <span
                  key={subject}
                  className="px-3 py-1.5 text-xs font-bold bg-white text-[#060E1C] border-2 border-[#060E1C] rounded-lg shadow-[2px_2px_0_0_#060E1C]"
                >
                  {subject}
                </span>
              ))}
            </div>
          </section>

          {/* Sample Day */}
          <section>
            <div className="flex items-center gap-2 mb-2.5">
              <Clock className="w-4 h-4 text-[#060E1C]" />
              <h3 className="text-xs font-black uppercase tracking-wider text-[#060E1C]">
                Sample School Day
              </h3>
            </div>
            <div className="bg-white border-2 border-[#060E1C] rounded-2xl divide-y divide-[#060E1C]/15 overflow-hidden">
              {grade.sampleDay.map((slot) => (
                <div key={slot.time} className="px-4 py-2.5 flex items-baseline gap-3 text-sm">
                  <span
                    className="font-mono text-xs font-extrabold shrink-0 px-2 py-0.5 rounded border border-[#060E1C] text-white"
                    style={{ backgroundColor: grade.accentColor }}
                  >
                    {slot.time}
                  </span>
                  <span className="font-medium text-[#060E1C]">{slot.activity}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Next Intake */}
          <section className="bg-white border-2 border-[#060E1C] rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-[#060E1C] shrink-0" />
              <div>
                <span className="block text-[11px] font-black uppercase tracking-wider text-[#060E1C]/60">
                  Next Sample Intake
                </span>
                <span className="text-sm font-bold text-[#060E1C]">{grade.nextIntake}</span>
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Footer CTAs */}
        <div className="sticky bottom-0 z-10 p-5 bg-[#F8F6F1] border-t border-[#0A1628]/12 space-y-2.5">
          <p className="text-[11px] font-semibold text-[#475569]">
            Parents signing up automatically create their child&apos;s Grade {grade.gradeNumber} Student Dashboard.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href={`/campus/${grade.id}`}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F5C518] text-[#0A1628] font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] shadow-[3px_3px_0_0_#0A1628] hover:-translate-x-[1px] hover:-translate-y-[1px] transition-all text-center"
            >
              Open Grade {grade.gradeNumber} Building Page
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/signup?role=parent&grade=${grade.gradeNumber}`}
                className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#0A1628] text-white font-bold text-xs hover:bg-[#1B3461] transition-colors text-center"
              >
                Parent Sign Up
              </Link>
              <Link
                href={getGradeDestinationRoute(grade.gradeNumber)}
                className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-white text-[#0A1628] font-bold text-xs border border-[#0A1628]/25 hover:border-[#0A1628] transition-colors text-center"
              >
                Student Portal
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
