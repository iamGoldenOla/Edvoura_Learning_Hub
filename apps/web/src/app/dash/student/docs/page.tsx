import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import EdvouraDocsStudio from '@/components/dashboards/student/EdvouraDocsStudio';
import type { StudentDocumentRecord } from '@/app/api/student/docs/route';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StudentDocsPage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);

  const { data: savedRows } = await supabaseAdmin
    .from('learning_activity_events')
    .select('id, payload, created_at')
    .eq('event_type', 'student_doc_saved')
    .eq('actor_user_id', viewer.currentUser.userId)
    .order('created_at', { ascending: false })
    .limit(40);

  const initialDocs: StudentDocumentRecord[] = (savedRows ?? []).map((row) => {
    const p = (row.payload ?? {}) as Record<string, unknown>;
    return {
      id: row.id,
      title: String(p.title || 'Untitled Document'),
      subject: String(p.subject || 'General Studies'),
      htmlContent: String(p.htmlContent || '<p></p>'),
      plainText: String(p.plainText || ''),
      updatedAt: String(p.updatedAt || row.created_at),
    };
  });

  const pendingAssignments = (dashboard?.assignments ?? [])
    .filter((a) => {
      const s = (a.submissionStatus ?? '').toLowerCase();
      return !s || s === 'draft' || s === 'submitted' || s === 'late';
    })
    .map((a) => ({
      id: a.id,
      title: a.title,
      subjectName: a.subjectName,
      classTitle: a.classTitle,
    }));

  return (
    <div className="mx-auto w-full max-w-[1640px]">
      <EdvouraDocsStudio
        studentName={viewer.currentUser.profile?.fullName || 'Student'}
        gradeLevel={
          viewer.currentUser.learnerProfile?.gradeLevelName ||
          dashboard?.profile.gradeLevelName ||
          'Grade 5'
        }
        initialDocs={initialDocs}
        pendingAssignments={pendingAssignments}
      />
    </div>
  );
}
