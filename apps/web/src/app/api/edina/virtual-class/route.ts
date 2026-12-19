import { NextRequest, NextResponse } from 'next/server';
import { requireApiViewer } from '@/lib/auth/guards';
import { isEdinaFeatureEnabled } from '@/lib/edina/featureFlags';
import { checkSpaceSeparation, resolveAuthoritativeLearnerSpace } from '@/lib/edina/spaceGuard';
import { enforceOwnershipRouting } from '@/lib/edina/safety';
import { runEdinaServerTurn } from '@/lib/edina/aiAdapter';
import { generateSnapLessonPackage } from '@/lib/edina/snapLessonService';
import type { SnapStage } from '@/lib/edina/prompts/config';
import { supabaseAdmin } from '@/utils/supabase/admin';

const SNAP_ORDER: SnapStage[] = ['story', 'need', 'answer', 'proof'];

function nextSnapStage(current: SnapStage): SnapStage | 'completed' {
  const idx = SNAP_ORDER.indexOf(current);
  if (idx === -1 || idx >= SNAP_ORDER.length - 1) return 'completed';
  return SNAP_ORDER[idx + 1];
}

export async function GET(req: NextRequest) {
  if (!isEdinaFeatureEnabled('EDINA_VIRTUAL_CLASS_V2')) {
    return NextResponse.json({ error: 'Virtual Class V2 is disabled.' }, { status: 404 });
  }
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;

  const resolved = await resolveAuthoritativeLearnerSpace(auth.viewer);
  const sessionId = req.nextUrl.searchParams.get('sessionId');

  try {
    if (sessionId) {
      const { data: session } = await supabaseAdmin
        .from('tutor_sessions')
        .select('*')
        .eq('id', sessionId)
        .eq('student_user_id', auth.viewer.currentUser.userId)
        .maybeSingle();

      if (!session) {
        return NextResponse.json({ error: 'Session not found' }, { status: 404 });
      }

      const { data: messages } = await supabaseAdmin
        .from('session_messages')
        .select('id, sender_role, content, metadata, created_at')
        .eq('tutor_session_id', session.id)
        .order('created_at', { ascending: true })
        .limit(60);

      return NextResponse.json({ resolved, session, messages: messages ?? [] });
    }

    const [{ data: sessions }, { data: mastery }] = await Promise.all([
      supabaseAdmin
        .from('tutor_sessions')
        .select('id, space, subject, topic, snap_stage, mastery_score, status, updated_at')
        .eq('student_user_id', auth.viewer.currentUser.userId)
        .eq('mode', 'virtual_class')
        .order('updated_at', { ascending: false })
        .limit(10),
      supabaseAdmin
        .from('mastery_records')
        .select('subject, topic, mastery_score, confidence_level, next_review_at')
        .eq('student_user_id', auth.viewer.currentUser.userId)
        .order('updated_at', { ascending: false })
        .limit(12),
    ]);

    return NextResponse.json({
      resolved,
      sessions: sessions ?? [],
      mastery: mastery ?? [],
    });
  } catch {
    return NextResponse.json({ resolved, sessions: [], mastery: [] });
  }
}

