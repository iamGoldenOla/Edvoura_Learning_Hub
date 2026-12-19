import { generateDirectTextWithFallback, extractJsonPayload } from '@/lib/ai/orchestrator';
import {
  buildEddySystemPrompt,
  type AgeBand,
  type LearningSpace,
} from '@/lib/edina/prompts/config';
import { sanitizeEdinaOutput } from '@/lib/edina/safety';
import { runEdinaServerTurn } from '@/lib/edina/aiAdapter';
import { supabaseAdmin } from '@/utils/supabase/admin';

export type EddyQuestionType =
  | 'clarify'
  | 'simplify'
  | 'example'
  | 'why'
  | 'what-if'
  | 'common-mistake'
  | 'exam-link'
  | 'connect-to-earlier-lesson';

export type ApprovedEddyQuestion = {
  id: string;
  questionType: EddyQuestionType;
  question: string;
  reaction?: string;
};

export type PodcastTurnRecord = {
  id: string;
  speaker: 'edina' | 'eddy' | 'student';
  name: string;
  text: string;
  questionType?: EddyQuestionType;
  checkQuestion?: string;
  createdAt: string;
};

export const REUSABLE_APPROVED_EDDY_QUESTIONS: ApprovedEddyQuestion[] = [
  {
    id: 'reusable-simplify',
    questionType: 'simplify',
    question: 'Wait, Edina — can you say that main idea in even simpler, everyday words?',
    reaction: 'Ohh, that picture makes it click right away!',
  },
  {
    id: 'reusable-example',
    questionType: 'example',
    question: 'Can you show us a real-life example so we can see how this actually works?',
    reaction: 'Aha, I can picture that in daily life now!',
  },
  {
    id: 'reusable-mistake',
    questionType: 'common-mistake',
    question: 'What is the number one mistake learners usually make right here so we do not fall for it?',
    reaction: 'Good catch — I almost made that exact slip!',
  },
  {
    id: 'reusable-why',
    questionType: 'why',
    question: 'Hold on — WHY does that step actually work every time, not just by luck?',
    reaction: 'That explains the logic behind the rule!',
  },
  {
    id: 'reusable-exam',
    questionType: 'exam-link',
    question: 'How would an examiner or a real-world test twist this concept to check if we truly get it?',
    reaction: 'Now I know what to watch out for!',
  },
];

export function canTriggerEddyTurn(
  existingTurns: PodcastTurnRecord[],
  minSecondsCooldown = 25,
): { allowed: boolean; reason?: string } {
  if (existingTurns.length === 0) {
    return { allowed: false, reason: 'Tutor Edina must teach the opening idea before Eddy asks a question.' };
  }
  const lastTurn = existingTurns[existingTurns.length - 1];
  if (lastTurn.speaker === 'eddy') {
    return { allowed: false, reason: 'Eddy is waiting for Tutor Edina to finish answering.' };
  }
  const lastEddyTurn = [...existingTurns].reverse().find((t) => t.speaker === 'eddy');
  if (lastEddyTurn) {
    const elapsedSec = (Date.now() - new Date(lastEddyTurn.createdAt).getTime()) / 1000;
    if (elapsedSec < minSecondsCooldown) {
      return {
        allowed: false,
        reason: `Pacing guard: Eddy waits at least ${minSecondsCooldown}s between questions so the lesson stays unhurried.`,
      };
    }
  }
  return { allowed: true };
}

/**
 * Reads ONLY anonymized aggregate class_signals (never student IDs or individual mistakes).
 */
export async function getAnonymizedClassSignalsSummary(params: {
  space: LearningSpace;
  cohortType: 'minor' | 'adult';
  subject: string;
  topic: string;
}): Promise<string> {
  try {
    const { data } = await supabaseAdmin
      .from('class_signals')
      .select('confused_count, missed_concepts, aggregated_mastery, sample_size')
      .eq('space', params.space)
      .eq('cohort_type', params.cohortType)
      .eq('subject', params.subject)
      .eq('topic', params.topic)
      .maybeSingle();

    if (!data) return 'No aggregate confusion signals logged yet for this cohort.';
    const missed = Array.isArray(data.missed_concepts) ? data.missed_concepts.join(', ') : '';
    return `Cohort sample=${data.sample_size}, confused_taps=${data.confused_count}, avg_mastery=${data.aggregated_mastery}%${missed ? `, sticking_points=[${missed}]` : ''}`;
  } catch {
    return 'Aggregate class signals unavailable.';
  }
}

/**
 * Generates an AI Eddy question set for educator review ONLY (educator_approved = false).
 * Unapproved questions NEVER reach a live podcast session.
 */
