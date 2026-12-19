import { NextRequest, NextResponse } from 'next/server';
import { isApprovedTutorOrAdmin, requireApiViewer } from '@/lib/auth/guards';
import { isEdinaFeatureEnabled } from '@/lib/edina/featureFlags';
import { checkSpaceSeparation, resolveAuthoritativeLearnerSpace } from '@/lib/edina/spaceGuard';
import { enforceOwnershipRouting } from '@/lib/edina/safety';
import { runEdinaServerTurn } from '@/lib/edina/aiAdapter';
import {
  canTriggerEddyTurn,
  generateEducatorDraftEddyQuestions,
  runOrchestratedPodcastTurn,
  type ApprovedEddyQuestion,
  type PodcastTurnRecord,
} from '@/lib/edina/podcastOrchestrator';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function GET(req: NextRequest) {
  if (!isEdinaFeatureEnabled('EDDY_LIVE_PODCAST')) {
    return NextResponse.json({ error: 'Live Podcast Class is disabled.' }, { status: 404 });
  }
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;

  const resolved = await resolveAuthoritativeLearnerSpace(auth.viewer);
  const spaceCheck = checkSpaceSeparation({
    resolved,
    requestedSpace: req.nextUrl.searchParams.get('space'),
    role: auth.viewer.currentUser.primaryRole,
  });
  if (!spaceCheck.allowed) {
    return NextResponse.json({ error: spaceCheck.reason, code: spaceCheck.code }, { status: 403 });
  }

  const isStaff = await isApprovedTutorOrAdmin(auth.viewer);

  try {
    let podQuery = supabaseAdmin
      .from('podcast_sessions')
      .select('id, space, cohort_type, subject, topic, status, turns, replay_available, created_at')
      .order('created_at', { ascending: false })
      .limit(20);

    if (!isStaff) {
      podQuery = podQuery.eq('cohort_type', spaceCheck.cohortType);
    }

    let planQuery = supabaseAdmin
      .from('lesson_plans')
      .select('id, space, grade_level_code, subject, topic, title, eddy_questions, educator_approved, status, created_at')
      .order('created_at', { ascending: false })
      .limit(25);

    if (!isStaff) {
      planQuery = planQuery.eq('educator_approved', true).eq('status', 'published');
    }

    const [{ data: sessions }, { data: plans }] = await Promise.all([podQuery, planQuery]);

    return NextResponse.json({
      resolved,
      cohortType: spaceCheck.cohortType,
      sessions: sessions ?? [],
      lessonPlans: plans ?? [],
    });
  } catch {
    return NextResponse.json({
      resolved,
      cohortType: spaceCheck.cohortType,
      sessions: [],
      lessonPlans: [],
    });
  }
}

