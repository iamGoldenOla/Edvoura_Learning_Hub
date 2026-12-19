import { NextRequest, NextResponse } from 'next/server';
import {
  isApprovedTutorOrAdmin,
  requireApiViewer,
  viewerHasAnyRole,
} from '@/lib/auth/guards';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function GET(req: NextRequest) {
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;

  const isAdmin = viewerHasAnyRole(auth.viewer, ['admin', 'super_admin']);
  const isStaff = await isApprovedTutorOrAdmin(auth.viewer);
  const isParent = viewerHasAnyRole(auth.viewer, ['parent']);

  if (!isStaff && !isParent) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    if (isParent && !isStaff) {
      const { data: links } = await supabaseAdmin
        .from('parent_student_links')
        .select('student_user_id')
        .eq('parent_user_id', auth.viewer.currentUser.userId)
        .eq('is_active', true);

      const childIds = (links ?? []).map((l) => l.student_user_id).filter(Boolean);
      if (childIds.length === 0) {
        return NextResponse.json({ role: 'parent', children: [], sessions: [], mastery: [] });
      }

      const [{ data: profiles }, { data: sessions }, { data: mastery }] = await Promise.all([
        supabaseAdmin.from('profiles').select('id, full_name').in('id', childIds),
        supabaseAdmin
          .from('tutor_sessions')
          .select('id, student_user_id, space, mode, subject, topic, snap_stage, mastery_score, status, updated_at')
          .in('student_user_id', childIds)
          .order('updated_at', { ascending: false })
          .limit(20),
        supabaseAdmin
          .from('mastery_records')
          .select('student_user_id, subject, topic, mastery_score, confidence_level, next_review_at')
          .in('student_user_id', childIds)
          .order('updated_at', { ascending: false })
          .limit(30),
      ]);

      return NextResponse.json({
        role: 'parent',
        children: profiles ?? [],
        sessions: sessions ?? [],
        mastery: mastery ?? [],
      });
    }

    // Approved tutor or admin
    let scopedStudentIds: string[] | null = null;
    if (!isAdmin) {
      const { data: classes } = await supabaseAdmin
        .from('classes')
        .select('id')
        .eq('primary_tutor_user_id', auth.viewer.currentUser.userId);
      const classIds = (classes ?? []).map((c) => c.id);
      if (classIds.length > 0) {
        const { data: enrollments } = await supabaseAdmin
          .from('class_enrollments')
          .select('student_user_id')
          .in('class_id', classIds)
          .eq('status', 'active');
        scopedStudentIds = Array.from(
          new Set((enrollments ?? []).map((e) => e.student_user_id).filter(Boolean)),
        );
      } else {
        scopedStudentIds = [];
      }
    }

    const sessionId = req.nextUrl.searchParams.get('sessionId');
    if (sessionId) {
      const { data: msgs } = await supabaseAdmin
        .from('session_messages')
        .select('id, sender_role, intended_recipient, routed_to, content, metadata, created_at')
        .eq('tutor_session_id', sessionId)
        .order('created_at', { ascending: true })
        .limit(80);
      return NextResponse.json({ messages: msgs ?? [] });
    }

    const lessonPlansPromise = supabaseAdmin
      .from('lesson_plans')
      .select('id, space, grade_level_code, subject, topic, title, eddy_questions, educator_approved, status, created_at')
      .order('created_at', { ascending: false })
      .limit(30);

    let sessionsQuery = supabaseAdmin
      .from('tutor_sessions')
      .select('id, student_user_id, space, age_band, mode, subject, topic, snap_stage, mastery_score, status, updated_at')
      .order('updated_at', { ascending: false })
      .limit(25);

    if (scopedStudentIds !== null) {
      sessionsQuery =
        scopedStudentIds.length > 0
          ? sessionsQuery.in('student_user_id', scopedStudentIds)
          : sessionsQuery.eq('student_user_id', '00000000-0000-0000-0000-000000000000');
    }

    const feedbackPromise = supabaseAdmin
      .from('tutor_feedback')
      .select('id, session_id, rating, accuracy_flag, notes, override_content, created_at')
      .order('created_at', { ascending: false })
      .limit(20);

    const safeguardingPromise = isAdmin
      ? supabaseAdmin
          .from('safeguarding_flags')
          .select('id, student_user_id, space, age_band, severity, category, trigger_excerpt, country_code, status, created_at')
          .order('created_at', { ascending: false })
          .limit(25)
      : Promise.resolve({ data: [] });

    const [{ data: plans }, { data: sessions }, { data: feedbacks }, { data: safeguarding }] =
      await Promise.all([
        lessonPlansPromise,
        sessionsQuery,
        feedbackPromise,
        safeguardingPromise,
      ]);

    const studentIds = Array.from(
      new Set((sessions ?? []).map((s) => s.student_user_id).filter(Boolean)),
    );
    const { data: studentProfiles } = studentIds.length
      ? await supabaseAdmin.from('profiles').select('id, full_name').in('id', studentIds)
      : { data: [] };

    return NextResponse.json({
      role: isAdmin ? 'admin' : 'tutor',
      lessonPlans: plans ?? [],
      sessions: sessions ?? [],
      studentProfiles: studentProfiles ?? [],
      feedbacks: feedbacks ?? [],
      safeguardingFlags: safeguarding ?? [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load review data' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;

  const isAdmin = viewerHasAnyRole(auth.viewer, ['admin', 'super_admin']);
  const isStaff = await isApprovedTutorOrAdmin(auth.viewer);
  if (!isStaff) {
    return NextResponse.json(
      { error: 'Approved tutor or admin access required.' },
      { status: 403 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'submit_feedback' | 'resolve_safeguarding';
    sessionId?: string;
    studentUserId?: string;
    rating?: number;
    accuracyFlag?: boolean;
    notes?: string;
    overrideContent?: string;
    flagId?: string;
    status?: 'acknowledged' | 'resolved';
  };

  if (body.action === 'submit_feedback') {
    if (!body.sessionId) {
      return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });
    }
    const { data, error } = await supabaseAdmin
      .from('tutor_feedback')
      .insert({
        tutor_user_id: auth.viewer.currentUser.userId,
        student_user_id: body.studentUserId ?? null,
        session_id: body.sessionId,
        rating: typeof body.rating === 'number' ? Math.min(5, Math.max(1, body.rating)) : 5,
        accuracy_flag: Boolean(body.accuracyFlag),
        notes: body.notes?.trim() || null,
        override_content: body.overrideContent?.trim() || null,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ feedback: data });
  }

  if (body.action === 'resolve_safeguarding') {
    if (!isAdmin) {
      return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
    }
    if (!body.flagId) {
      return NextResponse.json({ error: 'Missing flagId' }, { status: 400 });
    }
    const nextStatus = body.status === 'acknowledged' ? 'acknowledged' : 'resolved';
    const { data, error } = await supabaseAdmin
      .from('safeguarding_flags')
      .update({
        status: nextStatus,
        resolved_by: auth.viewer.currentUser.userId,
        resolved_at: nextStatus === 'resolved' ? new Date().toISOString() : null,
      })
      .eq('id', body.flagId)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ flag: data });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
