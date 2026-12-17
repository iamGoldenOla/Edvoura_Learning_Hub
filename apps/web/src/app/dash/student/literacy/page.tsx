import { redirect } from 'next/navigation';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { AdultLiteracyStudio } from '@/components/dashboards/student/AdultLiteracyStudio';
import { GradeAccessRestricted } from '@/components/dashboards/GradeAccessRestricted';

export const dynamic = 'force-dynamic';

export default async function AdultLiteracyStudioPage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken);
  if (!dashboard) {
    redirect('/dash');
  }

  if (viewer.currentUser.primaryRole === 'student' && dashboard.learnerTrack !== 'adult_literacy') {
    return (
      <GradeAccessRestricted
        title="Adult Literacy Studio"
        message="This audio-first literacy studio is reserved for Adult Literacy learners. K–12 pupils can use Word Atlas and Read & Spelling instead."
        enrolledGradeName={dashboard.profile.gradeLevelName}
      />
    );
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
