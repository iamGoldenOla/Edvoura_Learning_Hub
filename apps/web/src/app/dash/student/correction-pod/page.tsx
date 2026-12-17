import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { AssignmentCorrectionPodStudio } from '@/components/dashboards/AssignmentCorrectionPodStudio';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StudentCorrectionPodPage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);

  const fullName =
    dashboard?.profile.fullName || viewer.currentUser.profile?.fullName || 'Student';
  const gradeCode =
    dashboard?.profile.gradeLevelCode ||
    viewer.currentUser.learnerProfile?.gradeLevelCode ||
    'grade_5';
  const avatarSrc =
    ((dashboard?.profile.avatarPath?.startsWith('http') ||
      dashboard?.profile.avatarPath?.startsWith('/'))
      ? dashboard.profile.avatarPath
      : undefined) ||
    (dashboard?.avatarConfig as { portraitSrc?: string } | null)?.portraitSrc ||
    null;

  return (
    <div className="max-w-[1600px] mx-auto space-y-4">
      <AssignmentCorrectionPodStudio
        role="student"
        viewerUserId={viewer.currentUser.userId}
        viewerName={fullName}
        viewerAvatarSrc={avatarSrc}
        initialGradeCode={gradeCode}
        initialSkillPoints={dashboard?.skillPoints ?? 0}
        backHref="/dash/student/assignments"
      />
    </div>
  );
}
