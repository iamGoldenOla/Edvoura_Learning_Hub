import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const ids = Array.isArray(body?.ids)
      ? body.ids.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];

    if (ids.length > 0) {
      await supabaseAdmin
        .from('notifications')
        .update({ status: 'read' })
        .in('id', ids)
        .eq('recipient_user_id', user.id);
    } else {
      await supabaseAdmin
        .from('notifications')
        .update({ status: 'read' })
        .eq('recipient_user_id', user.id)
        .eq('status', 'unread');
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to mark notifications read.' },
      { status: 500 },
    );
  }
}
