import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { requireAppViewer, roleToDashboardPath } from '@/lib/app-context';

export default async function TutorDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const viewer = await requireAppViewer();
  const role = viewer.currentUser.primaryRole;
  const roles = viewer.currentUser.roles ?? [role];
  const allowed = roles.some((r) => r === 'tutor' || r === 'admin' || r === 'super_admin');

  if (!allowed) {
    redirect(roleToDashboardPath[role] || '/dash');
  }

  return <>{children}</>;
}
