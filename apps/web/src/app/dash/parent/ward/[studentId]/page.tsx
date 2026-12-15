import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BandProvider } from '@/components/dashboards/BandContext';
import StudentBandClientWrapper from '@/components/dashboards/StudentBandClientWrapper';
import {
  getVerifiedChildStudentDashboard,
  gradeBandCodeToUiBand,
  requireAppViewer,
  roleToDashboardPath,
} from '@/lib/app-context';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ParentWardDashboardPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const viewer = await requireAppViewer();
  const role = viewer.currentUser.primaryRole;

  if (role !== 'parent' && role !== 'admin' && role !== 'super_admin') {
    redirect(roleToDashboardPath[role] || '/dash');
  }

  const { studentId } = await params;
  const data = await getVerifiedChildStudentDashboard(viewer.currentUser.userId, studentId);

  if (!data) {
    notFound();
  }

  const childBand = gradeBandCodeToUiBand(data.dashboard.profile.gradeBandCode);

  const feedCounts = {
    learning_content: data.dashboard.upcomingLessons.length,
    practice_and_assessment: data.dashboard.assignments.filter((a) => {
      const normalized = (a.submissionStatus ?? '').toLowerCase();
      return !normalized || normalized === 'draft' || normalized === 'submitted' || normalized === 'late';
    }).length,
    classroom_resources: data.dashboard.stats.activeClasses,
    platform_announcements: 0,
  };

  return (
    <BandProvider initialBand={childBand}>
      <div className="space-y-6">
        <div className="mx-auto max-w-[1680px] px-4 sm:px-8 pt-4">
          <div className="rounded-2xl border-[3px] border-dark bg-[#F5C518] px-5 py-3.5 shadow-[4px_4px_0px_#060E1C] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-dark">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <span className="text-xs sm:text-sm font-black">
                Guardian View-Only Mode: Viewing {data.dashboard.profile.fullName ?? 'Child'} (
                {data.dashboard.profile.gradeLevelName}) · Child must sign in separately via /login to submit quizzes or chat
              </span>
            </div>
            <Link
              href="/dash/parent"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-white px-4 py-2 text-xs font-black text-dark shadow-[2px_2px_0px_#060E1C] hover:bg-off-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Parent Portal
            </Link>
          </div>
        </div>

        <StudentBandClientWrapper
          dashboard={data.dashboard}
          billingSummary={data.billingSummary}
          feedCounts={feedCounts}
          classFormat="both"
          readOnlyPreview={true}
        />
      </div>
    </BandProvider>
  );
}
