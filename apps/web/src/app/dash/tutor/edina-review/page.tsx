import { requireAppViewer } from '@/lib/app-context';
import { isApprovedTutorOrAdmin, viewerHasAnyRole } from '@/lib/auth/guards';
import EdinaEducatorReviewPanel from '@/components/dashboards/tutor/EdinaEducatorReviewPanel';

export const dynamic = 'force-dynamic';

export default async function TutorEdinaReviewPage() {
  const viewer = await requireAppViewer();
  const isAdmin = viewerHasAnyRole(viewer, ['admin', 'super_admin']);
  const isApprovedTutor = await isApprovedTutorOrAdmin(viewer);

  return (
    <EdinaEducatorReviewPanel
      isAdmin={isAdmin}
      isApprovedTutor={isApprovedTutor}
    />
  );
}
