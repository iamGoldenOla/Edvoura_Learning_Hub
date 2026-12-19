import { NextRequest, NextResponse } from 'next/server';
import { requireApiViewer } from '@/lib/auth/guards';
import { isEdinaFeatureEnabled } from '@/lib/edina/featureFlags';
import { checkSpaceSeparation, resolveAuthoritativeLearnerSpace } from '@/lib/edina/spaceGuard';
import { enforceOwnershipRouting } from '@/lib/edina/safety';
import { runEdinaServerTurn } from '@/lib/edina/aiAdapter';
import { generateSnapLessonPackage } from '@/lib/edina/snapLessonService';
import {
  EXAM_SYLLABUS_SPECS,
  SYLLABUS_FALLBACK_BANK,
  type DrillQuestionItem,
} from '@/lib/edina/examSyllabuses';
import type { ExamSyllabus } from '@/lib/edina/prompts/config';
import { supabaseAdmin } from '@/utils/supabase/admin';

function parseSyllabus(raw: unknown): ExamSyllabus {
  const upper = String(raw || 'WAEC').trim().toUpperCase();
  if (upper === 'NECO' || upper === 'JAMB' || upper === 'GCE' || upper === 'SAT' || upper === 'IGCSE') {
    return upper;
  }
  return 'WAEC';
}

function nextIntervalDays(prevInterval: number, scorePct: number): number {
  if (scorePct < 60) return 1;
  if (prevInterval <= 1) return 3;
  if (prevInterval <= 3) return 7;
  return 14;
}

export async function GET() {
  if (!isEdinaFeatureEnabled('EDINA_PRACTICE_MODE')) {
    return NextResponse.json({ error: 'Practice Mode is disabled.' }, { status: 404 });
  }
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;

  const resolved = await resolveAuthoritativeLearnerSpace(auth.viewer);
  const userId = auth.viewer.currentUser.userId;

  let masteryRecords: Array<{
    subject: string;
    topic: string;
    exam_syllabus: string | null;
    mastery_score: number;
    confidence_level: string;
    interval_days: number;
    next_review_at: string;
  }> = [];

  try {
    const [{ data: mRows }, { data: legacyWeak }] = await Promise.all([
      supabaseAdmin
        .from('mastery_records')
        .select('subject, topic, exam_syllabus, mastery_score, confidence_level, interval_days, next_review_at')
        .eq('student_user_id', userId)
        .order('next_review_at', { ascending: true })
        .limit(20),
      supabaseAdmin
        .from('topic_mastery')
        .select('subject, topic, mastery_score, last_attempted_at')
        .eq('student_id', userId)
        .order('mastery_score', { ascending: true })
        .limit(10),
    ]);

    masteryRecords = mRows ?? [];
    if (masteryRecords.length === 0 && (legacyWeak ?? []).length > 0) {
      masteryRecords = (legacyWeak ?? []).map((w) => ({
        subject: w.subject,
        topic: w.topic,
        exam_syllabus: null,
        mastery_score: Number(w.mastery_score ?? 0),
        confidence_level: Number(w.mastery_score ?? 0) >= 75 ? 'secure' : 'developing',
        interval_days: 1,
        next_review_at: new Date().toISOString(),
      }));
    }
  } catch {
    masteryRecords = [];
  }

  return NextResponse.json({
    resolved,
    syllabuses: Object.values(EXAM_SYLLABUS_SPECS),
    masteryRecords,
  });
}

