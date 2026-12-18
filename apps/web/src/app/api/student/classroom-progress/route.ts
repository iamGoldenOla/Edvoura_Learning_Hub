import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

const EVENT_TYPE = 'virtual_classroom_progress';

export type ClassroomProgressRecord = {
  topicKey: string;
  completedStops: Record<string, boolean>;
  awardedStops: Record<string, boolean>;
  notesDraft: string;
  lastQuizPercent: number | null;
  updatedAt: string;
};

function normalizeTopicKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'default_topic';
}

export async function GET(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawTopic = req.nextUrl.searchParams.get('topic') || 'default_topic';
  const topicKey = normalizeTopicKey(rawTopic);

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey === 'dummy_key_for_build') {
    return NextResponse.json({ progress: null });
  }

  const { data: rows } = await supabaseAdmin
    .from('learning_activity_events')
    .select('id, payload, created_at')
    .eq('event_type', EVENT_TYPE)
    .eq('actor_user_id', viewer.currentUser.userId)
    .order('created_at', { ascending: false })
    .limit(30);

  const match = (rows ?? []).find((r) => {
    const p = (r.payload ?? {}) as Record<string, unknown>;
    return p.topicKey === topicKey;
  });

  if (!match) {
    return NextResponse.json({ progress: null });
  }

  const p = (match.payload ?? {}) as Record<string, unknown>;
  return NextResponse.json({
    progress: {
      topicKey,
      completedStops: (p.completedStops as Record<string, boolean>) ?? {},
      awardedStops: (p.awardedStops as Record<string, boolean>) ?? {},
      notesDraft: typeof p.notesDraft === 'string' ? p.notesDraft : '',
      lastQuizPercent: typeof p.lastQuizPercent === 'number' ? p.lastQuizPercent : null,
      updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : match.created_at,
    } satisfies ClassroomProgressRecord,
  });
}

export async function POST(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey === 'dummy_key_for_build') {
    return NextResponse.json({ ok: true, persisted: false });
  }

  const body = (await req.json().catch(() => ({}))) as {
    topic?: string;
    completedStops?: Record<string, boolean>;
    awardedStops?: Record<string, boolean>;
    notesDraft?: string;
    lastQuizPercent?: number | null;
  };

  const topicKey = normalizeTopicKey(body.topic || 'default_topic');
  const updatedAt = new Date().toISOString();

  const { data: rows } = await supabaseAdmin
    .from('learning_activity_events')
    .select('id, payload')
    .eq('event_type', EVENT_TYPE)
    .eq('actor_user_id', viewer.currentUser.userId)
    .order('created_at', { ascending: false })
    .limit(30);

  const existing = (rows ?? []).find((r) => {
    const p = (r.payload ?? {}) as Record<string, unknown>;
    return p.topicKey === topicKey;
  });

  const existingPayload = ((existing?.payload ?? {}) as Record<string, unknown>);
  const mergedPayload: ClassroomProgressRecord = {
    topicKey,
    completedStops: {
      ...((existingPayload.completedStops as Record<string, boolean>) ?? {}),
      ...(body.completedStops ?? {}),
    },
    awardedStops: {
      ...((existingPayload.awardedStops as Record<string, boolean>) ?? {}),
      ...(body.awardedStops ?? {}),
    },
    notesDraft:
      typeof body.notesDraft === 'string'
        ? body.notesDraft.slice(0, 8000)
        : typeof existingPayload.notesDraft === 'string'
        ? existingPayload.notesDraft
        : '',
    lastQuizPercent:
      typeof body.lastQuizPercent === 'number'
        ? body.lastQuizPercent
        : typeof existingPayload.lastQuizPercent === 'number'
        ? existingPayload.lastQuizPercent
        : null,
    updatedAt,
  };

  if (existing?.id) {
    await supabaseAdmin
      .from('learning_activity_events')
      .update({ payload: mergedPayload })
      .eq('id', existing.id)
      .eq('actor_user_id', viewer.currentUser.userId);
  } else {
    await supabaseAdmin.from('learning_activity_events').insert({
      event_type: EVENT_TYPE,
      actor_user_id: viewer.currentUser.userId,
      payload: mergedPayload,
    });
  }

  return NextResponse.json({ ok: true, persisted: true, progress: mergedPayload });
}
