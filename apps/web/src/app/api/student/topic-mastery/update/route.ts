import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { canViewerAccessStudent, requireApiViewer } from '@/lib/auth/guards';

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiViewer();
    if (!auth.ok) return auth.response;

    const body = await req.json();
    const { subject, topic, isCorrect } = body;
    const requestedStudentId = typeof body?.studentId === 'string' ? body.studentId.trim() : '';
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

    if (!studentId || !subject || !topic) {
      return NextResponse.json({ error: 'Missing required parameters: studentId, subject, topic' }, { status: 400 });
    }

    // 1. Fetch existing topic mastery record for student
    const { data: existing } = await supabaseAdmin
      .from('topic_mastery')
      .select('*')
      .eq('student_id', studentId)
      .eq('subject', subject)
      .eq('topic', topic)
      .maybeSingle();

    const currentAttempt = (existing?.attempt_count || 0) + 1;
    const currentCorrect = (existing?.correct_count || 0) + (isCorrect ? 1 : 0);
    const computedScore = parseFloat(((currentCorrect / currentAttempt) * 100).toFixed(2));

    // 2. Upsert into topic_mastery
    const { data: updated, error: upsertErr } = await supabaseAdmin
      .from('topic_mastery')
      .upsert(
        {
          student_id: studentId,
          subject,
          topic,
          correct_count: currentCorrect,
          attempt_count: currentAttempt,
          mastery_score: computedScore,
          last_attempted_at: new Date().toISOString(),
        },
        { onConflict: 'student_id,subject,topic' }
      )
      .select('*')
      .single();

    if (upsertErr) {
      console.error('[TOPIC MASTERY UPSERT ERROR]', upsertErr);
      return NextResponse.json({ error: upsertErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Topic mastery updated successfully.',
      mastery: updated,
    });
  } catch (err: any) {
    console.error('[TOPIC MASTERY UPDATE API ERROR]', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 });
  }
}
