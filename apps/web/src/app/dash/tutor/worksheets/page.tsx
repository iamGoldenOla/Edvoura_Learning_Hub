import { requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import TutorWorksheetStudio from '@/components/dashboards/tutor/TutorWorksheetStudio';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function TutorWorksheetsPage() {
  await requireAppViewer();

  const { data: studentRows = [] } = await supabaseAdmin
    .from('student_profiles')
    .select(
      'user_id, grade_level:grade_levels(code, display_name), profile:profiles!student_profiles_user_id_fkey(full_name)'
    )
    .limit(80);

  const students = (studentRows ?? []).map((row) => {
    const r = row as {
      user_id?: string;
      grade_level?: { code?: string; display_name?: string } | Array<{ code?: string; display_name?: string }>;
      profile?: { full_name?: string } | Array<{ full_name?: string }>;
    };
    const gl = Array.isArray(r.grade_level) ? r.grade_level[0] : r.grade_level;
    const pr = Array.isArray(r.profile) ? r.profile[0] : r.profile;
    return {
      userId: String(r.user_id || ''),
      fullName: String(pr?.full_name || 'Scholar'),
      gradeCode: String(gl?.code || ''),
      gradeName: String(gl?.display_name || 'Scholar'),
    };
  });

  return <TutorWorksheetStudio students={students} />;
}
