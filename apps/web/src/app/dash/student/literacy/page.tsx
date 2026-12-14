import { redirect } from 'next/navigation';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { AdultLiteracyStudio } from '@/components/dashboards/student/AdultLiteracyStudio';

export const dynamic = 'force-dynamic';

export default async function AdultLiteracyStudioPage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken);
  if (!dashboard) {
    redirect('/dash');
  }

  return (
    <AdultLiteracyStudio
      studentName={dashboard.firstName || dashboard.displayName || 'Learner'}
      initialSkillPoints={dashboard.skillPoints ?? 50}
      initialStreak={dashboard.dailyStreak ?? 1}
      initialAudioEnabled={dashboard.audioGuidanceEnabled ?? true}
    />
  );
}
