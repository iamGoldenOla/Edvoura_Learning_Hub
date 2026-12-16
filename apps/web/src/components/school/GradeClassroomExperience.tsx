'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DoorOpen, FileText } from 'lucide-react';
import { ClassroomDoorReveal } from '@/components/dashboards/student/ClassroomDoorReveal';
import Classroom360Tour from '@/components/school/Classroom360Tour';
import type { CampusComplex, GradeBuilding } from '@/lib/school/grades';

interface GradeClassroomExperienceProps {
  grade: GradeBuilding;
  complex: CampusComplex;
  overviewContent: React.ReactNode;
}

export default function GradeClassroomExperience({
  grade,
  complex,
  overviewContent,
}: GradeClassroomExperienceProps) {
  const [viewMode, setViewMode] = useState<'classroom' | 'overview'>('classroom');
  const [doorCycle, setDoorCycle] = useState(0);

  return (
    <>
      {viewMode === 'classroom' ? (
        <>
          <ClassroomDoorReveal
            key={`${grade.id}-${doorCycle}`}
            alwaysPlay
            campusLabel="EDVOURA VIRTUAL SCHOOL"
            gradeLabel={`GRADE ${grade.gradeNumber} · ${grade.gemstoneName.toUpperCase()}`}
          />

          <Classroom360Tour
            complex={complex}
            initialGradeNumber={grade.gradeNumber}
            backLabel="Grade Syllabus & Admissions"
            onClose={() => setViewMode('overview')}
          />
        </>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#0A1628] bg-[#F5C518] px-5 py-3.5 shadow-[4px_4px_0_0_#0A1628]">
            <div>
              <span className="text-[10px] font-heading font-black uppercase tracking-[0.14em] text-[#0A1628]">
                Interactive Classroom View
              </span>
              <p className="text-sm font-heading font-extrabold text-[#0A1628]">
                Step inside Grade {grade.gradeNumber} ({grade.gemstoneName}) with students &amp; library books
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setDoorCycle((c) => c + 1);
                  setViewMode('classroom');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A1628] text-[#F5C518] font-heading font-black text-xs uppercase tracking-wider cursor-pointer hover:bg-[#162C52] transition-colors"
              >
                <DoorOpen className="w-4 h-4" />
                Enter Grade {grade.gradeNumber} Classroom
              </button>
              <Link
                href="/#community"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border-2 border-[#0A1628] text-[#0A1628] font-heading font-extrabold text-xs hover:bg-[#FAF7F0] transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                All Grades
              </Link>
            </div>
          </div>

          {overviewContent}
        </div>
      )}
    </>
  );
}
