import Link from 'next/link';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import StudentNotesWorkspace from './StudentNotesWorkspace';
import { filterPublishedContentForStudentAudience } from '@/lib/dashboard/studentAudience';
import { loadGradeCurriculumPack } from '@/lib/curriculumPackLoader';
import { loadCurriculumUnlockMap } from '@/lib/curriculumUnlockStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function NotesPage() {
  const viewer = await requireAppViewer();
  let dashboard;

  try {
    dashboard = await getStudentDashboardData(viewer.accessToken);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load notes and resources.';
    return (
      <div className="max-w-5xl mx-auto bg-white border-[4px] border-dark rounded-[28px] p-10 shadow-[10px_10px_0px_#060E1C]">
        <h1 className="text-3xl font-heading font-black text-dark mb-4">Notes and resources unavailable</h1>
        <p className="text-sm text-dark/70 font-semibold normal-case mb-6">{message}</p>
        <Link
          href="/dash/student"
          className="inline-flex items-center justify-center px-6 py-3 border-[3px] border-dark bg-yellow text-dark font-black uppercase text-xs tracking-widest shadow-[4px_4px_0px_#060E1C]"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const resources = dashboard.enrollments.slice(0, 8).map((enrollment) => ({
    id: enrollment.id,
    subject: enrollment.subjectName,
    title: `${enrollment.classTitle} study guide`,
    tutor: enrollment.tutorName ?? 'Tutor pending',
  }));

  const revisionList = dashboard.progress.slice(0, 5).map((entry) => ({
    id: entry.id,
    subject: entry.subjectName ?? 'General',
    note: entry.masteryNotes ?? 'Review latest class notes and solve practice questions.',
  }));

  // Fetch published AI & tutor lesson notes for the student from Supabase
  const { data: publishedNotes } = await supabaseAdmin
    .from('ai_generated_content')
    .select('id, title, subject, topic, grade, content_json, created_at')
    .eq('status', 'PUBLISHED')
    .order('created_at', { ascending: false })
    .limit(50);

  const studentGradeCode = dashboard.profile.gradeLevelCode || 'grade_3';
  const studentGradeName = dashboard.profile.gradeLevelName || 'Primary 3 (Grade 3)';

  const studentFullNameLower = (dashboard.profile.fullName ?? '').trim().toLowerCase();

  const filteredNotes = filterPublishedContentForStudentAudience(publishedNotes ?? [], {
    gradeLevelName: studentGradeName,
    gradeLevelCode: studentGradeCode,
    subjectNames: dashboard.enrollments.map((entry) => entry.subjectName),
  }).filter((note) => {
    const cj = (note.content_json ?? {}) as Record<string, unknown>;
    const targetScope = String(cj.target_scope ?? 'all_class');
    const targetIds = Array.isArray(cj.target_student_ids) ? cj.target_student_ids : [];
    const targetSingle = typeof cj.target_student_id === 'string' ? cj.target_student_id : null;
    if (targetScope === 'one_on_one' || targetIds.length > 0 || targetSingle) {
      if (targetSingle === viewer.currentUser.userId || targetIds.includes(viewer.currentUser.userId)) return true;
      const targetName = String(cj.target_student_name ?? '').trim().toLowerCase();
      return Boolean(targetName && studentFullNameLower && targetName === studentFullNameLower);
    }
    return true;
  });

  // Fetch tutor-uploaded files from learning_activity_events strictly scoped to this student or their enrolled classes
  const enrolledClassIds = dashboard.enrollments.map((e) => e.classId).filter(Boolean);
  const { data: tutorResources } = await supabaseAdmin
    .from('learning_activity_events')
    .select('id, event_type, payload, created_at, assignment_id, class_id')
    .eq('event_type', 'lesson_resource_uploaded')
    .order('created_at', { ascending: false })
    .limit(40);

  const matchingTutorResources = (tutorResources || []).filter((r) => {
    const p = (r.payload || {}) as Record<string, unknown>;
    const targetId = typeof p.target_student_id === 'string' ? p.target_student_id : null;
    if (targetId && targetId !== viewer.currentUser.userId) return false;
    const targetIds = Array.isArray(p.target_student_ids) ? p.target_student_ids : [];
    if (targetIds.length > 0 && !targetIds.includes(viewer.currentUser.userId)) return false;
    const targetNameLower = String(p.target_student_name || '').trim().toLowerCase();
    const isTargeted = targetId === viewer.currentUser.userId || targetIds.includes(viewer.currentUser.userId);
    const isExactNameMatch = Boolean(studentFullNameLower && targetNameLower && targetNameLower === studentFullNameLower);
    const isUnscopedClassMatch = !targetId && targetIds.length === 0 && !targetNameLower && Boolean(r.class_id && enrolledClassIds.includes(r.class_id));
    return isTargeted || isExactNameMatch || isUnscopedClassMatch;
  });

  if (matchingTutorResources.length > 0) {
    const assignmentIds = matchingTutorResources.map((r) => r.assignment_id).filter(Boolean);
    const { data: tutorFiles } = assignmentIds.length > 0
      ? await supabaseAdmin.from('assignment_files').select('*').in('assignment_id', assignmentIds)
      : { data: [] };

    for (const res of matchingTutorResources) {
      const payload = (res.payload || {}) as Record<string, unknown>;
      const relatedFiles = (tutorFiles || []).filter((f) => f.assignment_id === res.assignment_id);
      const subjectLabel = String(payload.subject || 'Class Resource');
      const isOffline =
        payload.resource_category === 'offline_class_notes' ||
        payload.is_offline_activity === true ||
        String(payload.title || '').toLowerCase().includes('offline') ||
        String(payload.description || '').toLowerCase().includes('offline');

      if (relatedFiles.length > 0) {
        for (const file of relatedFiles) {
          const { data: signed } = await supabaseAdmin.storage.from(file.bucket_id).createSignedUrl(file.object_path, 86400);
          const rawName = file.object_path.split('/').pop() || 'Tutor Resource';
          const cleanName = rawName.replace(/^\d+[-_]/, '').replace(/\.{2,}/g, '.');

          filteredNotes.unshift({
            id: `tutor_res_file_${file.id}`,
            title: cleanName,
            subject: subjectLabel,
            topic: String(payload.title || (isOffline ? 'Offline 1-on-1 Class Notes' : 'Tutor Lesson Tutorial')),
            grade: studentGradeCode,
            content_json: {
              lesson_summary: String(
                payload.description ||
                  (isOffline
                    ? 'Personalized offline 1-on-1 tutorial notes and worked examples uploaded by your tutor.'
                    : 'Tutorial worksheet and study note uploaded by your tutor.'),
              ),
              official_file_url: signed?.signedUrl,
              file_name: cleanName,
              is_offline_activity: isOffline,
            },
            created_at: res.created_at,
          });
        }
      } else if (payload.title) {
        filteredNotes.unshift({
          id: `tutor_res_note_${res.id}`,
          title: String(payload.title),
          subject: subjectLabel,
          topic: String(payload.title),
          grade: studentGradeCode,
          content_json: {
            lesson_summary: String(payload.description || 'Study material shared by your tutor.'),
            explanation: String(payload.description || ''),
            is_offline_activity: isOffline,
          },
          created_at: res.created_at,
        });
      }
    }
  }

  type NoteItem = {
    id: string;
    title: string;
    subject: string;
    topic: string;
    grade: string;
    content: Record<string, unknown>;
    createdAt: string;
  };

  const dbLessonNotes: NoteItem[] = filteredNotes.map((note) => ({
    id: note.id,
    title: note.title ?? `${note.subject}: ${note.topic}`,
    subject: note.subject ?? 'General',
    topic: note.topic ?? '',
    grade: note.grade ?? '',
    content: (note.content_json as Record<string, unknown>) || {},
    createdAt: note.created_at,
  }));

  const curriculumPack = await loadGradeCurriculumPack(studentGradeCode);
  const curriculumUnlocks = await loadCurriculumUnlockMap(studentGradeCode);

  return (
    <StudentNotesWorkspace
      resources={resources}
      revisionList={revisionList}
      aiLessonNotes={dbLessonNotes}
      studentGradeCode={studentGradeCode}
      studentGradeName={studentGradeName}
      curriculumSubjects={curriculumPack?.subjects ?? []}
      curriculumUnlocks={curriculumUnlocks}
    />
  );
}
