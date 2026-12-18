import { AdminNavHeader } from '@/components/dashboards/admin/AdminNavHeader';
import { AdminUsersClient, type ChildDeletionRequestRow } from '@/components/dashboards/admin/AdminUsersClient';
import { requireSuperAdminAccess } from '../_lib/role-guard';
import { getAdminDashboardData } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminUsersRolesPage() {
  await requireSuperAdminAccess();
  const dashboard = await getAdminDashboardData();

  const { data: reqEvents } = await supabaseAdmin
    .from('learning_activity_events')
    .select('id, payload, created_at')
    .eq('event_type', 'child_deletion_request')
    .order('created_at', { ascending: false })
    .limit(50);

  const deletionRequests: ChildDeletionRequestRow[] = (reqEvents || []).map((ev) => {
    const p = (ev.payload ?? {}) as Record<string, unknown>;
    return {
      id: ev.id,
      studentUserId: String(p.student_user_id || ''),
      studentName: String(p.student_name || 'Learner'),
      studentEmail: String(p.student_email || ''),
      gradeLevelName: String(p.grade_level_name || 'Student'),
      parentName: String(p.parent_name || 'Parent'),
      parentEmail: String(p.parent_email || ''),
      reason: String(p.reason || 'Parent requested child removal.'),
      status: (p.status === 'approved' || p.status === 'rejected' ? p.status : 'pending') as
        | 'pending'
        | 'approved'
        | 'rejected',
      requestedAt: String(p.requested_at || ev.created_at),
    };
  });

  const totalUsers = dashboard.totalStudents + dashboard.totalTutors + dashboard.totalParents;

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1680px] space-y-8 sm:space-y-10 p-4 sm:p-8 pb-24">
      <AdminNavHeader
        title="Users and Roles"
        subtitle="Central user management, role permissions, account directory, and access control."
      />
      <AdminUsersClient
        totalUsers={totalUsers}
        pendingApprovals={dashboard.pendingTutorApprovals}
        recentSignups={dashboard.recentSignups}
        initialDeletionRequests={deletionRequests}
      />
    </div>
  );
}