export async function generateEducatorDraftEddyQuestions(params: {
  space: LearningSpace;
  subject: string;
  topic: string;
  taughtSummary: string;
}): Promise<ApprovedEddyQuestion[]> {
  const sys = buildEddySystemPrompt({
    space: params.space,
    subject: params.subject,
    topic: params.topic,
    taughtSummary: params.taughtSummary,
    anonymizedSignalsSummary: 'Educator pre-session review draft.',
  });

  const aiAttempt = await generateDirectTextWithFallback({
    systemPrompt: `${sys}\n\nReturn ONLY a JSON array of 4 short questions Eddy can ask Edina during the live class:
[{"questionType":"clarify|simplify|example|why|common-mistake|exam-link","question":"One short natural question","reaction":"Short natural reaction after Edina answers"}]`,
    userPrompt: `Draft 4 educator-reviewable Eddy questions grounded in: ${params.taughtSummary}`,
    temperature: 0.45,
  }).catch(() => ({ success: false as const, text: '' }));

  if (aiAttempt.success && aiAttempt.text) {
    try {
      const parsed = extractJsonPayload(aiAttempt.text);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.slice(0, 5).map((item: Record<string, unknown>, idx: number) => ({
          id: `draft-${Date.now()}-${idx}`,
          questionType: (String(item.questionType || 'clarify') as EddyQuestionType),
          question: sanitizeEdinaOutput(String(item.question || 'Can you explain that step once more?')),
          reaction: item.reaction ? sanitizeEdinaOutput(String(item.reaction)) : 'Got it, thank you Edina!',
        }));
      }
    } catch {
      // Fall back to curated reusable set
    }
  }

  return REUSABLE_APPROVED_EDDY_QUESTIONS.slice(0, 4).map((q, idx) => ({
    ...q,
    id: `draft-${Date.now()}-${idx}`,
  }));
}

/**
 * Orchestrator-only Eddy -> Edina conversational turn.
 * Draws ONLY from educator-approved lesson_plans.eddy_questions or REUSABLE_APPROVED_EDDY_QUESTIONS.
 * Never exposes individual learner data, never takes student input, never teaches from Eddy.
 */
export async function runOrchestratedPodcastTurn(params: {
  userIdForQuota: string;
  space: LearningSpace;
  ageBand: AgeBand;
  cohortType: 'minor' | 'adult';
  countryCode: string;
  gradeLevelName: string;
  subject: string;
  topic: string;
  existingTurns: PodcastTurnRecord[];
  approvedLessonQuestions?: ApprovedEddyQuestion[];
}): Promise<{
  eddyTurn: PodcastTurnRecord;
  edinaTurn: PodcastTurnRecord;
  signalsUsed: string;
}> {
  const signalsUsed = await getAnonymizedClassSignalsSummary({
    space: params.space,
    cohortType: params.cohortType,
    subject: params.subject,
    topic: params.topic,
  });

  const pool =
    params.approvedLessonQuestions && params.approvedLessonQuestions.length > 0
      ? params.approvedLessonQuestions
      : REUSABLE_APPROVED_EDDY_QUESTIONS;

  const usedEddyTexts = new Set(
    params.existingTurns.filter((t) => t.speaker === 'eddy').map((t) => t.text),
  );
  const picked =
    pool.find((q) => !usedEddyTexts.has(q.question)) ||
    REUSABLE_APPROVED_EDDY_QUESTIONS[params.existingTurns.length % REUSABLE_APPROVED_EDDY_QUESTIONS.length];

  const recentEdinaContext = params.existingTurns
    .filter((t) => t.speaker === 'edina')
    .slice(-2)
    .map((t) => t.text)
    .join('\n');

  const eddyTurn: PodcastTurnRecord = {
    id: `eddy-${Date.now()}`,
    speaker: 'eddy',
    name: 'Eddy (Thinker Boss)',
    text: picked.question,
    questionType: picked.questionType,
    createdAt: new Date().toISOString(),
  };

  const edinaResp = await runEdinaServerTurn({
    userId: params.userIdForQuota,
    space: params.space,
    ageBand: params.ageBand,
    countryCode: params.countryCode,
    gradeLevel: params.gradeLevelName,
    subject: params.subject,
    mode: 'virtual_class',
    curriculumContext: `LIVE PODCAST SESSION (${params.space}, ${params.cohortType} cohort).\nWhat Edina taught so far:\n${recentEdinaContext || params.topic}\nAnonymized class signal: ${signalsUsed}\nEddy (the student's curious mind) asked: "${picked.question}"\nAnswer Eddy warmly in a fresh, clear way in 2–4 sentences, then ask the real learners ONE short check question to verify they understood.`,
    userMessage: picked.question,
    temperature: 0.45,
  });

  const edinaText =
    edinaResp.text ||
    `Great question, Eddy! In ${params.topic}, think of it step by step: focus on the core rule first, test it on a simple example, and check your result. Quick check for our class: how would you explain that rule in one sentence?`;

  const edinaTurn: PodcastTurnRecord = {
    id: `edina-${Date.now() + 1}`,
    speaker: 'edina',
    name: 'Tutor Edina',
    text: edinaText,
    createdAt: new Date(Date.now() + 1).toISOString(),
  };

  return { eddyTurn, edinaTurn, signalsUsed };
}
