import { findCurriculumWeekLesson, normalizeGradeCode } from '@/lib/curriculumPackLoader';
import { buildCuratedVirtualLesson, extractCleanConceptTerm } from '@/lib/edina/virtualLessonEngine';
import { detectTopicDomain } from '@/lib/edina/mathWorkingsEngine';
import { runEdinaServerTurn } from '@/lib/edina/aiAdapter';
import type { AgeBand, LearningSpace, SnapStage } from '@/lib/edina/prompts/config';

export type SnapCheckQuestion = {
  prompt: string;
  options: string[];
  correctIndex: number;
  misconceptionHints: string[];
  explanation: string;
};

export type SnapStageContent = {
  stage: SnapStage;
  title: string;
  teacherScript: string;
  boardNotes: string[];
  workedExample?: string;
  checkQuestion: SnapCheckQuestion;
};

export type SnapLessonPackage = {
  topic: string;
  subject: string;
  gradeLevel: string;
  space: LearningSpace;
  aiDisclosure: string;
  readAhead: {
    summary: string;
    keyTerms: Array<{ term: string; meaning: string }>;
    prepQuestion: string;
  };
  stages: Record<SnapStage, SnapStageContent>;
  closing: {
    summary: string[];
    reviewPrompt: string;
    nextLessonPreview: string;
  };
};

