import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { getAppViewer } from '@/lib/app-context';
import { getKeyStage } from '@/lib/school/keyStage';

const ALLOWED_GAME_IDS = new Set([
  'millionaire',
  'current-affairs',
  'do-you-know',
  'word-play',
  'scrabble',
  'chess',
  'ayo-opon',
  'jenga',
]);

export async function GET() {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (viewer.currentUser.primaryRole !== 'student') {
      return NextResponse.json({ error: 'Student role required' }, { status: 403 });
    }

    const gradeCode = viewer.currentUser.learnerProfile?.gradeLevelCode ?? 'grade_1';
    const ksInfo = getKeyStage(gradeCode);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('peer_game_rooms')
      .select('id, room_code, game_id, key_stage, host_user_id, host_name, status, created_at')
      .eq('status', 'open')
      .eq('key_stage', ksInfo.keyStage)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(12);

    if (error) {
      return NextResponse.json({ rooms: [], keyStage: ksInfo.keyStage, fallback: true });
    }

    return NextResponse.json({
      rooms: data ?? [],
      keyStage: ksInfo.keyStage,
      fallback: false,
    });
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (viewer.currentUser.primaryRole !== 'student') {
      return NextResponse.json({ error: 'Student role required' }, { status: 403 });
    }

    const body = await req.json();
    const gameId = typeof body?.gameId === 'string' ? body.gameId.trim() : '';
    const requestedCode = typeof body?.roomCode === 'string' ? body.roomCode.trim().toUpperCase() : '';

    if (!ALLOWED_GAME_IDS.has(gameId)) {
      return NextResponse.json({ error: 'Invalid gameId' }, { status: 400 });
    }

    const gradeCode = viewer.currentUser.learnerProfile?.gradeLevelCode ?? 'grade_1';
    const ksInfo = getKeyStage(gradeCode);
    const cleanCode =
      requestedCode && requestedCode.includes(ksInfo.keyStage)
        ? requestedCode
        : `EDV-${ksInfo.keyStage}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from('peer_game_rooms')
      .insert({
        room_code: cleanCode,
        game_id: gameId,
        key_stage: ksInfo.keyStage,
        host_user_id: viewer.currentUser.userId,
        host_name: (viewer.currentUser.profile.fullName || 'Student').split(' ')[0],
        status: 'open',
      })
      .select('id, room_code, game_id, key_stage, host_user_id, host_name, status, created_at')
      .single();

    if (error) {
      return NextResponse.json({ room: null, fallback: true, keyStage: ksInfo.keyStage });
    }

    return NextResponse.json({ room: data, fallback: false, keyStage: ksInfo.keyStage });
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (viewer.currentUser.primaryRole !== 'student') {
      return NextResponse.json({ error: 'Student role required' }, { status: 403 });
    }

    const body = await req.json();
    const roomId = typeof body?.roomId === 'string' ? body.roomId.trim() : '';
    if (!roomId) {
      return NextResponse.json({ error: 'roomId is required' }, { status: 400 });
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from('peer_game_rooms')
      .update({ status: 'closed' })
      .eq('id', roomId)
      .eq('host_user_id', viewer.currentUser.userId);

    if (error) {
      return NextResponse.json({ ok: false, fallback: true });
    }

    return NextResponse.json({ ok: true, fallback: false });
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
}
