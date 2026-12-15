import NurseryPlayClient from './NurseryPlayClient';
import { GradeAccessRestricted } from '@/components/dashboards/GradeAccessRestricted';
import { gradeBandCodeToUiBand, requireAppViewer } from '@/lib/app-context';

export default async function NurseryStudentDashboard() {
  const viewer = await requireAppViewer();
  const uiBand = gradeBandCodeToUiBand(viewer.currentUser.learnerProfile?.gradeBandCode ?? null);

  if (viewer.currentUser.primaryRole === 'student' && uiBand !== '1-3') {
    return (
      <GradeAccessRestricted
        title="Early Explorers Play Area Restricted"
        message="This play area is exclusively for Early Explorers (Grades 1–3)."
        enrolledGradeName={viewer.currentUser.learnerProfile?.gradeLevelName}
      />
    );
  }

  return <NurseryPlayClient />;
}
