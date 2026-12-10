import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getStudentDashboardData, requireAppViewer, roleToDashboardPath } from '@/lib/app-context';
import { createClient } from '@/utils/supabase/server';
import { normalizeClassFormat } from '@/lib/school/classFormat';
import { SchoolAssemblyHall } from '@/components/dashboards/student/SchoolAssemblyHall';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StudentAssemblyPage() {
  const viewer = await requireAppViewer();
  const role = viewer.currentUser.primaryRole;

  if (role !== 'student') {
    redirect(roleToDashboardPath[role] || '/dash');
  }

  if (!viewer.currentUser.learnerProfile) {
    return (
      <div className="max-w-4xl mx-auto bg-white border-[4px] border-dark rounded-[28px] p-8 shadow-[8px_8px_0px_#060E1C] space-y-4">
        <h1 className="text-2xl font-heading font-black text-dark">Complete your student profile</h1>
        <p className="text-sm font-semibold text-dark/70">
          Finish student onboarding first so Edvoura can assign your Grade &amp; Key Stage Assembly Hall.
        </p>
        <Link
          href="/signup?role=student"
          className="inline-flex items-center justify-center rounded-xl border-[3px] border-dark bg-yellow px-5 py-2.5 text-xs font-black uppercase text-dark shadow-[4px_4px_0px_#060E1C]"
        >
          Start Student Onboarding
        </Link>
      </div>
    );
  }

  const [dashboard, supabase] = await Promise.all([
    getStudentDashboardData(viewer.accessToken),
    createClient(),
  ]);
  const { data: authData } = await supabase.auth.getUser();
  const classFormat = normalizeClassFormat(authData.user?.user_metadata?.class_format);

  return (
    <SchoolAssemblyHall
      studentName={dashboard.profile.fullName || viewer.currentUser.email}
      gradeDisplayName={viewer.currentUser.learnerProfile.gradeLevelName}
      gradeCode={viewer.currentUser.learnerProfile.gradeLevelCode}
      userId={viewer.currentUser.userId}
      classFormat={classFormat}
      upcomingLessons={dashboard.upcomingLessons}
    />
  );
}
