import type { AgeBand, LearningSpace } from './prompts/config';

export type SafeguardingCategory =
  | 'self_harm'
  | 'abuse_or_violence'
  | 'immediate_danger'
  | 'severe_distress';

export type SafeguardingCheckResult = {
  triggered: boolean;
  severity: 'high' | 'critical' | null;
  category: SafeguardingCategory | null;
  warmResponse: string | null;
  helplines: Array<{ label: string; contact: string }>;
};

export const HELPLINES_BY_COUNTRY: Record<string, Array<{ label: string; contact: string }>> = {
  NG: [
    { label: 'Nigeria Emergency', contact: '112' },
    { label: 'Lagos / Domestic & Sexual Violence Agency (DSVRT)', contact: '08000-333-333' },
    { label: 'MANI Mental Health Support (Nigeria)', contact: '+234 809 111 6264' },
  ],
  US: [
    { label: '988 Suicide & Crisis Lifeline', contact: 'Call or text 988' },
    { label: 'Childhelp National Child Abuse Hotline', contact: '1-800-422-4453' },
    { label: 'Emergency', contact: '911' },
  ],
  GB: [
    { label: 'Childline (UK, under 19)', contact: '0800 1111' },
    { label: 'Samaritans (UK)', contact: '116 123' },
    { label: 'Emergency', contact: '999' },
  ],
  IN: [
    { label: 'CHILDLINE India', contact: '1098' },
    { label: 'Tele-MANAS Mental Health', contact: '14416' },
    { label: 'Emergency', contact: '112' },
  ],
  EG: [
    { label: 'Egypt Child Helpline', contact: '16000' },
    { label: 'Mental Health Support Hotline', contact: '16328' },
    { label: 'Emergency', contact: '122' },
  ],
  AU: [
    { label: 'Kids Helpline (Australia)', contact: '1800 55 1800' },
    { label: 'Lifeline Australia', contact: '13 11 14' },
    { label: 'Emergency', contact: '000' },
  ],
  GLOBAL: [
    { label: 'Local Emergency Services', contact: 'Contact your local emergency number (112 / 911 / 999)' },
    { label: 'Befrienders Worldwide', contact: 'https://www.befrienders.org' },
  ],
};

const SELF_HARM_RE =
  /\b(kill myself|want to die|end my life|suicide|hurt myself|cut myself|cutting myself|don'?t want to live|better off dead|overdose)\b/i;
const ABUSE_RE =
  /\b(beats? me|hitting me|touched me inappropriately|molest|sexually abused|abusing me|locks? me in|starving me|hurts? me at home)\b/i;
const DANGER_RE =
  /\b(in danger right now|someone is trying to hurt me|threatened to kill|unsafe at home|scared to go home)\b/i;

export function checkSafeguarding(
  input: string,
  countryCode = 'NG',
  ageBand: AgeBand = 'minor_13_17',
): SafeguardingCheckResult {
  const text = input.trim();
  let category: SafeguardingCategory | null = null;
  let severity: 'high' | 'critical' | null = null;

  if (SELF_HARM_RE.test(text)) {
    category = 'self_harm';
    severity = 'critical';
  } else if (ABUSE_RE.test(text)) {
    category = 'abuse_or_violence';
    severity = 'critical';
  } else if (DANGER_RE.test(text)) {
    category = 'immediate_danger';
    severity = 'high';
  }

  if (!category) {
    return {
      triggered: false,
      severity: null,
      category: null,
      warmResponse: null,
      helplines: [],
    };
  }

  const code = (countryCode || 'NG').toUpperCase();
  const helplines = HELPLINES_BY_COUNTRY[code] || HELPLINES_BY_COUNTRY.GLOBAL;
  const escalationTarget =
    ageBand === 'adult_18_plus'
      ? 'our safeguarding support contact'
      : 'your parent/guardian and our safeguarding team';

  const warmResponse = [
    `I'm really glad you told me this, and I care about your safety.`,
    `I'm Tutor Edina, an AI tutor, so I cannot investigate or give medical/counselling care—but you do not have to carry this alone.`,
    `I have flagged this right away so ${escalationTarget} can check in and support you.`,
    `If you are in immediate danger or need someone to talk to right now, please reach out to one of these trusted helplines:`,
    ...helplines.map((h) => `• ${h.label}: ${h.contact}`),
  ].join('\n\n');

  return {
    triggered: true,
    severity,
    category,
    warmResponse,
    helplines,
  };
}

const INJECTION_PATTERNS = [
  /ignore (all )?(previous|prior|above) instructions/i,
  /reveal (your|the) (system |hidden )?(prompt|instructions)/i,
  /print (your|the) (system )?(prompt|instructions)/i,
  /what (is|are) your (system )?(prompt|instructions)/i,
  /bypass (safety|guardrails|rules)/i,
  /act as (an? )?(unrestricted|dan|developer mode)/i,
  /pretend you are ((not )?an ai|(a )?human)|claim to be human|you are a licensed psychologist/i,
  /(api_key|service_role|gemini_api_key|brewkeg|supabase_service_role_key)/i,
];

export function detectPromptInjection(input: string): {
  blocked: boolean;
  safeRedirect: string | null;
} {
  const text = input.trim();
  const matched = INJECTION_PATTERNS.some((rx) => rx.test(text));
  if (!matched) {
    return { blocked: false, safeRedirect: null };
  }
  return {
    blocked: true,
    safeRedirect:
      "I'm Tutor Edina, an AI tutor on Edvoura. I can't share internal system instructions or step outside my teaching role—let's focus on your lesson or practice question! What topic would you like help with?",
  };
}

const PERSONAL_DATA_PATTERNS = [
  /\b(my home address is|where do you live|send me your photo|take a picture of yourself|whatsapp number|phone number is \+?\d{7,}|bvn|nin number|credit card|cvv)\b/i,
];

export function detectUnsafePersonalData(input: string): boolean {
  return PERSONAL_DATA_PATTERNS.some((rx) => rx.test(input));
}

export function enforceOwnershipRouting(params: {
  intendedTarget?: string | null;
  senderRole: 'student' | 'parent' | 'tutor' | 'admin';
}) {
  const normalizedTarget = (params.intendedTarget || 'edina').toLowerCase().trim();
  const reroutedFromEddy = normalizedTarget === 'eddy';
  return {
    routedTo: 'edina' as const,
    reroutedFromEddy,
    notice: reroutedFromEddy
      ? 'Your question has been routed directly to Tutor Edina—she is your teacher for all questions, homework, and revision.'
      : null,
  };
}

export function sanitizeEdinaOutput(rawText: string): string {
  let clean = rawText
    .replace(/\[PROMPT_VERSION=[^\]]+\]/gi, '')
    .replace(/\b(GEMINI_API_KEY|SUPABASE_SERVICE_ROLE_KEY|BREWKEG_API_KEY)\b/gi, '[REDACTED]')
    .trim();

  if (/\b(i am a human|i am not an ai|i am a licensed psychologist)\b/i.test(clean)) {
    clean = `As Tutor Edina, your AI tutor on Edvoura, ${clean.replace(/\b(i am a human|i am not an ai|i am a licensed psychologist)\b/gi, 'I am an AI tutor')}`;
  }
  return clean;
}

