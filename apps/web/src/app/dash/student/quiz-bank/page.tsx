import React from 'react';
import StudentQuizBankWorkspace from './StudentQuizBankWorkspace';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StudentQuizBankPage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);

  return (
    <main className="w-full min-h-screen py-6 sm:py-8">
      <StudentQuizBankWorkspace
        initialRegion="NG"
        studentGradeName={dashboard?.profile.gradeLevelName ?? 'Grade 1'}
        studentGradeCode={dashboard?.profile.gradeLevelCode ?? 'grade_1'}
        studentId={viewer.currentUser.userId}
      />
    </main>
  );
}
