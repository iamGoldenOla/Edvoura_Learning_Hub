import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(req: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const { studentId, inviteCode } = body;

    if (!inviteCode) {
      return NextResponse.json({ error: 'Missing required parameter: inviteCode' }, { status: 400 });
    }

    const targetStudentId =
      viewer.currentUser.primaryRole === 'student'
        ? viewer.currentUser.userId
        : String(studentId || '').trim();

    if (!targetStudentId) {
      return NextResponse.json({ error: 'Missing required parameter: studentId' }, { status: 400 });
    }

    const cleanCode = String(inviteCode).trim().toUpperCase();

    // 1. Fetch classroom by invite_code
    const { data: classroom, error: fetchErr } = await supabaseAdmin
      .from('classrooms')
      .select('id, name, teacher_id, region, grade_band')
      .eq('invite_code', cleanCode)
      .maybeSingle();

    if (fetchErr || !classroom) {
      return NextResponse.json({ error: `Invalid classroom invite code: ${cleanCode}` }, { status: 404 });
    }

    // 2. Enforce grade-band isolation when the learner enrolls in a classroom
    if (viewer.currentUser.primaryRole === 'student' && classroom.grade_band) {
      const studentBand = viewer.currentUser.learnerProfile?.gradeBandCode ?? '';
      const studentGrade = viewer.currentUser.learnerProfile?.gradeLevelCode ?? '';
      const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
      const roomNorm = normalize(classroom.grade_band);
      const bandMatches =
        (studentBand && normalize(studentBand).includes(roomNorm)) ||
        (studentGrade && normalize(studentGrade) === roomNorm) ||
        (roomNorm.includes('13') && /^grade_[123]$/.test(studentGrade)) ||
        (roomNorm.includes('46') && /^grade_[456]$/.test(studentGrade)) ||
        (roomNorm.includes('712') && /^grade_(7|8|9|10|11|12)$/.test(studentGrade));

      if (!bandMatches) {
        return NextResponse.json(
          { error: `This classroom invite belongs to ${classroom.grade_band} and is restricted from your enrolled class.` },
          { status: 403 },
        );
      }
    }

    // 3. Enroll student in classroom
    const { data: enrollment, error: enrollErr } = await supabaseAdmin
      .from('classroom_enrollments')
      .upsert(
        {
          classroom_id: classroom.id,
          student_id: targetStudentId,
          enrolled_at: new Date().toISOString(),
        },
        { onConflict: 'classroom_id,student_id' }
      )
      .select('*')
      .single();

    if (enrollErr) {
      console.error('[STUDENT JOIN CLASSROOM ERROR]', enrollErr);
      return NextResponse.json({ error: enrollErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Enrolled successfully in classroom "${classroom.name}"!`,
      classroomName: classroom.name,
      enrollment,
    });
  } catch (err: any) {
    console.error('[STUDENT JOIN CLASSROOM API ERROR]', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 });
  }
}