export async function POST(req: NextRequest) {
  if (!isEdinaFeatureEnabled('EDINA_PRACTICE_MODE')) {
    return NextResponse.json({ error: 'Practice Mode is disabled.' }, { status: 404 });
  }
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;

  const resolved = await resolveAuthoritativeLearnerSpace(auth.viewer);
  const body = (await req.json().catch(() => ({}))) as {
    action?:
      | 'homework_help'
      | 'untaught_topic'
      | 'start_exam_drill'
      | 'submit_exam_drill'
      | 'generate_revision_plan';
    requestedSpace?: string;
    intendedRecipient?: string;
    subject?: string;
    topic?: string;
    homeworkQuestion?: string;
    studentAttempt?: string;
    step?: number;
    syllabus?: string;
    timed?: boolean;
    limit?: number;
    answers?: Array<{
      id: string;
      questionText: string;
      selectedAnswer: string;
      correctAnswer: string;
      explanation: string;
      topic: string;
      commandWord?: string;
    }>;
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

  const routing = enforceOwnershipRouting({
    intendedTarget: body.intendedRecipient,
    senderRole: 'student',
  });

  const userId = auth.viewer.currentUser.userId;
  const firstName = auth.viewer.currentUser.profile.fullName?.split(' ')[0] || null;
  const subject = (body.subject || 'Mathematics').trim();
  const topic = (body.topic || `${subject} Core Topic`).trim();

  // 1. HOMEWORK HELP (Guided Socratic steps — NEVER gives final answer before guided steps)
  if (body.action === 'homework_help') {
    const hwQuestion = (body.homeworkQuestion || '').trim();
    const attempt = (body.studentAttempt || '').trim();
    const step = Math.min(4, Math.max(1, Number(body.step || 1)));

    if (!hwQuestion) {
      return NextResponse.json({ error: 'Please paste or describe your homework question.' }, { status: 400 });
    }

    // Step 1 without student attempt: ask what they have tried + give first gentle nudge
    const guidanceStageInstruction =
      step === 1 && !attempt
        ? 'The learner has not shared what they tried yet. Ask kindly what they have tried so far, identify the first small step, and DO NOT solve or reveal the final answer.'
        : step === 2
        ? 'Give a clear hint/clue for the next step based on their working, ask a guiding Socratic question, and DO NOT reveal the final answer.'
        : step === 3
        ? 'Show a worked example of a SIMILAR problem with DIFFERENT numbers/words, then invite the learner to apply the same method to their own question. DO NOT solve their exact problem or give their final answer.'
        : 'Now check the learner’s final working carefully. Confirm if correct or diagnose the exact step where a slip occurred, and reinforce the method.';

    const aiResp = await runEdinaServerTurn({
      userId,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      countryCode: resolved.countryCode,
      gradeLevel: resolved.gradeLevelName,
      subject,
      mode: 'homework_help',
      learnerName: firstName,
      curriculumContext: `Homework topic: ${topic}. Step ${step} of 4. ${guidanceStageInstruction}`,
      userMessage: `Homework Question: "${hwQuestion}"\nWhat the learner has tried: "${attempt || 'Not provided yet'}"`,
      temperature: 0.35,
    });

    if (aiResp.safeguardingTriggered) {
      return NextResponse.json({
        routedTo: 'edina',
        reroutedFromEddy: routing.reroutedFromEddy,
        routingNotice: routing.notice,
        guidance: aiResp.text,
        nextStep: step,
        safeguardingTriggered: true,
        helplines: aiResp.helplines ?? [],
      });
    }

    const fallbackGuidance =
      step === 1 && !attempt
        ? `Let us tackle this together! Before I give a clue, tell me: what part of "${hwQuestion}" makes sense already, and what have you tried first? (Hint: identify what information is given before choosing your first step.)`
        : step === 2
        ? `Good effort so far! Clue for the next step: focus on the key rule in ${topic} and write out just the next line of working. What do you get when you apply that step?`
        : step === 3
        ? `Here is a similar worked pattern (with different values): break the problem into (1) known values, (2) rule/formula, (3) one calculation at a time. Now try that exact pattern on your question and share your working!`
        : `Thank you for sharing your working! Check each step back against the question's units and conditions—does your result make sense when you test it backwards?`;

    const guidance = aiResp.text || fallbackGuidance;

    try {
      await supabaseAdmin.from('tutor_sessions').insert({
        student_user_id: userId,
        space: spaceCheck.effectiveSpace,
        age_band: resolved.ageBand,
        mode: 'homework_help',
        subject,
        grade_level_code: resolved.gradeLevelCode,
        topic,
        snap_stage: 'answer',
        status: 'active',
        metadata: { step, hasAttempt: Boolean(attempt) },
      });
    } catch {
      // Non-fatal
    }

    return NextResponse.json({
      routedTo: 'edina',
      reroutedFromEddy: routing.reroutedFromEddy,
      routingNotice: routing.notice,
      guidance,
      step,
      nextStep: Math.min(4, step + 1),
      provider: aiResp.provider,
    });
  }

  // 2. UNTAUGHT TOPIC ON-THE-SPOT SNAP TEACHING (never sends learner away)
  if (body.action === 'untaught_topic') {
    const snapPackage = await generateSnapLessonPackage({
      userId,
      space: spaceCheck.effectiveSpace,
      ageBand: resolved.ageBand,
      countryCode: resolved.countryCode,
      gradeLevel: resolved.gradeLevelName,
      subject,
      topic,
      learnerName: firstName,
    });

    return NextResponse.json({
      routedTo: 'edina',
      reroutedFromEddy: routing.reroutedFromEddy,
      snapPackage,
    });
  }

  // 3. START EXAM DRILL (Strict single-syllabus isolation)
  if (body.action === 'start_exam_drill') {
    const syllabus = parseSyllabus(body.syllabus);
    const spec = EXAM_SYLLABUS_SPECS[syllabus];
    const limit = Math.min(10, Math.max(2, Number(body.limit || 5)));

    let dbQuestions: DrillQuestionItem[] = [];
    try {
      const { data: rows } = await supabaseAdmin
        .from('question_bank')
        .select('id, subject, topic, question_text, options, correct_answer, explanation, difficulty')
        .eq('status', 'approved')
        .eq('curriculum_region', spec.region)
        .ilike('subject', `%${subject}%`)
        .limit(limit * 2);

      dbQuestions = (rows ?? [])
        .filter((r) => Array.isArray(r.options) && r.options.length >= 2)
        .map((r) => ({
          id: r.id,
          syllabus,
          subject: r.subject,
          topic: r.topic,
          questionText: r.question_text,
          options: (r.options as unknown[]).map(String),
          correctAnswer: r.correct_answer,
          explanation: r.explanation,
          commandWord: spec.commandWords[0],
          difficulty: (r.difficulty as 'easy' | 'medium' | 'hard') || 'medium',
        }));
    } catch {
      dbQuestions = [];
    }

    const fallbackPool = SYLLABUS_FALLBACK_BANK[syllabus].filter(
      (q) => !subject || q.subject.toLowerCase().includes(subject.toLowerCase()) || subject.toLowerCase().includes('general'),
    );
    const syllabusBank = fallbackPool.length > 0 ? fallbackPool : SYLLABUS_FALLBACK_BANK[syllabus];

    const combined = [...dbQuestions];
    for (const fq of syllabusBank) {
      if (combined.length >= limit) break;
      if (!combined.some((item) => item.id === fq.id)) {
        combined.push(fq);
      }
    }

    const selected = combined.slice(0, limit);
    return NextResponse.json({
      routedTo: 'edina',
      syllabusSpec: spec,
      timed: Boolean(body.timed),
      totalSeconds: Boolean(body.timed) ? selected.length * spec.secondsPerQuestion : null,
      questions: selected,
    });
  }

  // 4. SUBMIT EXAM DRILL (Explain every missed question + exam technique + spaced-rep mastery)
  if (body.action === 'submit_exam_drill') {
    const syllabus = parseSyllabus(body.syllabus);
    const spec = EXAM_SYLLABUS_SPECS[syllabus];
    const answers = Array.isArray(body.answers) ? body.answers : [];
    if (answers.length === 0) {
      return NextResponse.json({ error: 'No drill answers submitted.' }, { status: 400 });
    }

    const graded = answers.map((a) => {
      const isCorrect = a.selectedAnswer.trim() === a.correctAnswer.trim();
      return { ...a, isCorrect };
    });

    const correctCount = graded.filter((g) => g.isCorrect).length;
    const scorePct = Math.round((correctCount / graded.length) * 100);
    const missed = graded.filter((g) => !g.isCorrect);

    let coachSummary =
      missed.length === 0
        ? `Strong ${spec.displayName} drill (${scorePct}%)! Keep practicing under ${spec.secondsPerQuestion}s/question pacing.`
        : `You scored ${correctCount}/${graded.length} (${scorePct}%) on your ${spec.displayName} drill. ${spec.techniqueTip}`;

    if (missed.length > 0) {
      const aiCoach = await runEdinaServerTurn({
        userId,
        space: spaceCheck.effectiveSpace,
        ageBand: resolved.ageBand,
        countryCode: resolved.countryCode,
        gradeLevel: resolved.gradeLevelName,
        subject,
        mode: 'exam_drill',
        examSyllabus: syllabus,
        learnerName: firstName,
        userMessage: `Learner scored ${correctCount}/${graded.length} on a ${spec.displayName} drill. Missed questions:\n${missed
          .map(
            (m, i) =>
              `${i + 1}. "${m.questionText}" | Learner picked: "${m.selectedAnswer || 'Blank'}" | Correct: "${m.correctAnswer}" | Base note: ${m.explanation}`,
          )
          .join('\n')}\nGive concise exam-coach feedback strictly for ${spec.displayName}: explain why each missed answer is wrong, highlight command words & elimination strategy, and give 1 pacing target.`,
      });
      if (aiCoach.ok && aiCoach.text) {
        coachSummary = aiCoach.text;
      }
    }

    // Update mastery_records with spaced repetition interval
    try {
      const uniqueTopics = Array.from(new Set(graded.map((g) => g.topic || topic)));
      for (const t of uniqueTopics) {
        const topicItems = graded.filter((g) => (g.topic || topic) === t);
        const topicPct = Math.round(
          (topicItems.filter((i) => i.isCorrect).length / Math.max(1, topicItems.length)) * 100,
        );
        const { data: existing } = await supabaseAdmin
          .from('mastery_records')
          .select('interval_days, attempts_count')
          .eq('student_user_id', userId)
          .eq('subject', subject)
          .eq('topic', t)
          .maybeSingle();

        const intervalDays = nextIntervalDays(Number(existing?.interval_days ?? 1), topicPct);
        const nextReview = new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000).toISOString();
        const confidence =
          topicPct >= 85 ? 'mastered' : topicPct >= 65 ? 'secure' : topicPct >= 40 ? 'developing' : 'novice';

        await supabaseAdmin.from('mastery_records').upsert(
          {
            student_user_id: userId,
            space: spaceCheck.effectiveSpace,
            subject,
            topic: t,
            exam_syllabus: syllabus,
            mastery_score: topicPct,
            confidence_level: confidence,
            attempts_count: Number(existing?.attempts_count ?? 0) + 1,
            interval_days: intervalDays,
            next_review_at: nextReview,
            last_practiced_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'student_user_id,subject,topic' },
        );
      }

      await supabaseAdmin.from('tutor_sessions').insert({
        student_user_id: userId,
        space: spaceCheck.effectiveSpace,
        age_band: resolved.ageBand,
        mode: 'exam_drill',
        subject,
        grade_level_code: resolved.gradeLevelCode,
        topic: `${syllabus} Drill (${subject})`,
        exam_syllabus: syllabus,
        mastery_score: scorePct,
        status: 'completed',
      });
    } catch {
      // Non-fatal
    }

    return NextResponse.json({
      routedTo: 'edina',
      syllabus,
      scorePct,
      correctCount,
      totalCount: graded.length,
      results: graded,
      coachSummary,
      techniqueTip: spec.techniqueTip,
    });
  }

  // 5. REVISION PLAN (Spaced-repetition weekly schedule from mastery profile)
  if (body.action === 'generate_revision_plan') {
    let items: Array<{
      subject: string;
      topic: string;
      mastery_score: number;
      interval_days: number;
      next_review_at: string;
    }> = [];

    try {
      const { data: mRows } = await supabaseAdmin
        .from('mastery_records')
        .select('subject, topic, mastery_score, interval_days, next_review_at')
        .eq('student_user_id', userId)
        .order('mastery_score', { ascending: true })
        .limit(8);
      items = (mRows ?? []).map((r) => ({
        subject: r.subject,
        topic: r.topic,
        mastery_score: Number(r.mastery_score ?? 0),
        interval_days: Number(r.interval_days ?? 1),
        next_review_at: r.next_review_at,
      }));
    } catch {
      items = [];
    }

    const schedule =
      items.length > 0
        ? items.map((item, idx) => ({
            day: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][idx % 7],
            subject: item.subject,
            topic: item.topic,
            masteryScore: item.mastery_score,
            intervalDays: item.interval_days,
            nextReviewAt: item.next_review_at,
            goal:
              item.mastery_score < 60
                ? 'Reteach via SNAP Virtual Class + 5-question retrieval check'
                : 'Timed 10-minute spaced retrieval drill',
          }))
        : [
            {
              day: 'Monday',
              subject,
              topic: `${subject} Core Foundations`,
              masteryScore: 0,
              intervalDays: 1,
              nextReviewAt: new Date().toISOString(),
              goal: 'Start with a 15-minute SNAP Virtual Class + Exit Ticket',
            },
            {
              day: 'Wednesday',
              subject,
              topic: `${subject} Worked Examples`,
              masteryScore: 0,
              intervalDays: 3,
              nextReviewAt: new Date(Date.now() + 2 * 86400000).toISOString(),
              goal: 'Guided Homework Practice (no peeking at answers)',
            },
            {
              day: 'Friday',
              subject,
              topic: `${subject} Retrieval Check`,
              masteryScore: 0,
              intervalDays: 7,
              nextReviewAt: new Date(Date.now() + 4 * 86400000).toISOString(),
              goal: '5-question timed mastery drill',
            },
          ];

    return NextResponse.json({
      routedTo: 'edina',
      weeklyGoals: [
        `Complete ${Math.min(5, Math.max(3, schedule.length))} focused spaced-repetition sessions this week`,
        'Raise any topic below 65% mastery before starting new syllabus units',
        'Explain at least 2 concepts back in your own words (Feynman check)',
      ],
      schedule,
    });
  }

  return NextResponse.json({ error: 'Unsupported practice action' }, { status: 400 });
}
