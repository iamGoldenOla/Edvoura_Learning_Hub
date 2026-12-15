import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { assignLearnerToPod, type PodTrackType } from '@/lib/pods/autoAssign';
import { getKeyStage } from '@/lib/school/keyStage';

export async function GET() {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = viewer.currentUser.userId;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey === 'dummy_key_for_build') {
    return NextResponse.json({
      activePod: null,
      members: [],
      leaderboard: [],
      skillPoints: 50,
      dailyStreak: 1,
    });
  }

  try {
    const [{ data: studentProfile }, { data: memberships }] = await Promise.all([
      supabaseAdmin
        .from('student_profiles')
        .select('learner_track, skill_points, daily_streak, avatar_config, grade_levels(code)')
        .eq('user_id', userId)
        .maybeSingle(),
      supabaseAdmin
        .from('pod_members')
        .select('pod_id, points_contributed, learning_pods(id, name, track_type, key_stage, exam_track, max_members, status)')
        .eq('student_user_id', userId)
        .limit(1),
    ]);

    const firstMembership = memberships?.[0];
    const joinedPod = firstMembership
      ? Array.isArray(firstMembership.learning_pods)
        ? firstMembership.learning_pods[0]
        : (firstMembership.learning_pods as {
            id: string;
            name: string;
            track_type: string;
            key_stage: string | null;
            exam_track: string | null;
            max_members: number;
            status: string;
          } | null)
      : null;

    let members: Array<{
      userId: string;
      fullName: string;
      pointsContributed: number;
      avatarConfig: { shirtColor?: string; hairColor?: string; style?: string } | null;
    }> = [];

    if (joinedPod) {
      const { data: podMemberRows } = await supabaseAdmin
        .from('pod_members')
        .select('student_user_id, points_contributed')
        .eq('pod_id', joinedPod.id)
        .order('points_contributed', { ascending: false })
        .limit(10);

      const memberIds = (podMemberRows ?? []).map((m) => m.student_user_id);
      const [{ data: profileRows }, { data: avatarRows }] = memberIds.length
        ? await Promise.all([
            supabaseAdmin.from('profiles').select('id, full_name').in('id', memberIds),
            supabaseAdmin.from('student_profiles').select('user_id, avatar_config').in('user_id', memberIds),
          ])
        : [{ data: [] }, { data: [] }];

      const nameMap = new Map((profileRows ?? []).map((p) => [p.id, p.full_name || 'Learner']));
      const avatarMap = new Map(
        (avatarRows ?? []).map((s) => [s.user_id, (s.avatar_config as { shirtColor?: string; hairColor?: string; style?: string } | null) ?? null])
      );

      members = (podMemberRows ?? []).map((row) => {
        const rawName = String(nameMap.get(row.student_user_id) || 'Learner');
        const safeFirstName = rawName.trim().split(' ')[0] || 'Learner';
        return {
          userId: row.student_user_id,
          fullName: row.student_user_id === userId ? safeFirstName : safeFirstName,
          pointsContributed: Number(row.points_contributed ?? 0),
          avatarConfig: avatarMap.get(row.student_user_id) ?? null,
        };
      });
    }

    const viewerGradeCode = viewer.currentUser.learnerProfile?.gradeLevelCode ?? null;
    const viewerKeyStage = viewerGradeCode ? getKeyStage(viewerGradeCode).keyStage : null;

    let podsQuery = supabaseAdmin
      .from('learning_pods')
      .select('id, name, pod_members(points_contributed)')
      .eq('status', 'active')
      .limit(8);

    if (viewerKeyStage) {
      podsQuery = podsQuery.eq('key_stage', viewerKeyStage);
    }

    const { data: allPods } = await podsQuery;

    const leaderboard = (allPods ?? [])
      .map((pod) => {
        const list = Array.isArray(pod.pod_members) ? pod.pod_members : [];
        const totalPoints = list.reduce(
          (sum, row) => sum + Number((row as { points_contributed?: number }).points_contributed ?? 0),
          0
        );
        return {
          podId: pod.id,
          podName: pod.name,
          totalPoints,
          memberCount: list.length,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .slice(0, 5);

    return NextResponse.json({
      activePod: joinedPod
        ? {
            id: joinedPod.id,
            name: joinedPod.name,
            trackType: joinedPod.track_type,
            keyStage: joinedPod.key_stage ?? null,
            examTrack: joinedPod.exam_track ?? null,
            memberCount: members.length || 1,
            maxMembers: joinedPod.max_members ?? 10,
          }
        : null,
      members,
      leaderboard,
      skillPoints: Number(studentProfile?.skill_points ?? 50),
      dailyStreak: Number(studentProfile?.daily_streak ?? 1),
    });
  } catch (err) {
    console.error('[GET /api/student/pods] Error:', err);
    return NextResponse.json({ error: 'Unable to load pod data.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { trackType?: PodTrackType; examTrack?: string | null } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const gradeCode = viewer.currentUser.learnerProfile?.gradeLevelCode ?? 'grade_5';
  const keyStage = getKeyStage(gradeCode).keyStage;
  const fullName = viewer.currentUser.profile?.fullName || 'Learner';
  const trackType: PodTrackType = body.trackType ?? 'k12_group';

  const pod = await assignLearnerToPod({
    userId: viewer.currentUser.userId,
    fullName,
    trackType,
    keyStage,
    examTrack: body.examTrack ?? null,
    gradeLevelId: null,
  });

  if (!pod) {
    return NextResponse.json({ error: 'Unable to join pod right now.' }, { status: 503 });
  }

  return NextResponse.json({ ok: true, pod });
}

export async function PATCH(request: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey === 'dummy_key_for_build') {
    return NextResponse.json({ ok: true, persisted: false });
  }

  let body: {
    deltaSp?: number;
    avatarConfig?: { shirtColor?: string; hairColor?: string; style?: string };
  } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }

  const userId = viewer.currentUser.userId;
  const deltaSp = Number.isFinite(body.deltaSp)
    ? Math.max(0, Math.min(100, Math.round(Number(body.deltaSp))))
    : 0;

  try {
    const { data: current } = await supabaseAdmin
      .from('student_profiles')
      .select('skill_points, daily_streak, last_active_on')
      .eq('user_id', userId)
      .maybeSingle();

    const currentSp = Number(current?.skill_points ?? 50);
    const nextSp = currentSp + deltaSp;
    const today = new Date().toISOString().slice(0, 10);
    const streak =
      current?.last_active_on === today
        ? Number(current?.daily_streak ?? 1)
        : Number(current?.daily_streak ?? 0) + 1;

    const updates: Record<string, unknown> = {
      skill_points: nextSp,
      daily_streak: Math.max(1, streak),
      last_active_on: today,
    };

    if (body.avatarConfig && typeof body.avatarConfig === 'object') {
      updates.avatar_config = {
        shirtColor: String(body.avatarConfig.shirtColor ?? '#F5C518').slice(0, 24),
        hairColor: String(body.avatarConfig.hairColor ?? '#1E293B').slice(0, 24),
        style: String(body.avatarConfig.style ?? 'classic').slice(0, 24),
      };
    }

    await supabaseAdmin.from('student_profiles').update(updates).eq('user_id', userId);

    if (deltaSp > 0) {
      const { data: myPod } = await supabaseAdmin
        .from('pod_members')
        .select('id, points_contributed')
        .eq('student_user_id', userId)
        .limit(1)
        .maybeSingle();

      if (myPod) {
        await supabaseAdmin
          .from('pod_members')
          .update({ points_contributed: Number(myPod.points_contributed ?? 0) + deltaSp })
          .eq('id', myPod.id);
      }
    }

    return NextResponse.json({ ok: true, skillPoints: nextSp, dailyStreak: Math.max(1, streak) });
  } catch (err) {
    console.error('[PATCH /api/student/pods] Error:', err);
    return NextResponse.json({ error: 'Unable to update student progress.' }, { status: 500 });
  }
}
