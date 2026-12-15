import StudentFeatureStubPage from '@/components/dashboards/StudentFeatureStubPage';
import { GradeAccessRestricted } from '@/components/dashboards/GradeAccessRestricted';
import { getStudentDashboardData, gradeBandCodeToUiBand, requireAppViewer } from '@/lib/app-context';

export default async function MockExamsPage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);
  const uiBand = gradeBandCodeToUiBand(
    viewer.currentUser.learnerProfile?.gradeBandCode ?? dashboard?.profile.gradeBandCode ?? null,
  );

  if (
    viewer.currentUser.primaryRole === 'student' &&
    uiBand !== '7-12' &&
    dashboard?.learnerTrack !== 'exam_pod'
  ) {
    return (
      <GradeAccessRestricted
        title="Mock Exams Restricted"
        message="Simulated CBT Mock Exams are unlocked for Grades 7–12 and Exam Prep learners only."
        enrolledGradeName={viewer.currentUser.learnerProfile?.gradeLevelName ?? dashboard?.profile.gradeLevelName}
      />
    );
  }

  return <StudentFeatureStubPage title="Mock Exams" scope="mock_exams" targetPath="/dash/student/quiz" />;
}
