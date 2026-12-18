import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(request: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (viewer.currentUser.primaryRole !== 'parent') {
      return NextResponse.json({ error: 'Only parents can submit child removal requests.' }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as {
      studentUserId?: string;
      reason?: string;
    } | null;

    const studentUserId = body?.studentUserId?.trim();
    const reason = (body?.reason || '').trim();
    if (!studentUserId) {
      return NextResponse.json({ error: 'Missing studentUserId.' }, { status: 400 });
    }

    const parentUserId = viewer.currentUser.userId;
    const { data: linkRow } = await supabaseAdmin
      .from('parent_student_links')
      .select('id')
      .eq('parent_user_id', parentUserId)
      .eq('student_user_id', studentUserId)
      .eq('is_active', true)
      .maybeSingle();

    if (!linkRow) {
      return NextResponse.json({ error: 'Linked child record not found.' }, { status: 404 });
    }

    const { data: existingEvents } = await supabaseAdmin
      .from('learning_activity_events')
      .select('id, payload')
      .eq('event_type', 'child_deletion_request')
      .eq('actor_user_id', parentUserId)
      .order('created_at', { ascending: false })
      .limit(40);

    const alreadyPending = (existingEvents || []).some((ev) => {
      const p = (ev.payload ?? {}) as Record<string, unknown>;
      return p.student_user_id === studentUserId && p.status === 'pending';
    });

    if (alreadyPending) {
      return NextResponse.json({
        success: true,
        alreadyPending: true,
        message: 'A removal request for this child is already awaiting Superadmin approval.',
      });
    }

    const [{ data: childProfile }, { data: stProfile }] = await Promise.all([
      supabaseAdmin
        .from('profiles')
        .select('full_name, email')
        .eq('id', studentUserId)
        .maybeSingle(),
      supabaseAdmin
        .from('student_profiles')
        .select('grade_level:grade_levels(display_name)')
        .eq('user_id', studentUserId)
        .maybeSingle(),
    ]);

    const gradeObj = Array.isArray(stProfile?.grade_level)
      ? stProfile?.grade_level[0]
      : stProfile?.grade_level;
    const gradeLevelName = String((gradeObj as { display_name?: string } | null)?.display_name || 'Student');
    const studentName = childProfile?.full_name || childProfile?.email || 'Linked Learner';
    const studentEmail = childProfile?.email || '';
    const parentName = viewer.currentUser.profile?.fullName || viewer.currentUser.email;
    const now = new Date().toISOString();

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from('learning_activity_events')
      .insert({
        event_type: 'child_deletion_request',
        actor_user_id: parentUserId,
        payload: {
          student_user_id: studentUserId,
          student_name: studentName,
          student_email: studentEmail,
          grade_level_name: gradeLevelName,
          parent_user_id: parentUserId,
          parent_name: parentName,
          parent_email: viewer.currentUser.email,
          reason: reason || 'Parent requested child removal from class/family profile.',
          status: 'pending',
          requested_at: now,
        },
      })
      .select('id')
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    // Notify all Super Admins for final review & approval
    const { data: superAdminRoles } = await supabaseAdmin
      .from('user_roles')
      .select('user_id')
      .eq('role', 'super_admin');

    const superAdminIds = Array.from(
      new Set((superAdminRoles || []).map((r) => r.user_id).filter(Boolean)),
    );

    if (superAdminIds.length > 0) {
      await supabaseAdmin.from('notifications').insert(
        superAdminIds.map((rid) => ({
          recipient_user_id: rid,
          type: 'child_deletion_request',
          title: `Child Removal Request: ${studentName}`,
          body: `${parentName} requested removal of ${studentName} (${gradeLevelName}). Superadmin final approval required.`,
          payload: { action_url: '/dash/admin/users', request_id: inserted?.id ?? null },
          status: 'unread',
        })),
      );
    }

    return NextResponse.json({
      success: true,
      requestId: inserted?.id ?? null,
      message: `Removal request for ${studentName} sent to Superadmin for final approval.`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to submit deletion request.' },
      { status: 500 },
    );
  }
}
