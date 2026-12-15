import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { contentId, title } = body;

    if (!contentId && !title) {
      return NextResponse.json({ error: 'Missing contentId or title parameter' }, { status: 400 });
    }

    const idStr = typeof contentId === 'string' ? contentId.trim() : '';
    if (idStr && UUID_REGEX.test(idStr)) {
      await Promise.all([
        supabaseAdmin.from('ai_generated_content').delete().eq('id', idStr),
        supabaseAdmin.from('quizzes').delete().eq('id', idStr),
        supabaseAdmin.from('assignments').delete().eq('id', idStr),
        supabaseAdmin.from('learning_activity_events').delete().eq('id', idStr),
      ]);
    } else if (idStr) {
      // Match non-UUID curriculum official_note_id safely inside content_json
      await supabaseAdmin
        .from('ai_generated_content')
        .delete()
        .contains('content_json', { official_note_id: idStr });
    } else if (typeof title === 'string' && title.trim()) {
      await supabaseAdmin
        .from('ai_generated_content')
        .delete()
        .eq('title', title.trim())
        .eq('generated_by_user_id', user.id);
    }

    return NextResponse.json({ success: true, message: 'Content removed cleanly.' });
  } catch (err) {
    console.error('[DELETE CONTENT API ERROR]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 },
    );
  }
}
