import ParentChildrenManager from '@/components/dashboards/ParentChildrenManager';
import { getParentDashboardData, requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ParentChildrenPage() {
  const viewer = await requireAppViewer();
  const parentData = await getParentDashboardData();

  const { data: pendingEvents } = await supabaseAdmin
    .from('learning_activity_events')
    .select('payload')
    .eq('event_type', 'child_deletion_request')
    .eq('actor_user_id', viewer.currentUser.userId)
    .order('created_at', { ascending: false })
    .limit(40);

  const pendingDeletionStudentIds = Array.from(
    new Set(
      (pendingEvents || [])
        .map((ev) => (ev.payload ?? {}) as Record<string, unknown>)
        .filter((p) => p.status === 'pending' && typeof p.student_user_id === 'string')
        .map((p) => String(p.student_user_id)),
    ),
  );

  return (
    <ParentChildrenManager
      parentUserId={viewer.currentUser.userId}
      initialChildren={parentData.children}
      initialPendingDeletionIds={pendingDeletionStudentIds}
    />
  );
}
