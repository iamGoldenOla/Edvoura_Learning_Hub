'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ClassroomDoorReveal } from '@/components/dashboards/student/ClassroomDoorReveal';
import Classroom360Tour from '@/components/school/Classroom360Tour';
import type { CampusComplex, GradeBuilding } from '@/lib/school/grades';

interface GradeClassroomExperienceProps {
  grade: GradeBuilding;
  complex: CampusComplex;
}

export default function GradeClassroomExperience({
  grade,
  complex,
}: GradeClassroomExperienceProps) {
  const router = useRouter();

  return (
    <>
      <ClassroomDoorReveal
        key={grade.id}
        alwaysPlay
        campusLabel="EDVOURA VIRTUAL SCHOOL"
        gradeLabel={`GRADE ${grade.gradeNumber} · ${grade.gemstoneName.toUpperCase()}`}
      />

      <Classroom360Tour
        complex={complex}
        initialGradeNumber={grade.gradeNumber}
        backLabel="Back to Grades 1–12"
        onClose={() => router.push('/#community')}
      />
    </>
  );
}
