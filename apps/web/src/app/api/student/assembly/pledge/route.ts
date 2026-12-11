import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { requireAppViewer } from '@/lib/app-context';

function getCurrentIsoWeekKey(): string {
  const now = new Date();
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export async function GET() {
  try {
    const viewer = await requireAppViewer();
    if (viewer.currentUser.primaryRole !== 'student') {
      return NextResponse.json({ error: 'Student role required' }, { status: 403 });
    }

    const weekKey = getCurrentIsoWeekKey();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('assembly_pledges')
      .select('topic_id')
      .eq('student_user_id', viewer.currentUser.userId)
      .eq('week_key', weekKey);

    if (error) {
      return NextResponse.json({ weekKey, completedIds: [], fallback: true });
    }

    return NextResponse.json({
      weekKey,
      completedIds: (data ?? []).map((row) => String(row.topic_id)),
      fallback: false,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to load assembly pledges' }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const viewer = await requireAppViewer();
    if (viewer.currentUser.primaryRole !== 'student') {
      return NextResponse.json({ error: 'Student role required' }, { status: 403 });
    }

    const body = await req.json();
    const topicId = typeof body?.topicId === 'string' ? body.topicId.trim() : '';
    const active = Boolean(body?.active);
    if (!topicId) {
      return NextResponse.json({ error: 'topicId is required' }, { status: 400 });
    }

    const weekKey = getCurrentIsoWeekKey();
    const supabase = await createClient();

    if (active) {
      const { error } = await supabase.from('assembly_pledges').upsert(
        {
          student_user_id: viewer.currentUser.userId,
          topic_id: topicId,
          week_key: weekKey,
        },
        { onConflict: 'student_user_id,topic_id,week_key' },
      );
      if (error) {
        return NextResponse.json({ ok: false, fallback: true, weekKey });
      }
    } else {
      const { error } = await supabase
        .from('assembly_pledges')
        .delete()
        .eq('student_user_id', viewer.currentUser.userId)
        .eq('topic_id', topicId)
        .eq('week_key', weekKey);
      if (error) {
        return NextResponse.json({ ok: false, fallback: true, weekKey });
      }
    }

    return NextResponse.json({ ok: true, fallback: false, weekKey });
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
}