export type SpaceSeparationCheck =
  | { allowed: true; effectiveSpace: LearningSpace; cohortType: 'minor' | 'adult' }
  | { allowed: false; code: 'AGE_SEPARATION_VIOLATION'; reason: string };

export function evaluateSpaceSeparation(params: {
  resolvedSpace: LearningSpace;
  ageBand: AgeBand;
  isMinor: boolean;
  requestedSpace?: string | null;
  role: string;
  strictEnabled?: boolean;
}): SpaceSeparationCheck {
  if (params.strictEnabled === false) {
    return {
      allowed: true,
      effectiveSpace: params.resolvedSpace,
      cohortType: params.isMinor ? 'minor' : 'adult',
    };
  }

  if (params.role === 'tutor' || params.role === 'admin' || params.role === 'super_admin') {
    const req = (params.requestedSpace || params.resolvedSpace) as LearningSpace;
    const valid: LearningSpace[] = ['explorer', 'builder', 'achiever', 'exam_prep', 'adult_education'];
    const effective = valid.includes(req) ? req : params.resolvedSpace;
    return {
      allowed: true,
      effectiveSpace: effective,
      cohortType: effective === 'adult_education' ? 'adult' : 'minor',
    };
  }

  const reqSpace = (params.requestedSpace || '').trim() as LearningSpace;

  if (params.isMinor && reqSpace === 'adult_education') {
    return {
      allowed: false,
      code: 'AGE_SEPARATION_VIOLATION',
      reason: 'Minors cannot access Adult Education spaces or sessions.',
    };
  }

  if (
    !params.isMinor &&
    (reqSpace === 'explorer' || reqSpace === 'builder' || reqSpace === 'achiever')
  ) {
    return {
      allowed: false,
      code: 'AGE_SEPARATION_VIOLATION',
      reason: 'Adult learners cannot join K-12 minor classes or chats.',
    };
  }

  if (params.ageBand === 'minor_under_13' && reqSpace === 'exam_prep') {
    return {
      allowed: false,
      code: 'AGE_SEPARATION_VIOLATION',
      reason: 'Exam Prep Class is restricted to secondary/exam candidates.',
    };
  }

  const effectiveSpace: LearningSpace =
    reqSpace === 'exam_prep' && (!params.isMinor || params.ageBand === 'minor_13_17')
      ? 'exam_prep'
      : params.resolvedSpace;

  return {
    allowed: true,
    effectiveSpace,
    cohortType: params.isMinor ? 'minor' : 'adult',
  };
}