export async function POST(req: NextRequest) {
  if (!isEdinaFeatureEnabled('EDDY_LIVE_PODCAST')) {
    return NextResponse.json({ error: 'Live Podcast Class is disabled.' }, { status: 404 });
  }
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;

  const resolved = await resolveAuthoritativeLearnerSpace(auth.viewer);
  const body = (await req.json().catch(() => ({}))) as {
    action?:
      | 'start_podcast'
      | 'next_eddy_turn'
      | 'learner_question'
      | 'complete_podcast'
      | 'draft_eddy_questions'
      | 'approve_lesson_plan';
    podcastSessionId?: string;
    lessonPlanId?: string;
    requestedSpace?: string;
    subject?: string;
    topic?: string;
    taughtSummary?: string;
    message?: string;
    intendedRecipient?: string;
    turns?: PodcastTurnRecord[];
    eddyQuestions?: ApprovedEddyQuestion[];
  };

  const spaceCheck = checkSpaceSeparation({
    resolved,
    requestedSpace: body.requestedSpace,
    role: auth.viewer.currentUser.primaryRole,
  });
  if (!spaceCheck.allowed) {
    return NextResponse.json(
      { error: spaceCheck.reason, code: spaceCheck.code },
      { status: 403 },
    );
  }

  const subject = (body.subject || 'Mathematics').trim();
  const topic = (body.topic || `${subject} Core Concept`).trim();
  const userId = auth.viewer.currentUser.userId;
  const firstName = auth.viewer.currentUser.profile.fullName?.split(' ')[0] || null;

  // Educator-only actions: drafting Eddy questions (unapproved) & approving lesson plans
  if (body.action === 'draft_eddy_questions') {
    const isStaff = await isApprovedTutorOrAdmin(auth.viewer);
    if (!isStaff) {
      return NextResponse.json({ error: 'Approved tutor or admin access required.' }, { status: 403 });
    }
    const questions = await generateEducatorDraftEddyQuestions({
      space: spaceCheck.effectiveSpace,
      subject,
      topic,
      taughtSummary: body.taughtSummary || `${subject}: ${topic}`,
    });

    const { data: savedPlan, error } = await supabaseAdmin
      .from('lesson_plans')
      .insert({
        space: spaceCheck.effectiveSpace,
        grade_level_code: resolved.gradeLevelCode,
        subject,
        topic,
        title: `${subject} · ${topic} (Podcast Lesson Plan)`,
        eddy_questions: questions,
        educator_approved: false, // Must be reviewed before live use
        created_by: userId,
        status: 'pending_review',
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ lessonPlan: savedPlan, educatorApproved: false });
  }

  if (body.action === 'approve_lesson_plan') {
    const isStaff = await isApprovedTutorOrAdmin(auth.viewer);
    if (!isStaff) {
      return NextResponse.json({ error: 'Approved tutor or admin access required.' }, { status: 403 });
    }
    if (!body.lessonPlanId) {
      return NextResponse.json({ error: 'Missing lessonPlanId' }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {
      educator_approved: true,
      status: 'published',
      approved_by: userId,
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (Array.isArray(body.eddyQuestions)) {
      updatePayload.eddy_questions = body.eddyQuestions;
    }

    const { data: updated, error } = await supabaseAdmin
      .from('lesson_plans')
      .update(updatePayload)
      .eq('id', body.lessonPlanId)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ lessonPlan: updated });
  }

  // 1. Start Live Podcast Session (strict cohort separation + approved Eddy questions only)
  if (body.action === 'start_podcast') {
    const openingResp = await runEdinaServerTurn({
      userId,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      countryCode: resolved.countryCode,
      gradeLevel: resolved.gradeLevelName,
      subject,
      mode: 'virtual_class',
      learnerName: firstName,
      curriculumContext: `Opening of a Live Podcast Class (${spaceCheck.effectiveSpace}, ${spaceCheck.cohortType} cohort) on "${topic}" in ${subject}.`,
      userMessage: `Open the live podcast class on "${topic}" in 2–3 clear, welcoming sentences (disclosing you are Tutor Edina, an AI tutor, and welcoming Eddy as our curious thinker in the room). End by introducing the core idea.`,
      temperature: 0.45,
    });

    const openingTurn: PodcastTurnRecord = {
      id: `edina-open-${Date.now()}`,
      speaker: 'edina',
      name: 'Tutor Edina',
      text:
        openingResp.text ||
        `Welcome to our Live Podcast Class! I'm Tutor Edina, your AI tutor, joined by Eddy—our curious mind in the room. Today we are unpacking ${topic} in ${subject} step by step.`,
      createdAt: new Date().toISOString(),
    };

    let approvedLessonPlanId: string | null = null;
    try {
      const { data: approvedPlan } = await supabaseAdmin
        .from('lesson_plans')
        .select('id')
        .eq('space', spaceCheck.effectiveSpace)
        .eq('educator_approved', true)
        .eq('status', 'published')
        .ilike('subject', `%${subject}%`)
        .ilike('topic', `%${topic}%`)
        .limit(1)
        .maybeSingle();

      approvedLessonPlanId = approvedPlan?.id ?? null;

      const { data: podRow } = await supabaseAdmin
        .from('podcast_sessions')
        .insert({
          lesson_plan_id: approvedLessonPlanId,
          space: spaceCheck.effectiveSpace,
          cohort_type: spaceCheck.cohortType,
          grade_level_code: resolved.gradeLevelCode,
          subject,
          topic,
          status: 'live',
          turns: [openingTurn],
          replay_available: false,
          created_by: userId,
          started_at: new Date().toISOString(),
        })
        .select('id')
        .single();

      return NextResponse.json({
        podcastSessionId: podRow?.id ?? null,
        space: spaceCheck.effectiveSpace,
        cohortType: spaceCheck.cohortType,
        turns: [openingTurn],
      });
    } catch {
      return NextResponse.json({
        podcastSessionId: null,
        space: spaceCheck.effectiveSpace,
        cohortType: spaceCheck.cohortType,
        turns: [openingTurn],
      });
    }
  }

  // 2. Orchestrator-only Eddy -> Edina Turn (enforces cohort check + pacing + approved questions)
  if (body.action === 'next_eddy_turn') {
    let turns: PodcastTurnRecord[] = Array.isArray(body.turns) ? body.turns : [];
    let approvedQuestions: ApprovedEddyQuestion[] = [];
    let effectiveSubject = subject;
    let effectiveTopic = topic;

    if (body.podcastSessionId) {
      const { data: pod } = await supabaseAdmin
        .from('podcast_sessions')
        .select('id, space, cohort_type, subject, topic, turns, lesson_plan_id')
        .eq('id', body.podcastSessionId)
        .maybeSingle();

      if (pod) {
        if (
          auth.viewer.currentUser.primaryRole === 'student' &&
          pod.cohort_type !== spaceCheck.cohortType
        ) {
          return NextResponse.json(
            {
              error: 'Age/cohort separation prevents joining a session from another cohort.',
              code: 'AGE_SEPARATION_VIOLATION',
            },
            { status: 403 },
          );
        }
        effectiveSubject = pod.subject;
        effectiveTopic = pod.topic;
        if (Array.isArray(pod.turns) && pod.turns.length > 0) {
          turns = pod.turns as PodcastTurnRecord[];
        }
        if (pod.lesson_plan_id) {
          const { data: plan } = await supabaseAdmin
            .from('lesson_plans')
            .select('eddy_questions, educator_approved, status')
            .eq('id', pod.lesson_plan_id)
            .maybeSingle();
          if (plan?.educator_approved === true && plan?.status === 'published' && Array.isArray(plan.eddy_questions)) {
            approvedQuestions = plan.eddy_questions as ApprovedEddyQuestion[];
          }
        }
      }
    }

    const pacing = canTriggerEddyTurn(turns, 20);
    if (!pacing.allowed) {
      return NextResponse.json({ error: pacing.reason, pacingBlocked: true }, { status: 429 });
    }

    const result = await runOrchestratedPodcastTurn({
      userIdForQuota: userId,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      cohortType: spaceCheck.cohortType,
      countryCode: resolved.countryCode,
      gradeLevelName: resolved.gradeLevelName,
      subject: effectiveSubject,
      topic: effectiveTopic,
      existingTurns: turns,
      approvedLessonQuestions: approvedQuestions,
    });

    const updatedTurns = [...turns, result.eddyTurn, result.edinaTurn];
    if (body.podcastSessionId) {
      await supabaseAdmin
        .from('podcast_sessions')
        .update({ turns: updatedTurns, updated_at: new Date().toISOString() })
        .eq('id', body.podcastSessionId);
    }

    return NextResponse.json({
      eddyTurn: result.eddyTurn,
      edinaTurn: result.edinaTurn,
      turns: updatedTurns,
    });
  }

  // 3. Learner Question / "I'm confused" during Podcast -> Edina Answers FIRST (never Eddy)
  if (body.action === 'learner_question') {
    const rawMsg = (body.message || '').trim();
    if (!rawMsg) {
      return NextResponse.json({ error: 'Please enter a question for Tutor Edina.' }, { status: 400 });
    }

    const routing = enforceOwnershipRouting({
      intendedTarget: body.intendedRecipient,
      senderRole: 'student',
    });

    const studentTurn: PodcastTurnRecord = {
      id: `student-${Date.now()}`,
      speaker: 'student',
      name: firstName || 'Learner',
      text: rawMsg,
      createdAt: new Date().toISOString(),
    };

    const edinaResp = await runEdinaServerTurn({
      userId,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      countryCode: resolved.countryCode,
      gradeLevel: resolved.gradeLevelName,
      subject,
      mode: 'qa',
      learnerName: firstName,
      curriculumContext: `Live Podcast Class on "${topic}" (${subject}). A learner asked a question—answer them FIRST, warmly and clearly, while Eddy stays quiet.`,
      userMessage: rawMsg,
    });

    const edinaTurn: PodcastTurnRecord = {
      id: `edina-ans-${Date.now() + 1}`,
      speaker: 'edina',
      name: 'Tutor Edina',
      text:
        edinaResp.text ||
        `Great question! Let us pause right here: in ${topic}, focus on the core idea step by step. Does that clear it up?`,
      createdAt: new Date(Date.now() + 1).toISOString(),
    };

    let turns: PodcastTurnRecord[] = Array.isArray(body.turns) ? body.turns : [];
    if (body.podcastSessionId) {
      const { data: pod } = await supabaseAdmin
        .from('podcast_sessions')
        .select('cohort_type, turns')
        .eq('id', body.podcastSessionId)
        .maybeSingle();

      if (pod) {
        if (
          auth.viewer.currentUser.primaryRole === 'student' &&
          pod.cohort_type !== spaceCheck.cohortType
        ) {
          return NextResponse.json(
            { error: 'Cohort separation violation', code: 'AGE_SEPARATION_VIOLATION' },
            { status: 403 },
          );
        }
        if (Array.isArray(pod.turns)) {
          turns = pod.turns as PodcastTurnRecord[];
        }
      }
      const nextTurns = [...turns, studentTurn, edinaTurn];
      await supabaseAdmin
        .from('podcast_sessions')
        .update({ turns: nextTurns, updated_at: new Date().toISOString() })
        .eq('id', body.podcastSessionId);

      await supabaseAdmin.from('session_messages').insert([
        {
          podcast_session_id: body.podcastSessionId,
          student_user_id: userId,
          space: spaceCheck.effectiveSpace,
          age_band: resolved.ageBand,
          sender_role: 'student',
          intended_recipient: body.intendedRecipient === 'eddy' ? 'eddy' : 'edina',
          routed_to: routing.routedTo,
          content: rawMsg,
          metadata: { reroutedFromEddy: routing.reroutedFromEddy },
        },
        {
          podcast_session_id: body.podcastSessionId,
          student_user_id: userId,
          space: spaceCheck.effectiveSpace,
          age_band: resolved.ageBand,
          sender_role: 'edina',
          intended_recipient: 'edina',
          routed_to: 'edina',
          content: edinaTurn.text,
        },
      ]);

      return NextResponse.json({
        routedTo: 'edina',
        reroutedFromEddy: routing.reroutedFromEddy,
        routingNotice: routing.notice,
        turns: nextTurns,
        safeguardingTriggered: Boolean(edinaResp.safeguardingTriggered),
        helplines: edinaResp.helplines ?? [],
      });
    }

    return NextResponse.json({
      routedTo: 'edina',
      reroutedFromEddy: routing.reroutedFromEddy,
      routingNotice: routing.notice,
      turns: [...turns, studentTurn, edinaTurn],
      safeguardingTriggered: Boolean(edinaResp.safeguardingTriggered),
      helplines: edinaResp.helplines ?? [],
    });
  }

  // 4. Complete & Save Replay
  if (body.action === 'complete_podcast' && body.podcastSessionId) {
    await supabaseAdmin
      .from('podcast_sessions')
      .update({
        status: 'completed',
        replay_available: true,
        ended_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', body.podcastSessionId);

    return NextResponse.json({ ok: true, replayAvailable: true });
  }

  return NextResponse.json({ error: 'Unsupported podcast action' }, { status: 400 });
}