export async function generateSnapLessonPackage(params: {
  userId: string;
  space: LearningSpace;
  ageBand: AgeBand;
  countryCode: string;
  gradeLevel: string;
  subject: string;
  topic: string;
  learnerName?: string | null;
}): Promise<SnapLessonPackage> {
  const cleanTopic = extractCleanConceptTerm(params.topic || `${params.subject} Core Concept`);
  const gradeCode = normalizeGradeCode(params.gradeLevel);
  const weekLesson = await findCurriculumWeekLesson({
    gradeCode,
    subjectName: params.subject,
    topicQuery: cleanTopic,
  }).catch(() => null);

  const domain = detectTopicDomain(cleanTopic, params.subject);

  const curriculumContext = weekLesson
    ? [
        `OFFICIAL CURRICULUM NOTE: ${weekLesson.subject.gradeName} · ${weekLesson.subject.subjectName} · Term ${weekLesson.lesson.term} Week ${weekLesson.lesson.week}: ${weekLesson.lesson.topic}`,
        weekLesson.lesson.objectives.length
          ? `Objectives: ${weekLesson.lesson.objectives.join(' | ')}`
          : '',
        weekLesson.lesson.keyPoints.length
          ? `Key Points: ${weekLesson.lesson.keyPoints.join(' | ')}`
          : '',
        weekLesson.lesson.examples.length
          ? `Examples: ${weekLesson.lesson.examples.join(' | ')}`
          : '',
        weekLesson.lesson.vocabulary.length
          ? `Vocabulary: ${weekLesson.lesson.vocabulary.join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  const fallbackLesson = buildCuratedVirtualLesson({
    question: cleanTopic,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    wikiExtract:
      weekLesson?.lesson.summary ||
      weekLesson?.lesson.keyPoints.slice(0, 3).join(' ') ||
      null,
  });

  const aiResp = await runEdinaServerTurn({
    userId: params.userId,
    space: params.space,
    ageBand: params.ageBand,
    countryCode: params.countryCode,
    gradeLevel: params.gradeLevel,
    subject: params.subject,
    mode: 'virtual_class',
    snapStage: 'story',
    learnerName: params.learnerName,
    curriculumContext,
    expectJson: true,
    temperature: 0.35,
    userMessage: `Build a complete SNAP (Story, Need, Answer, Proof) Virtual Class lesson package for "${cleanTopic}" in ${params.subject}.
Return ONLY valid JSON (no markdown fences) with exact keys:
{
  "readAhead": {
    "summary": "2-3 sentence preview learners read before class",
    "keyTerms": [{"term": "Term 1", "meaning": "Clear definition"}, {"term": "Term 2", "meaning": "Clear definition"}],
    "prepQuestion": "1 short curiosity question before class"
  },
  "stages": {
    "story": {
      "title": "Story Hook",
      "teacherScript": "2-3 sentence relatable story or puzzle",
      "boardNotes": ["Bullet 1", "Bullet 2"],
      "checkQuestion": {
        "prompt": "Quick check question",
        "options": ["Option A", "Option B", "Option C"],
        "correctIndex": 0,
        "misconceptionHints": ["Why A/B/C might be confused"],
        "explanation": "Why the right answer works"
      }
    },
    "need": {
      "title": "Why It Matters & Prior Knowledge",
      "teacherScript": "Connect prior learning to real life",
      "boardNotes": ["Prior skill", "Real-world need"],
      "checkQuestion": { "prompt": "...", "options": ["...", "...", "..."], "correctIndex": 0, "misconceptionHints": ["..."], "explanation": "..." }
    },
    "answer": {
      "title": "Step-by-Step Core Concept",
      "teacherScript": "Clear step-by-step explanation referencing read-ahead",
      "boardNotes": ["Rule 1", "Rule 2", "Worked step"],
      "workedExample": "Concrete worked example calibrated to space",
      "checkQuestion": { "prompt": "...", "options": ["...", "...", "..."], "correctIndex": 0, "misconceptionHints": ["..."], "explanation": "..." }
    },
    "proof": {
      "title": "Teach It Back & Exit Ticket",
      "teacherScript": "Feynman teach-back prompt + exit check",
      "boardNotes": ["Key formula/rule", "Common pitfall to avoid"],
      "checkQuestion": { "prompt": "...", "options": ["...", "...", "..."], "correctIndex": 0, "misconceptionHints": ["..."], "explanation": "..." }
    }
  },
  "closing": {
    "summary": ["Takeaway 1", "Takeaway 2", "Takeaway 3"],
    "reviewPrompt": "What to review in 48 hours",
    "nextLessonPreview": "Preview of what comes next"
  }
}`,
  });

  if (aiResp.ok && aiResp.json && typeof aiResp.json === 'object') {
    const j = aiResp.json as Partial<SnapLessonPackage>;
    if (j.readAhead && j.stages?.story && j.stages?.need && j.stages?.answer && j.stages?.proof) {
      return {
        topic: cleanTopic,
        subject: params.subject,
        gradeLevel: params.gradeLevel,
        space: params.space,
        aiDisclosure: 'Tutor Edina (AI Tutor · Grounded in Edvoura Curriculum)',
        readAhead: j.readAhead,
        stages: j.stages,
        closing: j.closing || {
          summary: fallbackLesson.roundUp.takeaways,
          reviewPrompt: `Revisit ${cleanTopic} in 2 days with a 3-minute recall check.`,
          nextLessonPreview: `Next: applying ${cleanTopic} to multi-step ${params.subject} challenges.`,
        },
      };
    }
  }

  // Deterministic curriculum-backed SNAP fallback (zero network dependency)
  const slide0 = fallbackLesson.slides[0];
  const slide1 = fallbackLesson.slides[1] || slide0;
  const q0 = fallbackLesson.slideQuizQuestions[0];
  const q1 = fallbackLesson.slideQuizQuestions[1] || q0;
  const q2 = fallbackLesson.slideQuizQuestions[2] || q0;

  const isAdult = params.space === 'adult_education';
  const storyHook = isAdult
    ? `Consider a practical situation at work or home where ${cleanTopic} helps you make a clear, accurate decision.`
    : `Imagine you are solving a real puzzle in Lagos or London today using ${cleanTopic}!`;

  return {
    topic: cleanTopic,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    space: params.space,
    aiDisclosure: 'Tutor Edina (AI Tutor · Grounded in Edvoura Curriculum)',
    readAhead: {
      summary:
        weekLesson?.lesson.summary ||
        `Before class, preview the core meaning of ${cleanTopic} and notice how it connects to what you already know in ${params.subject}.`,
      keyTerms:
        weekLesson?.lesson.vocabulary.slice(0, 4).map((v) => ({
          term: v,
          meaning: `Core ${params.subject} term used in ${cleanTopic}.`,
        })) || [
          { term: cleanTopic, meaning: slide0?.corePoint || `Central idea of this ${params.subject} lesson.` },
          { term: 'Worked Check', meaning: 'Verifying every step before moving to the next.' },
        ],
      prepQuestion: `Where have you noticed ${cleanTopic} in everyday life before today?`,
    },
    stages: {
      story: {
        stage: 'story',
        title: `1. Story · Discovering ${cleanTopic}`,
        teacherScript: `${storyHook} ${slide0?.corePoint || ''}`.trim(),
        boardNotes: [
          `Topic: ${cleanTopic}`,
          ...(weekLesson?.lesson.objectives.slice(0, 2) || slide0?.bullets.slice(0, 2) || []),
        ],
        checkQuestion: {
          prompt: q0?.question || `Which statement best describes the core idea of ${cleanTopic}?`,
          options: q0?.options.slice(0, 3) || [
            slide0?.corePoint || `${cleanTopic} follows clear, testable steps.`,
            'It has no pattern or rule.',
            'It only applies in one country.',
          ],
          correctIndex: q0 ? Math.min(2, q0.correctIndex) : 0,
          misconceptionHints: [
            'Look back at the board note: focus on what makes the rule work every time.',
          ],
          explanation: q0?.explanation || 'Spotting the underlying rule helps you apply it to new problems.',
        },
      },
      need: {
        stage: 'need',
        title: '2. Need · Why It Matters & Prior Knowledge',
        teacherScript: `Before we go deeper, let us connect ${cleanTopic} to what you already know in ${params.subject}. Knowing this saves time and prevents common mistakes.`,
        boardNotes: [
          `Prior link: foundational ${params.subject} reasoning`,
          `Why it matters: real-world problem solving & exam accuracy`,
        ],
        checkQuestion: {
          prompt: q1?.question || `Why do we check prior steps before solving a harder ${cleanTopic} problem?`,
          options: q1?.options.slice(0, 3) || [
            'To catch small errors early and build on a solid foundation',
            'To skip reading the question',
            'Because checking steps is optional',
          ],
          correctIndex: q1 ? Math.min(2, q1.correctIndex) : 0,
          misconceptionHints: ['Remember Rosenshine’s rule: small verified steps beat rushing.'],
          explanation: q1?.explanation || 'Connecting to prior knowledge prevents careless slips.',
        },
      },
      answer: {
        stage: 'answer',
        title: '3. Answer · Guided Step-by-Step Teaching',
        teacherScript:
          domain.mathSolution
            ? `${domain.mathSolution.title}: ${domain.mathSolution.steps.join(' -> ')}`
            : slide1?.spokenScript || slide0?.spokenScript || `Let us walk through ${cleanTopic} step by step.`,
        boardNotes:
          domain.mathSolution?.steps ||
          weekLesson?.lesson.keyPoints.slice(0, 3) ||
          slide1?.bullets || [cleanTopic],
        workedExample:
          domain.mathSolution?.expression ||
          weekLesson?.lesson.examples[0] ||
          slide1?.workedExample ||
          slide0?.workedExample,
        checkQuestion: {
          prompt: q2?.question || `In our worked example for ${cleanTopic}, what comes right after identifying what is given?`,
          options: q2?.options.slice(0, 3) || [
            'Apply one clear rule/step at a time and check the result',
            'Guess the final answer without writing steps',
            'Ignore units and conditions',
          ],
          correctIndex: q2 ? Math.min(2, q2.correctIndex) : 0,
          misconceptionHints: ['Avoid jumping straight to the answer—write one clean step at a time.'],
          explanation: q2?.explanation || 'Step-by-step working makes errors easy to spot and fix.',
        },
      },
      proof: {
        stage: 'proof',
        title: '4. Proof · Teach It Back & Exit Ticket',
        teacherScript: `Now it is your turn (Feynman check)! Explain ${cleanTopic} in your own words in the box below, and complete the exit check to lock in your mastery.`,
        boardNotes: [
          `Explain ${cleanTopic} simply in 1–2 sentences`,
          'Complete the exit check to record mastery',
        ],
        checkQuestion: {
          prompt: `Exit Check: If a friend felt stuck on ${cleanTopic}, which advice is most helpful?`,
          options: [
            'Break the problem into small steps, test with a simple example, and check the result',
            'Memorize one answer without knowing why it works',
            'Skip the topic and never revisit it',
          ],
          correctIndex: 0,
          misconceptionHints: ['True mastery means knowing WHY a step works, not memorizing blindly.'],
          explanation: 'Teaching or explaining the method proves you truly understand the concept.',
        },
      },
    },
    closing: {
      summary: fallbackLesson.roundUp.takeaways,
      reviewPrompt: `Scheduled spaced review: revisit ${cleanTopic} in 2 days and again in 7 days.`,
      nextLessonPreview: `Next class builds directly on ${cleanTopic} with deeper ${params.subject} applications.`,
    },
  };
}