export async function POST(req: NextRequest) {
  if (!isEdinaFeatureEnabled('EDINA_VIRTUAL_CLASS_V2')) {
    return NextResponse.json({ error: 'Virtual Class V2 is disabled.' }, { status: 404 });
  }
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'start_session' | 'ask_edina' | 'submit_check' | 'confused_signal';
    sessionId?: string;
    requestedSpace?: string;
    subject?: string;
    topic?: string;
    message?: string;
    intendedRecipient?: string;
    snapStage?: SnapStage;
    selectedIndex?: number;
    correctIndex?: number;
    questionPrompt?: string;
    teachBackText?: string;
    modality?: 'simpler' | 'example' | 'visual';
  };

  const resolved = await resolveAuthoritativeLearnerSpace(auth.viewer);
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
  const firstName = auth.viewer.currentUser.profile.fullName?.split(' ')[0] || null;

  // 1. Start SNAP Virtual Class session
  if (body.action === 'start_session') {
    const snapPackage = await generateSnapLessonPackage({
      userId: auth.viewer.currentUser.userId,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      countryCode: resolved.countryCode,
      gradeLevel: resolved.gradeLevelName,
      subject,
      topic,
      learnerName: firstName,
    });

    let sessionId: string | null = null;
    try {
      const { data: created } = await supabaseAdmin
        .from('tutor_sessions')
        .insert({
          student_user_id: auth.viewer.currentUser.userId,
          space: spaceCheck.effectiveSpace,
          age_band: resolved.ageBand,
          mode: 'virtual_class',
          subject,
          grade_level_code: resolved.gradeLevelCode,
          topic: snapPackage.topic,
          snap_stage: 'story',
          mastery_score: 0,
          status: 'active',
          metadata: { readAheadSummary: snapPackage.readAhead.summary },
        })
        .select('id')
        .single();
      sessionId = created?.id ?? null;

      if (sessionId) {
        await supabaseAdmin.from('session_messages').insert({
          tutor_session_id: sessionId,
          student_user_id: auth.viewer.currentUser.userId,
          space: spaceCheck.effectiveSpace,
          age_band: resolved.ageBand,
          sender_role: 'edina',
          intended_recipient: 'edina',
          routed_to: 'edina',
          content: snapPackage.stages.story.teacherScript,
          metadata: { snapStage: 'story' },
        });
      }
    } catch {
      // Non-fatal if migration hasn't been applied in local env yet
    }

    return NextResponse.json({
      sessionId,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      snapPackage,
    });
  }

  // 2. Ask Tutor Edina (Ownership Rule: anything targeting Eddy routes to Edina)
  if (body.action === 'ask_edina') {
    const rawMessage = (body.message || '').trim();
    if (!rawMessage) {
      return NextResponse.json({ error: 'Please enter a question or response for Tutor Edina.' }, { status: 400 });
    }

    const routing = enforceOwnershipRouting({
      intendedTarget: body.intendedRecipient,
      senderRole: 'student',
    });

    const aiResp = await runEdinaServerTurn({
      userId: auth.viewer.currentUser.userId,
      sessionId: body.sessionId ?? null,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      countryCode: resolved.countryCode,
      gradeLevel: resolved.gradeLevelName,
      subject,
      mode: 'virtual_class',
      snapStage: body.snapStage || 'answer',
      learnerName: firstName,
      curriculumContext: `Current Virtual Class topic: "${topic}" in ${subject} (${resolved.gradeLevelName}). If the learner goes off-topic, park the off-topic question kindly and invite them back to ${topic}.`,
      userMessage: rawMessage,
      temperature: 0.45,
    });

    const replyText =
      aiResp.text ||
      `Great question on ${topic}! Let us break that down step by step: start with the main rule, test one simple example together, and then try a quick check. Which part feels clearest so far?`;

    if (body.sessionId) {
      try {
        await supabaseAdmin.from('session_messages').insert([
          {
            tutor_session_id: body.sessionId,
            student_user_id: auth.viewer.currentUser.userId,
            space: spaceCheck.effectiveSpace,
            age_band: resolved.ageBand,
            sender_role: 'student',
            intended_recipient: body.intendedRecipient === 'eddy' ? 'eddy' : 'edina',
            routed_to: routing.routedTo,
            content: rawMessage,
            metadata: { reroutedFromEddy: routing.reroutedFromEddy },
          },
          {
            tutor_session_id: body.sessionId,
            student_user_id: auth.viewer.currentUser.userId,
            space: spaceCheck.effectiveSpace,
            age_band: resolved.ageBand,
            sender_role: 'edina',
            intended_recipient: 'edina',
            routed_to: 'edina',
            content: replyText,
            metadata: {
              provider: aiResp.provider,
              safeguardingTriggered: Boolean(aiResp.safeguardingTriggered),
            },
          },
        ]);
      } catch {
        // Non-fatal persistence
      }
    }

    return NextResponse.json({
      routedTo: routing.routedTo,
      reroutedFromEddy: routing.reroutedFromEddy,
      routingNotice: routing.notice,
      answer: replyText,
      provider: aiResp.provider,
      safeguardingTriggered: Boolean(aiResp.safeguardingTriggered),
      helplines: aiResp.helplines ?? [],
    });
  }

  // 3. Submit Check-for-Understanding / Exit Ticket
  if (body.action === 'submit_check') {
    const stage: SnapStage = body.snapStage || 'story';
    const isCorrect =
      typeof body.selectedIndex === 'number' &&
      typeof body.correctIndex === 'number' &&
      body.selectedIndex === body.correctIndex;

    let diagnosticFeedback = isCorrect
      ? 'Spot on! You reasoned through that step cleanly.'
      : 'Not yet — let us examine why that option tricked you and look at it from another angle.';

    if (!isCorrect && body.questionPrompt) {
      const diag = await runEdinaServerTurn({
        userId: auth.viewer.currentUser.userId,
        sessionId: body.sessionId ?? null,
        space: spaceCheck.effectiveSpace,
        ageBand: resolved.ageBand,
        countryCode: resolved.countryCode,
        gradeLevel: resolved.gradeLevelName,
        subject,
        mode: 'virtual_class',
        snapStage: stage,
        learnerName: firstName,
        userMessage: `The learner answered check question "${body.questionPrompt}" incorrectly (selected option #${(body.selectedIndex ?? 0) + 1} instead of #${(body.correctIndex ?? 0) + 1}). Diagnose the likely misconception warmly using growth-mindset "not yet" language and explain in a fresh, simpler way (2-3 sentences).`,
      });
      if (diag.ok && diag.text) {
        diagnosticFeedback = diag.text;
      }
    }

    const stageDelta = isCorrect ? 25 : 5;
    const nextStageValue = isCorrect ? nextSnapStage(stage) : stage;

    try {
      const { data: existingMastery } = await supabaseAdmin
        .from('mastery_records')
        .select('mastery_score, attempts_count, misconceptions')
        .eq('student_user_id', auth.viewer.currentUser.userId)
        .eq('subject', subject)
        .eq('topic', topic)
        .maybeSingle();

      const prevScore = Number(existingMastery?.mastery_score ?? 0);
      const newScore = Math.min(100, Math.max(0, isCorrect ? Math.max(prevScore + stageDelta, stage === 'proof' ? 85 : prevScore + 25) : Math.max(prevScore, 25)));
      const confidence =
        newScore >= 85 ? 'mastered' : newScore >= 65 ? 'secure' : newScore >= 35 ? 'developing' : 'novice';

      await supabaseAdmin.from('mastery_records').upsert(
        {
          student_user_id: auth.viewer.currentUser.userId,
          space: spaceCheck.effectiveSpace,
          subject,
          topic,
          mastery_score: newScore,
          confidence_level: confidence,
          attempts_count: Number(existingMastery?.attempts_count ?? 0) + 1,
          last_practiced_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'student_user_id,subject,topic' },
      );

      if (body.sessionId) {
        await supabaseAdmin
          .from('tutor_sessions')
          .update({
            snap_stage: nextStageValue,
            mastery_score: newScore,
            status: nextStageValue === 'completed' ? 'completed' : 'active',
            updated_at: new Date().toISOString(),
          })
          .eq('id', body.sessionId)
          .eq('student_user_id', auth.viewer.currentUser.userId);
      }

      // Record anonymized aggregate signal if learner missed
      if (!isCorrect) {
        const { data: sig } = await supabaseAdmin
          .from('class_signals')
          .select('id, confused_count, sample_size')
          .eq('space', spaceCheck.effectiveSpace)
          .eq('cohort_type', spaceCheck.cohortType)
          .eq('subject', subject)
          .eq('topic', topic)
          .maybeSingle();

        await supabaseAdmin.from('class_signals').upsert(
          {
            space: spaceCheck.effectiveSpace,
            cohort_type: spaceCheck.cohortType,
            grade_level_code: resolved.gradeLevelCode,
            subject,
            topic,
            confused_count: Number(sig?.confused_count ?? 0) + 1,
            sample_size: Number(sig?.sample_size ?? 0) + 1,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'space,cohort_type,subject,topic' },
        );
      }
    } catch {
      // Non-fatal if tables are not yet applied
    }

    return NextResponse.json({
      isCorrect,
      feedback: diagnosticFeedback,
      canAdvance: isCorrect,
      nextStage: nextStageValue,
    });
  }

  // 4. "I'm confused" / "Say it again" / "Show me an example"
  if (body.action === 'confused_signal') {
    const modality = body.modality || 'simpler';
    const modalityPrompt =
      modality === 'example'
        ? `Show one crystal-clear concrete everyday example for "${topic}" in ${subject} without repeating the same words.`
        : modality === 'visual'
        ? `Explain "${topic}" using a vivid mental picture or Concrete-Pictorial-Abstract diagram described in words.`
        : `The learner tapped "I'm confused" on "${topic}". Re-explain it in simpler words, one tiny step at a time, with warm reassurance.`;

    const aiResp = await runEdinaServerTurn({
      userId: auth.viewer.currentUser.userId,
      sessionId: body.sessionId ?? null,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      countryCode: resolved.countryCode,
      gradeLevel: resolved.gradeLevelName,
      subject,
      mode: 'virtual_class',
      snapStage: body.snapStage || 'answer',
      learnerName: firstName,
      userMessage: modalityPrompt,
    });

    try {
      const { data: sig } = await supabaseAdmin
        .from('class_signals')
        .select('confused_count, sample_size')
        .eq('space', spaceCheck.effectiveSpace)
        .eq('cohort_type', spaceCheck.cohortType)
        .eq('subject', subject)
        .eq('topic', topic)
        .maybeSingle();

      await supabaseAdmin.from('class_signals').upsert(
        {
          space: spaceCheck.effectiveSpace,
          cohort_type: spaceCheck.cohortType,
          grade_level_code: resolved.gradeLevelCode,
          subject,
          topic,
          confused_count: Number(sig?.confused_count ?? 0) + 1,
          sample_size: Number(sig?.sample_size ?? 0) + 1,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'space,cohort_type,subject,topic' },
      );
    } catch {
      // Non-fatal
    }

    return NextResponse.json({
      answer:
        aiResp.text ||
        `No problem at all — let us take ${topic} slowly from another angle: start with one everyday object, trace one small rule, and check it together.`,
      modality,
    });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
