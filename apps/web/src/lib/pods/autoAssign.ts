import { supabaseAdmin } from '@/utils/supabase/admin';

export type PodTrackType = 'k12_group' | 'exam_pod' | 'adult_literacy' | 'adult_continuing';

export interface AssignedPodResult {
  id: string;
  name: string;
  track_type: PodTrackType;
  key_stage: string | null;
  exam_track: string | null;
  max_members: number;
}

const DEFAULT_POD_TITLES: Record<PodTrackType, string> = {
  k12_group: 'Discoverers Pod',
  exam_pod: 'Exam Prep Pod',
  adult_literacy: 'Foundations Circle',
  adult_continuing: 'Career & Lifelong Pod',
};

/**
 * Enrolls a learner into an active peer pod (up to max_members, e.g. 10)
 * matching their learner track, key stage, and exam track, creating a new
 * cohort automatically when existing pods are full.
 */
export async function assignLearnerToPod(params: {
  userId: string;
  fullName: string;
  trackType: PodTrackType;
  keyStage?: 'KS1' | 'KS2' | 'KS3' | 'KS4' | null;
  examTrack?: string | null;
  gradeLevelId?: string | null;
}): Promise<AssignedPodResult | null> {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey === 'dummy_key_for_build') {
    return null;
  }

  try {
    const { data: existingMemberships } = await supabaseAdmin
      .from('pod_members')
      .select('pod_id, learning_pods(id, name, track_type, key_stage, exam_track, max_members, status)')
      .eq('student_user_id', params.userId);

    if (Array.isArray(existingMemberships)) {
      for (const row of existingMemberships) {
        const pod = Array.isArray(row.learning_pods)
          ? row.learning_pods[0]
          : (row.learning_pods as (AssignedPodResult & { status?: string }) | null);
        if (pod && pod.status === 'active' && pod.track_type === params.trackType) {
          return {
            id: pod.id,
            name: pod.name,
            track_type: pod.track_type,
            key_stage: pod.key_stage ?? null,
            exam_track: pod.exam_track ?? null,
            max_members: pod.max_members ?? 10,
          };
        }
      }
    }

    let query = supabaseAdmin
      .from('learning_pods')
      .select('id, name, track_type, key_stage, exam_track, max_members, grade_level_id')
      .eq('status', 'active')
      .eq('track_type', params.trackType)
      .order('created_at', { ascending: true });

    if (params.keyStage) {
      query = query.eq('key_stage', params.keyStage);
    }
    if (params.examTrack) {
      query = query.eq('exam_track', params.examTrack);
    }

    const { data: candidates } = await query;
    const pods = Array.isArray(candidates) ? candidates : [];

    for (const pod of pods) {
      const { count } = await supabaseAdmin
        .from('pod_members')
        .select('id', { count: 'exact', head: true })
        .eq('pod_id', pod.id);

      const maxMembers = Number(pod.max_members || 10);
      if ((count ?? 0) < maxMembers) {
        const { error: joinError } = await supabaseAdmin.from('pod_members').upsert(
          {
            pod_id: pod.id,
            student_user_id: params.userId,
            team_label: pod.name,
            points_contributed: 0,
          },
          { onConflict: 'pod_id,student_user_id' }
        );
        if (!joinError) {
          return {
            id: pod.id,
            name: pod.name,
            track_type: pod.track_type as PodTrackType,
            key_stage: pod.key_stage ?? null,
            exam_track: pod.exam_track ?? null,
            max_members: maxMembers,
          };
        }
      }
    }

    const cohortNumber = pods.length + 1;
    const prefix = params.examTrack
      ? `${params.examTrack} Mastery Pod`
      : params.keyStage
      ? `${params.keyStage} ${DEFAULT_POD_TITLES[params.trackType]}`
      : DEFAULT_POD_TITLES[params.trackType];

    const newPodName = `${prefix} #${cohortNumber}`;
    const maxMembers = params.trackType === 'adult_literacy' ? 8 : 10;

    const { data: createdPod, error: createError } = await supabaseAdmin
      .from('learning_pods')
      .insert({
        name: newPodName,
        track_type: params.trackType,
        key_stage: params.keyStage ?? null,
        exam_track: params.examTrack ?? null,
        grade_level_id: params.gradeLevelId ?? null,
        max_members: maxMembers,
        created_by_user_id: params.userId,
        status: 'active',
      })
      .select('id, name, track_type, key_stage, exam_track, max_members')
      .single();

    if (createError || !createdPod) {
      console.warn('[Pods] Failed creating pod:', createError?.message);
      return null;
    }

    await supabaseAdmin.from('pod_members').upsert(
      {
        pod_id: createdPod.id,
        student_user_id: params.userId,
        team_label: createdPod.name,
        points_contributed: 0,
      },
      { onConflict: 'pod_id,student_user_id' }
    );

    return {
      id: createdPod.id,
      name: createdPod.name,
      track_type: createdPod.track_type as PodTrackType,
      key_stage: createdPod.key_stage ?? null,
      exam_track: createdPod.exam_track ?? null,
      max_members: createdPod.max_members ?? maxMembers,
    };
  } catch (err) {
    console.warn('[Pods] Auto-assign skipped safely:', err);
    return null;
  }
}
