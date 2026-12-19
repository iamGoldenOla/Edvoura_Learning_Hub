import { redirect } from 'next/navigation';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { isEdinaFeatureEnabled } from '@/lib/edina/featureFlags';
import EdinaPracticeStudio from '@/components/dashboards/student/EdinaPracticeStudio';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StudentPracticePage() {
  if (!isEdinaFeatureEnabled('EDINA_PRACTICE_MODE')) {
    redirect('/dash/student/quiz-bank');
  }

  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);

  const studentName = viewer.currentUser.profile?.fullName || 'Student';
  const gradeLevelName =
    viewer.currentUser.learnerProfile?.gradeLevelName ||
    dashboard?.profile.gradeLevelName ||
    'Grade 5';

  return (
    <EdinaPracticeStudio
      studentName={studentName}
      gradeLevelName={gradeLevelName}
      learnerTrack={dashboard?.learnerTrack ?? null}
    />
  );
}
