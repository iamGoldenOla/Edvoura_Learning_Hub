import { ReactNode } from 'react';
import DashboardClientShell from '@/components/dashboards/DashboardClientShell';
import {
  gradeBandCodeToUiBand,
  requireAppViewer,
  getBillingSummary,
  getParentDashboardData,
} from '@/lib/app-context';
import { createClient } from '@/utils/supabase/server';

export default async function DashboardLayout(props: { children: ReactNode }) {
  const viewer = await requireAppViewer();
  const role = viewer.currentUser.primaryRole;
  const initialBand = gradeBandCodeToUiBand(viewer.currentUser.learnerProfile?.gradeBandCode ?? null);
  
  const billingSummary = await getBillingSummary(viewer.accessToken).catch(() => null);
  let learnerTrack: string | null = null;
  let parentChildren: Array<{
    userId: string;
    fullName: string | null;
    gradeLevelName: string;
    gradeLevelCode: string;
  }> = [];

  if (role === 'parent') {
    const pData = await getParentDashboardData().catch(() => null);
    if (pData?.children) {
      parentChildren = pData.children.map((c) => ({
        userId: c.userId,
        fullName: c.fullName,
        gradeLevelName: c.gradeLevelName,
        gradeLevelCode: c.gradeLevelCode,
      }));
    }
  } else if (role === 'student') {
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
  }
  const isStaff = ['tutor', 'admin', 'super_admin'].includes(role);
  const hasAccess = isStaff ? true : (billingSummary?.entitlement.hasAccess ?? true);
  const subscriptionStatus = billingSummary?.subscription?.status ?? null;

  const secondaryLabel =
    learnerTrack === 'adult_literacy'
      ? 'Adult Literacy'
      : learnerTrack === 'adult_continuing'
      ? 'Adult Learning'
      : learnerTrack === 'exam_pod'
      ? 'Exam Prep'
      : viewer.currentUser.learnerProfile?.gradeLevelName ?? role.replace('_', ' ');

  return (
    <DashboardClientShell
      role={role}
      initialBand={initialBand}
      learnerTrack={learnerTrack}
      viewerName={viewer.currentUser.profile.fullName ?? viewer.currentUser.email}
      viewerSecondaryLabel={secondaryLabel}
      viewerAvatarPath={viewer.currentUser.profile.avatarPath}
      subscriptionStatus={subscriptionStatus}
      hasAccess={hasAccess}
      parentChildren={parentChildren}
    >
      {props.children}
    </DashboardClientShell>
  );
}
