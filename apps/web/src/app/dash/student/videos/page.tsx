import Link from 'next/link';
import { Tv, ArrowLeft, Compass, Cog, Glasses, PlayCircle } from 'lucide-react';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function VideosPage() {
  const viewer = await requireAppViewer();
  const dashboard = await getStudentDashboardData(viewer.accessToken).catch(() => null);
  const enrolledClassIds = (dashboard?.enrollments ?? []).map((e) => e.classId).filter(Boolean);

  const { data: videoEvents = [] } = await supabaseAdmin
    .from('learning_activity_events')
    .select('id, class_id, payload, created_at')
    .in('event_type', ['lesson_resource_uploaded', 'tutor_video_uploaded'])
    .order('created_at', { ascending: false })
    .limit(40);

  const classVideos = (videoEvents ?? []).filter((ev) => {
    const p = (ev.payload ?? {}) as Record<string, unknown>;
    const targetId = typeof p.target_student_id === 'string' ? p.target_student_id : null;
    if (targetId && targetId !== viewer.currentUser.userId) return false;
    const isVideoPayload =
      p.resource_category === 'video' ||
      /\.(mp4|webm|mov)$/i.test(String(p.file_name ?? '')) ||
      /youtube\.com|youtu\.be|vimeo\.com/i.test(String(p.url ?? p.resource_url ?? ''));
    if (!isVideoPayload) return false;
    return targetId === viewer.currentUser.userId || (ev.class_id ? enrolledClassIds.includes(ev.class_id) : false);
  });

  return (
    <div className="space-y-6 w-full max-w-[1440px] mx-auto pb-16">
      <section className="rounded-[24px] border-[3px] border-dark bg-white p-5 sm:p-7 shadow-[6px_6px_0px_#060E1C] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-lg border-[2px] border-dark bg-sky-200 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-dark">
            <Tv className="h-3.5 w-3.5" /> Visual Lessons &amp; Class Media
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-dark">
            Recorded Lessons &amp; Interactive Visual Studios
          </h1>
          <p className="text-xs sm:text-sm font-bold text-dark/65">
            Watch tutor-shared video lessons or launch live interactive animations for your classes.
          </p>
        </div>
        <Link
          href="/dash/student"
          className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-yellow px-4 py-2 text-xs font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C] shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
        </Link>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/dash/student/math-studio" className="rounded-2xl border-[3px] border-dark bg-yellow/25 p-5 shadow-[4px_4px_0px_#060E1C] hover:-translate-y-0.5 transition-all space-y-2">
          <Compass className="h-6 w-6 text-dark" />
          <h2 className="text-lg font-black text-dark">MathMotion Visual Studio</h2>
          <p className="text-xs font-bold text-dark/70">Watch animated fractions, geometry, clock, and graph lessons.</p>
        </Link>
        <Link href="/dash/student/anatomy-lab" className="rounded-2xl border-[3px] border-dark bg-cyan-100 p-5 shadow-[4px_4px_0px_#060E1C] hover:-translate-y-0.5 transition-all space-y-2">
          <Cog className="h-6 w-6 text-dark" />
          <h2 className="text-lg font-black text-dark">STEM Interactive Lab</h2>
          <p className="text-xs font-bold text-dark/70">Operate moving water turbines, pulley lifts, heat engines, and circuits.</p>
        </Link>
        <Link href="/dash/student/3d-lab" className="rounded-2xl border-[3px] border-dark bg-purple-100 p-5 shadow-[4px_4px_0px_#060E1C] hover:-translate-y-0.5 transition-all space-y-2">
          <Glasses className="h-6 w-6 text-dark" />
          <h2 className="text-lg font-black text-dark">3D &amp; Virtual Reality Lab</h2>
          <p className="text-xs font-bold text-dark/70">Explore 8 interactive 3D worlds from the Solar System to Human Biology.</p>
        </Link>
      </div>

      <section className="rounded-[24px] border-[3px] border-dark bg-white p-5 sm:p-7 shadow-[6px_6px_0px_#060E1C] space-y-4">
        <h2 className="text-xl font-black text-dark">Tutor-Shared Video Lessons</h2>
        {classVideos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {classVideos.map((ev) => {
              const p = (ev.payload ?? {}) as Record<string, unknown>;
              const href = String(p.url ?? p.resource_url ?? '');
              return (
                <article key={ev.id} className="rounded-2xl border-[2px] border-dark bg-off-white p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-dark truncate">{String(p.title ?? 'Class Video')}</p>
                    <p className="text-[11px] font-semibold text-dark/60 truncate">{String(p.subject ?? 'Class Media')}</p>
                  </div>
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border-2 border-dark bg-emerald-400 px-3 py-1.5 text-xs font-black uppercase text-dark shrink-0"
                    >
                      <PlayCircle className="h-3.5 w-3.5" /> Watch
                    </a>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border-[2px] border-dashed border-dark/25 bg-slate-50 p-6 text-center text-sm font-bold text-dark/55">
            No tutor video links shared for your classes yet—meanwhile, explore the live visual studios above!
          </div>
        )}
      </section>
    </div>
  );
}
