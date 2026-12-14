import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const guardianId = typeof body?.guardianId === 'string' ? body.guardianId.trim() : user.id;
    const studentId = typeof body?.studentId === 'string' ? body.studentId.trim() : '';
    const relationship = typeof body?.relationship === 'string' && body.relationship.trim()
      ? body.relationship.trim()
      : 'guardian';

    if (!studentId) {
      return NextResponse.json({ error: 'Missing required parameter: studentId' }, { status: 400 });
    }

    if (guardianId !== user.id) {
      return NextResponse.json({ error: 'Forbidden: guardianId must match signed-in parent' }, { status: 403 });
    }

    const { data: studentProfile } = await supabaseAdmin
      .from('student_profiles')
      .select('user_id')
      .eq('user_id', studentId)
      .maybeSingle();

    if (!studentProfile) {
      return NextResponse.json({ error: 'Student account not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const { data: link, error } = await supabaseAdmin
      .from('parent_student_links')
      .upsert(
        {
          parent_user_id: user.id,
          student_user_id: studentId,
          relationship,
          is_primary_guardian: true,
          can_view_billing: true,
          can_view_progress: true,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
        { onConflict: 'parent_user_id,student_user_id' },
      )
      .select('*')
      .single();

    if (error) {
      console.error('[GUARDIAN LINK VERIFY ERROR]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Guardian link verified successfully.',
      link,
    });
  } catch (err) {
    console.error('[GUARDIAN LINK VERIFY API ERROR]', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 });
  }
}
