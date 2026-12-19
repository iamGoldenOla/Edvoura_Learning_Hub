import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { createClient } from '@/utils/supabase/server';
import { isEdinaFeatureEnabled } from '@/lib/edina/featureFlags';
import VirtualClassHubClient from '@/components/dashboards/student/VirtualClassHubClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  searchParams?: Promise<{
    topic?: string;
    subject?: string;
    noteId?: string;
    term?: string;
    week?: string;
  }>;
}

export default async function StudentVirtualClassPage(props: PageProps) {
  const viewer = await requireAppViewer();
  const searchParams = (await props.searchParams) ?? {};
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);

  let learnerTrack: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('student_profiles')
      .select('learner_track')
      .eq('user_id', viewer.currentUser.userId)
      .maybeSingle();
    learnerTrack = data?.learner_track ?? null;
  } catch {
    learnerTrack = null;
  }

  const studentName = viewer.currentUser.profile?.fullName || 'Student';
  const gradeLevelName =
    viewer.currentUser.learnerProfile?.gradeLevelName ||
    dashboard?.profile.gradeLevelName ||
    'Grade 5';
  const gradeLevelCode =
    viewer.currentUser.learnerProfile?.gradeLevelCode ||
    dashboard?.profile.gradeLevelCode ||
    'grade_5';
  const rawAvatarPath = viewer.currentUser.profile?.avatarPath || null;
  const studentAvatarSrc =
    rawAvatarPath && (rawAvatarPath.startsWith('/') || rawAvatarPath.startsWith('http'))
      ? rawAvatarPath
      : null;

  return (
    <div className="mx-auto w-full max-w-[1640px] pb-8">
      <VirtualClassHubClient
        enableV2={isEdinaFeatureEnabled('EDINA_VIRTUAL_CLASS_V2')}
        initialTopic={searchParams.topic || ''}
        initialSubject={searchParams.subject || 'Mathematics'}
        initialNoteId={searchParams.noteId || ''}
        initialTerm={searchParams.term ? Number(searchParams.term) : undefined}
        initialWeek={searchParams.week ? Number(searchParams.week) : undefined}
        studentName={studentName}
        studentAvatarSrc={studentAvatarSrc}
        gradeLevelName={gradeLevelName}
        gradeLevelCode={gradeLevelCode}
        learnerTrack={learnerTrack}
        initialSp={dashboard?.skillPoints ?? 0}
        initialStreak={dashboard?.dailyStreak ?? 1}
      />
    </div>
  );
}
