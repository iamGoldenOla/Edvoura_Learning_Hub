import { redirect } from 'next/navigation';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { isEdinaFeatureEnabled } from '@/lib/edina/featureFlags';
import EdinaPodcastStage from '@/components/dashboards/student/EdinaPodcastStage';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  searchParams?: Promise<{
    subject?: string;
    topic?: string;
  }>;
}

export default async function StudentPodcastPage(props: PageProps) {
  if (!isEdinaFeatureEnabled('EDDY_LIVE_PODCAST')) {
    redirect('/dash/student/virtual-class');
  }

  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);
  const sp = (await props.searchParams) ?? {};

  return (
    <EdinaPodcastStage
      studentName={viewer.currentUser.profile?.fullName || 'Student'}
      gradeLevelName={
        viewer.currentUser.learnerProfile?.gradeLevelName ||
        dashboard?.profile.gradeLevelName ||
        'Grade 5'
      }
      initialSubject={sp.subject || 'Mathematics'}
      initialTopic={sp.topic || 'Fractions and Equivalent Parts'}
    />
  );
}
