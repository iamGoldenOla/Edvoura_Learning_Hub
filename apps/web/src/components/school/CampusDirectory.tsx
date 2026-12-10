'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, MapPin, Search } from 'lucide-react';
import {
  CAMPUS_FACILITIES,
  SCHOOL_GRADES,
  getGradeDestinationRoute,
  type CampusFacility,
  type GradeBuilding,
} from '@/lib/school/grades';

interface CampusDirectoryProps {
  selectedGradeId: string | null;
  onSelectGrade: (grade: GradeBuilding) => void;
}

type FilterTab = 'all' | 'grades' | 'Academic' | 'Innovation' | 'Administration' | 'Sports & Life';

export default function CampusDirectory({
  selectedGradeId,
  onSelectGrade,
}: CampusDirectoryProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');

  const normalizedQuery = query.trim().toLowerCase();

  const matchingGrades = useMemo(() => {
    if (filter !== 'all' && filter !== 'grades') return [];
    return SCHOOL_GRADES.filter((g) => {
      if (!normalizedQuery) return true;
      return (
        `grade ${g.gradeNumber}`.includes(normalizedQuery) ||
        g.gemstoneName.toLowerCase().includes(normalizedQuery) ||
        g.wing.toLowerCase().includes(normalizedQuery) ||
        g.subjects.some((s) => s.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [filter, normalizedQuery]);

  const matchingFacilities = useMemo(() => {
    if (filter === 'grades') return [];
    return CAMPUS_FACILITIES.filter((f: CampusFacility) => {
      if (filter !== 'all' && f.category !== filter) return false;
      if (!normalizedQuery) return true;
      return (
        f.name.toLowerCase().includes(normalizedQuery) ||
        f.shortLabel.toLowerCase().includes(normalizedQuery) ||
        f.description.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [filter, normalizedQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#060E1C]/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search grade buildings and school facilities"
            placeholder="Search Grade 1–12, Library, Science Lab, Sports..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border-2 border-[#060E1C] text-xs font-bold text-[#060E1C] placeholder:text-[#060E1C]/45 focus:outline-none focus:ring-2 focus:ring-[#F5C518]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter campus directory">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'grades', label: 'Grades 1–12' },
              { id: 'Academic', label: 'Academic Labs' },
              { id: 'Innovation', label: 'Innovation & Plots' },
              { id: 'Administration', label: 'Admin' },
              { id: 'Sports & Life', label: 'Sports & Life' },
            ] as Array<{ id: FilterTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border-2 border-[#060E1C] transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#060E1C] text-[#F5C518]'
                  : 'bg-white text-[#060E1C] hover:bg-[#F5C518]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conventional Accessible Grade & Facility Directory */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {matchingGrades.map((grade) => {
          const isSelected = selectedGradeId === grade.id;
          return (
            <div
              key={grade.id}
              className={`rounded-2xl border-2 border-[#060E1C] p-3.5 transition-all ${
                isSelected
                  ? 'bg-[#FFFBEB] shadow-[4px_4px_0_0_#060E1C]'
                  : 'bg-white shadow-[3px_3px_0_0_#060E1C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-black uppercase text-white border border-[#060E1C]"
                  style={{ backgroundColor: grade.accentColor }}
                >
                  Grade {grade.gradeNumber}
                </span>
                <span className="text-[10px] font-extrabold uppercase text-[#060E1C]/60">
                  {grade.ageRange}
                </span>
              </div>
              <h3 className="text-sm font-black text-[#060E1C]">
                Grade {grade.gradeNumber} Building · {grade.gemstoneName}
              </h3>
              <p className="text-[11px] font-medium text-[#060E1C]/75 mt-1 line-clamp-2">
                {grade.tagline}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectGrade(grade)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F7F8FC] border border-[#060E1C] text-[11px] font-black text-[#060E1C] hover:bg-[#F5C518] cursor-pointer"
                >
                  Inspect Building
                </button>
                <Link
                  href={getGradeDestinationRoute(grade.gradeNumber)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5C518] border border-[#060E1C] text-[11px] font-black text-[#060E1C] hover:bg-white"
                >
                  Enter Classroom
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}

        {matchingFacilities.map((fac) => (
          <div
            key={fac.id}
            className="rounded-2xl border-2 border-[#060E1C] bg-white p-3.5 shadow-[3px_3px_0_0_#060E1C] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase text-white border border-[#060E1C]"
                  style={{ backgroundColor: fac.accentColor }}
                >
                  <Building2 className="w-3 h-3" />
                  {fac.category}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-black uppercase border border-[#060E1C] ${
                    fac.status === 'operational'
                      ? 'bg-[#DCFCE7] text-[#14532D]'
                      : 'bg-[#FEF3C7] text-[#78350F]'
                  }`}
                >
                  {fac.status === 'operational' ? 'Open' : 'Planned'}
                </span>
              </div>
              <h3 className="text-sm font-black text-[#060E1C]">{fac.name}</h3>
              <p className="text-[11px] font-medium text-[#060E1C]/75 mt-1">{fac.description}</p>
            </div>

            <div className="mt-3">
              {fac.route ? (
                <Link
                  href={fac.route}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5C518] border border-[#060E1C] text-[11px] font-black text-[#060E1C] hover:bg-white"
                >
                  <MapPin className="w-3 h-3" />
                  Visit Destination
                  <ArrowRight className="w-3 h-3" />
                </Link>
              ) : (
                <span className="inline-block text-[11px] font-bold text-[#060E1C]/55">
                  Opening in a future term
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {matchingGrades.length === 0 && matchingFacilities.length === 0 && (
        <p className="text-xs font-bold text-[#060E1C]/70 py-4 text-center">
          No matching grade building or campus facility found for &ldquo;{query}&rdquo;.
        </p>
      )}
    </div>
  );
}
