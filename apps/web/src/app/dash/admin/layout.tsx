import type { ReactNode } from 'react';
import { requireAdminAccess } from './_lib/role-guard';

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdminAccess();
  return <>{children}</>;
}
