import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { canViewerAccessStudent, requireApiViewer } from '@/lib/auth/guards';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiViewer();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const requestedStudentId = searchParams.get('studentId')?.trim() || '';
    const studentId =
      auth.viewer.currentUser.primaryRole === 'student'
        ? auth.viewer.currentUser.userId
        : requestedStudentId || auth.viewer.currentUser.userId;

    if (
      studentId !== auth.viewer.currentUser.userId &&
      !(await canViewerAccessStudent(auth.viewer, studentId))
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!studentId) {
      return NextResponse.json({
        success: true,
        studentId: null,
        totalTopics: 0,
        weakTopicsCount: 0,
        topics: [],
        weakTopics: [],
      });
    }

    const { data: records, error } = await supabaseAdmin
      .from('topic_mastery')
      .select('*')
      .eq('student_id', studentId)
      .order('mastery_score', { ascending: true });

    if (error) {
      console.error('[TOPIC MASTERY LIST ERROR]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const weakTopics = (records || []).filter((r) => r.mastery_score < 70.0);

    return NextResponse.json({
      success: true,
      studentId,
      totalTopics: records ? records.length : 0,
      weakTopicsCount: weakTopics.length,
      topics: records || [],
      weakTopics,
    });
  } catch (err: any) {
    console.error('[TOPIC MASTERY LIST API ERROR]', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 });
  }
}
