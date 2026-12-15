'use client';

import React from 'react';

interface StudentProps {
  enrollments: any[];
  assignments: any[];
  upcomingLessons: any[];
}

export default function StudentHome7to12({ enrollments, assignments, upcomingLessons }: StudentProps) {
  return (
    <div className="space-y-6 max-w-[1400px] mx-auto p-6">
      <h1 className="text-3xl font-black text-dark">Student Home</h1>
      <p className="text-sm font-bold text-dark/60">
        {enrollments.length} classes · {assignments.length} assignments · {upcomingLessons.length} upcoming lessons
      </p>
    </div>
  );
}
