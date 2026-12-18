import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(request: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (viewer.currentUser.primaryRole !== 'super_admin') {
      return NextResponse.json(
        { error: 'Only a Superadmin can give final approval to remove or delete a child record.' },
        { status: 403 },
      );
    }

    const body = (await request.json().catch(() => null)) as {
      requestId?: string;
      action?: 'approve' | 'reject';
      note?: string;
    } | null;

    const requestId = body?.requestId?.trim();
    const action = body?.action;
    const note = (body?.note || '').trim();

    if (!requestId || (action !== 'approve' && action !== 'reject')) {
      return NextResponse.json({ error: 'Invalid requestId or action.' }, { status: 400 });
    }

    const { data: eventRow, error: fetchError } = await supabaseAdmin
      .from('learning_activity_events')
      .select('id, actor_user_id, payload')
      .eq('id', requestId)
      .eq('event_type', 'child_deletion_request')
      .maybeSingle();

    if (fetchError || !eventRow) {
      return NextResponse.json({ error: 'Deletion request not found.' }, { status: 404 });
    }

    const payload = (eventRow.payload ?? {}) as Record<string, unknown>;
    if (payload.status !== 'pending') {
      return NextResponse.json({ error: 'This request has already been processed.' }, { status: 409 });
    }

    const studentUserId = String(payload.student_user_id || '');
    const parentUserId = String(payload.parent_user_id || eventRow.actor_user_id || '');
    const studentName = String(payload.student_name || 'Learner');
    const now = new Date().toISOString();

    if (action === 'reject') {
      await supabaseAdmin
        .from('learning_activity_events')
        .update({
          payload: {
            ...payload,
            status: 'rejected',
            reviewed_by: viewer.currentUser.userId,
            reviewed_at: now,
            review_note: note || 'Declined by Superadmin.',
          },
        })
        .eq('id', requestId);

      if (parentUserId) {
        await supabaseAdmin.from('notifications').insert({
          recipient_user_id: parentUserId,
          type: 'child_deletion_reviewed',
          title: `Removal Request Declined: ${studentName}`,
          body: note || `Superadmin declined the request to remove ${studentName}.`,
          payload: { action_url: '/dash/parent/children' },
          status: 'unread',
        });
      }

      return NextResponse.json({
        success: true,
        status: 'rejected',
        message: `Removal request for ${studentName} rejected.`,
      });
    }

    // Approve: first remove the parent-student link cleanly
    await supabaseAdmin
      .from('parent_student_links')
      .delete()
      .eq('parent_user_id', parentUserId)
      .eq('student_user_id', studentUserId);

    // Check if any active guardian links remain and verify safety before deleting student user account
    let deletedAccount = false;
    if (studentUserId && studentUserId !== parentUserId) {
      const [{ data: remainingLinks }, { data: rolesData }] = await Promise.all([
        supabaseAdmin
          .from('parent_student_links')
          .select('id')
          .eq('student_user_id', studentUserId)
          .eq('is_active', true),
        supabaseAdmin
          .from('user_roles')
          .select('role')
          .eq('user_id', studentUserId),
      ]);

      const roles = (rolesData || []).map((r) => String(r.role).toLowerCase());
      const isPureStudent = roles.every((r) => r === 'student');

      if ((!remainingLinks || remainingLinks.length === 0) && isPureStudent) {
        await supabaseAdmin.from('class_enrollments').delete().eq('student_user_id', studentUserId);
        await supabaseAdmin.from('student_profiles').delete().eq('user_id', studentUserId);
        await supabaseAdmin.from('user_roles').delete().eq('user_id', studentUserId);
        await supabaseAdmin.from('profiles').delete().eq('id', studentUserId);
        const { error: delAuthErr } = await supabaseAdmin.auth.admin.deleteUser(studentUserId);
        deletedAccount = !delAuthErr;
      }
    }

    await supabaseAdmin
      .from('learning_activity_events')
      .update({
        payload: {
          ...payload,
          status: 'approved',
          deleted_account: deletedAccount,
          reviewed_by: viewer.currentUser.userId,
          reviewed_at: now,
          review_note: note || 'Approved & executed by Superadmin.',
        },
      })
      .eq('id', requestId);

    if (parentUserId) {
      await supabaseAdmin.from('notifications').insert({
        recipient_user_id: parentUserId,
        type: 'child_deletion_reviewed',
        title: `Child Removed: ${studentName}`,
        body: `Superadmin approved your request and removed ${studentName} from your linked learners.`,
        payload: { action_url: '/dash/parent/children' },
        status: 'unread',
      });
    }

    return NextResponse.json({
      success: true,
      status: 'approved',
      deletedAccount,
      message: `Approved removal for ${studentName}${deletedAccount ? ' and permanently deleted the student profile.' : ' (unlinked from parent account).' }`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to process deletion approval.' },
      { status: 500 },
    );
  }
}
