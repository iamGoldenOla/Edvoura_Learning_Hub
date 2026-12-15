import { requireAdminAccess } from '../_lib/role-guard';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { AdminNavHeader } from '@/components/dashboards/admin/AdminNavHeader';
import { AdminLiveLessonsClient, type AdminLessonRecord } from '@/components/dashboards/admin/AdminLiveLessonsClient';

export default async function AdminLessonsPage() {
  await requireAdminAccess();
  const supabase = supabaseAdmin;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const [
    { count: lessonsToday },
    { count: liveSessions },
    { data: lessonsData },
    { data: enrollmentsData },
  ] = await Promise.all([
    supabase.from('lessons').select('*', { count: 'exact', head: true }).gte('scheduled_start_at', todayStart.toISOString()).lte('scheduled_start_at', todayEnd.toISOString()),
    supabase.from('lessons').select('*', { count: 'exact', head: true }).eq('status', 'live'),
    supabase
      .from('lessons')
      .select(`
        id,
        title,
        scheduled_start_at,
        status,
        classes (
          id,
          title,
          primary_tutor_user_id,
          subjects ( name ),
          profiles:primary_tutor_user_id ( full_name, email )
        )
      `)
      .order('scheduled_start_at', { ascending: false })
      .limit(30),
    supabase.from('class_enrollments').select('class_id').eq('status', 'active'),
  ]);

  const lessonIds = (lessonsData ?? []).map((l: any) => l.id);
  const { data: liveRooms } = lessonIds.length
    ? await supabase.schema('private').from('lesson_live_sessions').select('lesson_id, meeting_url').in('lesson_id', lessonIds)
    : { data: [] as Array<{ lesson_id: string; meeting_url: string | null }> };

  const meetingUrlByLessonId = new Map((liveRooms ?? []).map((r: any) => [r.lesson_id, r.meeting_url ?? '']));
  const enrolledCountByClassId = new Map<string, number>();
  for (const row of enrollmentsData ?? []) {
    enrolledCountByClassId.set(row.class_id, (enrolledCountByClassId.get(row.class_id) ?? 0) + 1);
  }

  const initialLessons: AdminLessonRecord[] = (lessonsData ?? []).map((row: any) => {
    const cls = Array.isArray(row.classes) ? row.classes[0] : row.classes;
    const subj = cls?.subjects ? (Array.isArray(cls.subjects) ? cls.subjects[0] : cls.subjects) : null;
    const tutor = cls?.profiles ? (Array.isArray(cls.profiles) ? cls.profiles[0] : cls.profiles) : null;
    const rawStatus = String(row.status ?? 'scheduled').toLowerCase();
    const status: 'live' | 'scheduled' | 'completed' =
      rawStatus === 'live' ? 'live' : rawStatus === 'completed' ? 'completed' : 'scheduled';

    return {
      id: row.id,
      title: row.title || 'Live Class Session',
      classTitle: cls?.title || 'Assigned Class',
      subjectName: subj?.name || 'General',
      tutorName: tutor?.full_name || 'Assigned Tutor',
      tutorEmail: tutor?.email || '',
      scheduledStartAt: row.scheduled_start_at,
      status,
      meetingUrl: meetingUrlByLessonId.get(row.id) || '',
      lessonNotes: '',
      enrolledStudentsCount: cls?.id ? enrolledCountByClassId.get(cls.id) ?? 0 : 0,
    };
  });

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1680px] space-y-8 sm:space-y-10 p-4 sm:p-8 pb-24">
      <AdminNavHeader
        title="Lesson Oversight & Live Quality Monitor"
        subtitle="Supervise live teaching rooms, inspect tutor lesson plans, check attendance integrity, and trigger class reminders."
      />

      <AdminLiveLessonsClient
        lessonsToday={lessonsToday ?? 0}
        liveSessionsCount={liveSessions ?? 0}
        initialLessons={initialLessons}
      />
    </div>
  );
}
