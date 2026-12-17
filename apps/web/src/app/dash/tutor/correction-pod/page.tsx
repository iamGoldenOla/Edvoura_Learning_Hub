import { requireAppViewer } from '@/lib/app-context';
import { AssignmentCorrectionPodStudio } from '@/components/dashboards/AssignmentCorrectionPodStudio';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function TutorCorrectionPodPage() {
  const viewer = await requireAppViewer();
  const fullName = viewer.currentUser.profile?.fullName || 'Tutor Edina';
  const avatarPath = viewer.currentUser.profile?.avatarPath;
  const avatarSrc =
    avatarPath && (avatarPath.startsWith('http') || avatarPath.startsWith('/'))
      ? avatarPath
      : null;

  return (
    <div className="max-w-[1600px] mx-auto space-y-4">
      <AssignmentCorrectionPodStudio
        role="tutor"
        viewerUserId={viewer.currentUser.userId}
        viewerName={fullName}
        viewerAvatarSrc={avatarSrc}
        initialGradeCode="grade_5"
        initialSkillPoints={0}
        backHref="/dash/tutor/grading"
      />
    </div>
  );
}
