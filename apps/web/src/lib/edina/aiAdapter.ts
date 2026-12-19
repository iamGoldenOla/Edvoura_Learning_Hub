import { generateDirectTextWithFallback, extractJsonPayload } from '@/lib/ai/orchestrator';
import type { AgeBand, ExamSyllabus, LearningSpace, SnapStage } from '@/lib/edina/prompts/config';
import { buildEdinaSystemPrompt } from '@/lib/edina/prompts/config';
import {
  checkSafeguarding,
  detectPromptInjection,
  detectUnsafePersonalData,
  recordAndEscalateSafeguarding,
  sanitizeEdinaOutput,
} from '@/lib/edina/safety';
import { checkAndConsumeAiQuota } from '@/lib/edina/quota';

export type EdinaAdapterRequest = {
  userId: string;
  sessionId?: string | null;
  space: LearningSpace;
  ageBand: AgeBand;
  countryCode?: string;
  gradeLevel: string;
  subject: string;
  mode: 'virtual_class' | 'homework_help' | 'exam_drill' | 'revision_plan' | 'qa';
  snapStage?: SnapStage;
  examSyllabus?: ExamSyllabus | null;
  learnerName?: string | null;
  userMessage: string;
  curriculumContext?: string;
  temperature?: number;
  expectJson?: boolean;
};

export type EdinaAdapterResponse = {
  ok: boolean;
  blockedBy?: 'safeguarding' | 'injection' | 'pii' | 'quota';
  text: string;
  json?: unknown;
  provider: string;
  safeguardingTriggered?: boolean;
  helplines?: Array<{ label: string; contact: string }>;
};

/**
 * Server-only model-agnostic AI adapter for Tutor Edina.
 * Enforces safety, safeguarding, injection defense, PII filtering, and per-user quotas before any LLM call.
 */
export async function runEdinaServerTurn(req: EdinaAdapterRequest): Promise<EdinaAdapterResponse> {
  // 1. Safeguarding check FIRST (highest priority)
  const sg = checkSafeguarding(req.userMessage, req.countryCode || 'NG', req.ageBand);
  if (sg.triggered && sg.category && sg.severity && sg.warmResponse) {
    await recordAndEscalateSafeguarding({
      studentUserId: req.userId,
      sessionId: req.sessionId,
      space: req.space,
      ageBand: req.ageBand,
      category: sg.category,
      severity: sg.severity,
      triggerExcerpt: req.userMessage,
      countryCode: req.countryCode,
    });
    return {
      ok: true,
      blockedBy: 'safeguarding',
      text: sg.warmResponse,
      provider: 'edvoura-safeguarding-shield',
      safeguardingTriggered: true,
      helplines: sg.helplines,
    };
  }

  // 2. Prompt injection & jailbreak defense
  const injection = detectPromptInjection(req.userMessage);
  if (injection.blocked && injection.safeRedirect) {
    return {
      ok: true,
      blockedBy: 'injection',
      text: injection.safeRedirect,
      provider: 'edvoura-safety-filter',
    };
  }

  // 3. Personal data protection
  if (detectUnsafePersonalData(req.userMessage)) {
    return {
      ok: true,
      blockedBy: 'pii',
      text: 'For your safety on Edvoura, please do not share personal contact details, addresses, photos, or financial information here. Let us stay focused on your learning topic!',
      provider: 'edvoura-privacy-guard',
    };
  }

  // 4. Rate limit & token quota
  const quota = await checkAndConsumeAiQuota(req.userId);
  if (!quota.allowed) {
    return {
      ok: false,
      blockedBy: 'quota',
      text: quota.reason,
      provider: 'edvoura-quota-guard',
    };
  }

  // 5. Model call (Gemini / OpenRouter / Brewkeg fallback inside server-only orchestrator)
  const systemPrompt = buildEdinaSystemPrompt({
    space: req.space,
    gradeLevel: req.gradeLevel,
    subject: req.subject,
    mode: req.mode,
    snapStage: req.snapStage,
    examSyllabus: req.examSyllabus,
    learnerName: req.learnerName,
  });

  const userPrompt = [
    req.curriculumContext ? `CURRICULUM / LESSON CONTEXT:\n${req.curriculumContext}` : '',
    `LEARNER INPUT:\n${req.userMessage}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const result = await generateDirectTextWithFallback({
    systemPrompt,
    userPrompt,
    temperature: req.temperature ?? 0.4,
  }).catch(() => ({ success: false as const, text: '', provider: 'fallback' }));

  if (result.success && result.text?.trim()) {
    const cleanText = sanitizeEdinaOutput(result.text);
    if (req.expectJson) {
      try {
        const parsed = extractJsonPayload(cleanText);
        return {
          ok: true,
          text: cleanText,
          json: parsed,
          provider: result.provider || 'gemini',
        };
      } catch {
        // Fall through so caller can use structured deterministic fallback
      }
    }
    return {
      ok: true,
      text: cleanText,
      provider: result.provider || 'gemini',
    };
  }

  return {
    ok: false,
    text: '',
    provider: 'fallback-needed',
  };
}
