import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(request: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const role = viewer.currentUser.primaryRole;
  if (role !== 'parent' && role !== 'admin' && role !== 'super_admin') {
    return NextResponse.json({ error: 'Only verified guardians may manage child login credentials.' }, { status: 403 });
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey === 'dummy_key_for_build') {
    return NextResponse.json(
      { error: 'Credential service is unavailable on this server.' },
      { status: 503 }
    );
  }

  let body: { studentId?: string; newPassword?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const studentId = String(body.studentId ?? '').trim();
  const newPassword = String(body.newPassword ?? '');

  if (!studentId) {
    return NextResponse.json({ error: 'Child account ID is required.' }, { status: 400 });
  }
  if (newPassword.length < 6 || newPassword.length > 72) {
    return NextResponse.json(
      { error: 'Child password must be between 6 and 72 characters.' },
      { status: 400 }
    );
  }

  // Strictly verify parent_student_links unless super/admin
  if (role === 'parent') {
    const { data: linkRow } = await supabaseAdmin
      .from('parent_student_links')
      .select('id')
      .eq('parent_user_id', viewer.currentUser.userId)
      .eq('student_user_id', studentId)
      .eq('is_active', true)
      .maybeSingle();

    if (!linkRow) {
      return NextResponse.json(
        { error: 'You do not have active guardian authorization for this child.' },
        { status: 403 }
      );
    }
  }

  const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(studentId, {
    password: newPassword,
    email_confirm: true,
  });

  if (updateErr) {
    return NextResponse.json(
      { error: updateErr.message || 'Could not update child password right now.' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: 'Child password saved. Share the Email, Security Pass Code, and new Password with your child to sign in.',
  });
}
