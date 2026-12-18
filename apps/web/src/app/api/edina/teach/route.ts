import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import {
  extractJsonPayload,
  generateDirectTextWithFallback,
  probeBrewkegGateway,
} from '@/lib/ai/orchestrator';
import {
  buildCuratedVirtualLesson,
  enrichLessonWithStudioModules,
  extractCleanConceptTerm,
  type EdinaVirtualLesson,
  type LearningStyleId,
} from '@/lib/edina/virtualLessonEngine';
import { researchConceptDeeply } from '@/lib/edina/deepResearch';
import { detectTopicDomain } from '@/lib/edina/mathWorkingsEngine';
import {
  findCurriculumWeekLesson,
  normalizeGradeCode,
} from '@/lib/curriculumPackLoader';

export type LessonNoteDraft = {
  topic: string;
  duration: string;
  objective: string;
  priorKnowledge: string;
  keyVocabulary: string;
  resources: string;
  differentiation: string;
  formativeAssessment: string;
  homework: string;
  safeguarding: string;
  reflection: string;
};

export type PhonicsBreakdown = {
  word: string;
  letterSounds: string[];
  syllables: string[];
  twoLetterFamily: string[];
  threeLetterFamily: string[];
  sentence: string;
  spokenGuide: string;
};

const SOUND_MAP: Record<string, string> = {
  a: 'ah',
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  e: 'eh',
  f: 'fff',
  g: 'guh',
  h: 'huh',
  i: 'ih',
  j: 'juh',
  k: 'kuh',
  l: 'lll',
  m: 'mmm',
  n: 'nnn',
  o: 'aw',
  p: 'puh',
  q: 'kwuh',
  r: 'rrr',
  s: 'sss',
  t: 'tuh',
  u: 'uh',
  v: 'vvv',
  w: 'wuh',
  x: 'ks',
  y: 'yuh',
  z: 'zzz',
};

function analyzePhonicsWord(rawInput: string): PhonicsBreakdown {
  const words = rawInput
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const stopWords = new Set(['how', 'do', 'i', 'read', 'spell', 'say', 'word', 'break', 'down', 'sound', 'out', 'the', 'what', 'is', 'form', 'letters']);
  const candidate = [...words].reverse().find((w) => !stopWords.has(w.toLowerCase())) || words[words.length - 1] || 'market';
  const clean = candidate.toLowerCase();

  const letters = clean.split('');
  const letterSounds = letters.map((ch) => `${ch.toUpperCase()} (${SOUND_MAP[ch] || ch})`);
  const matchedSyllables = clean.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?=[^aeiouy]|$))?/g) || [clean];
  const syllables = matchedSyllables.map((s) => s.toUpperCase());

  const vowel = letters.find((ch) => 'aeiou'.includes(ch)) || 'a';
  const twoLetterFamily = ['at', 'an', 'in', 'on', 'up', 'go'].slice(0, 4);
  if (vowel === 'a') {
    twoLetterFamily.splice(0, 4, 'at (a + t)', 'an (a + n)', 'am (a + m)', 'ma (m + a)');
  } else if (vowel === 'e') {
    twoLetterFamily.splice(0, 4, 'et (e + t)', 'en (e + n)', 'me (m + e)', 'we (w + e)');
  } else if (vowel === 'i') {
    twoLetterFamily.splice(0, 4, 'in (i + n)', 'it (i + t)', 'is (i + s)', 'if (i + f)');
  } else if (vowel === 'o') {
    twoLetterFamily.splice(0, 4, 'on (o + n)', 'of (o + f)', 'go (g + o)', 'to (t + o)');
  } else {
    twoLetterFamily.splice(0, 4, 'up (u + p)', 'us (u + s)', 'un (u + n)', 'ut (u + t)');
  }

  const threeLetterFamily =
    vowel === 'a'
      ? ['c + at = CAT', 'm + at = MAT', 'b + ag = BAG', 'm + an = MAN']
      : vowel === 'e'
      ? ['p + en = PEN', 't + en = TEN', 'b + ed = BED', 'n + et = NET']
      : vowel === 'i'
      ? ['p + in = PIN', 's + it = SIT', 'b + ig = BIG', 'w + in = WIN']
      : vowel === 'o'
      ? ['p + ot = POT', 'd + og = DOG', 'b + ox = BOX', 'h + ot = HOT']
      : ['s + un = SUN', 'c + up = CUP', 'b + us = BUS', 'r + un = RUN'];

  const sentence = `I can read and write the word "${clean}" clearly today.`;
  const spokenGuide = `Let us read ${clean} together slowly. Sound each letter: ${letterSounds.join(', ')}. Now blend the parts: ${syllables.join('. ')}. The word is ${clean}.`;

  return {
    word: clean.toUpperCase(),
    letterSounds,
    syllables,
    twoLetterFamily,
    threeLetterFamily,
    sentence,
    spokenGuide,
  };
}

async function buildMasterEducatorReply(params: {
  question: string;
  subject: string;
  gradeLevel: string;
  learnerTrack: string;
}) {
  const q = params.question.trim();
  const qLower = q.toLowerCase();
  const isAdult =
    params.learnerTrack === 'adult_literacy' || params.learnerTrack === 'adult_continuing';

  if (
    isAdult ||
    /\b(phonics|spell|pronounce|sound out|2 letter|3 letter|two letter|three letter|break down|word formation)\b/i.test(
      qLower
    )
  ) {
    const p = analyzePhonicsWord(q);
    const answer = [
      `Tutor Edina · Reading & Word Formation Guide`,
      ``,
      `Target Word: ${p.word}`,
      `1. Sound Each Letter: ${p.letterSounds.join('  •  ')}`,
      `2. Smooth Syllable Parts: ${p.syllables.join(' · ')}`,
      `3. Start From 2-Letter Sounds: ${p.twoLetterFamily.join(', ')}`,
      `4. Build 3-Letter Words: ${p.threeLetterFamily.join(', ')}`,
      ``,
      `Everyday Sentence: "${p.sentence}"`,
      `Try reading it aloud once slowly, then write the word twice without peeking.`,
    ].join('\n');

    return { answer, spokenSummary: p.spokenGuide, phonics: p };
  }

  const cleanTerm = extractCleanConceptTerm(q);
  const research = await researchConceptDeeply({
    term: cleanTerm,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
  });
  const synthesizedSummary =
    research.wikiSummary ||
    research.dictionaryDefinition ||
    research.ddgAbstract ||
    research.curriculumMatches[0]?.description ||
    null;

  const lesson = buildCuratedVirtualLesson({
    question: q,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    wikiExtract: synthesizedSummary,
  });

  return {
    answer: lesson.directAnswer,
    spokenSummary: lesson.directSpoken,
    researchSources: research.sourcesUsed,
    lesson,
  };
}

async function buildStructuredVirtualLesson(params: {
  question: string;
  subject: string;
  gradeLevel: string;
  learnerTrack: string;
  learningStyle: LearningStyleId;
  noteId?: string | null;
  termNumber?: number;
  weekNumber?: number;
}): Promise<EdinaVirtualLesson> {
  const cleanTerm = extractCleanConceptTerm(params.question);
  const research = await researchConceptDeeply({
    term: cleanTerm,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
  });
  const domainInfo = detectTopicDomain(params.question, params.subject);
  const extractedMatch = await findCurriculumWeekLesson({
    gradeCode: normalizeGradeCode(params.gradeLevel),
    noteId: params.noteId,
    subjectName: params.subject,
    termNumber: params.termNumber,
    weekNumber: params.weekNumber,
    topicQuery: params.question,
  });

  const curriculumDossier = extractedMatch
    ? [
        `OFFICIAL LESSON NOTE (${extractedMatch.subject.gradeName} · ${extractedMatch.subject.subjectName} · Term ${extractedMatch.lesson.term} Week ${extractedMatch.lesson.week}: ${extractedMatch.lesson.topic})`,
        extractedMatch.lesson.objectives.length
          ? `Lesson Objectives: ${extractedMatch.lesson.objectives.join(' | ')}`
          : '',
        extractedMatch.lesson.keyPoints.length
          ? `Core Board Notes: ${extractedMatch.lesson.keyPoints.join(' | ')}`
          : '',
        extractedMatch.lesson.examples.length
          ? `Worked Examples from Note: ${extractedMatch.lesson.examples.join(' | ')}`
          : '',
        extractedMatch.lesson.vocabulary.length
          ? `Key Vocabulary: ${extractedMatch.lesson.vocabulary.join(', ')}`
          : '',
        extractedMatch.lesson.evaluationQuestions.length
          ? `Evaluation Checks: ${extractedMatch.lesson.evaluationQuestions.join(' | ')}`
          : '',
        extractedMatch.lesson.noteExcerpt
          ? `Full Lesson Note Excerpt:\n${extractedMatch.lesson.noteExcerpt.slice(0, 1400)}`
          : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  const researchBlock = [
    curriculumDossier,
    domainInfo.mathSolution
      ? `MUST-INCLUDE WORKED MATH STEPS (${domainInfo.mathSolution.title}):\nExpression: ${domainInfo.mathSolution.expression}\nSteps: ${domainInfo.mathSolution.steps.join(' -> ')}\nCheck: ${domainInfo.mathSolution.verification}`
      : '',
    domainInfo.spellingInfo
      ? `MUST-INCLUDE SPELLING / PHONICS BREAKDOWN (${domainInfo.spellingInfo.word}): Syllables = ${domainInfo.spellingInfo.syllables.join(' · ')}. Rule: ${domainInfo.spellingInfo.spellingTip}`
      : '',
    research.dictionaryDefinition ? `Dictionary Meaning (${research.partOfSpeech || 'term'}): ${research.dictionaryDefinition}` : '',
    research.dictionaryExample ? `Usage Sentence: ${research.dictionaryExample}` : '',
    research.wikiSummary ? `Encyclopedia Knowledge: ${research.wikiSummary.slice(0, 650)}` : '',
    research.ddgAbstract ? `Additional Context: ${research.ddgAbstract.slice(0, 350)}` : '',
    research.curriculumMatches.length > 0
      ? `Edvoura Curriculum Notes:\n${research.curriculumMatches.map((m) => `- ${m.title} (${m.gradeName}): ${m.description}`).join('\n')}`
      : '',
    research.blueprintMustCover.length > 0
      ? `Key Syllabus Requirements: ${research.blueprintMustCover.join(' | ')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const styleDesc =
    params.learningStyle === 'theorist'
      ? 'Theorist (wants the why, clear rules, and underlying concept first before examples)'
      : params.learningStyle === 'builder'
      ? 'Builder (wants hands-on building blocks, fast concrete examples, and practical application)'
      : 'Practitioner (wants crisp repeatable patterns, drills, and test-ready habits)';

  const gradeDigitsMatch = params.gradeLevel.match(/(\d+)/);
  const gradeNum = gradeDigitsMatch ? Number.parseInt(gradeDigitsMatch[1], 10) : 5;
  const isEarlyPrimary = gradeNum >= 1 && gradeNum <= 3;

  const audienceNote =
    params.learnerTrack === 'adult_literacy'
      ? 'Learner is an adult building foundational reading/literacy skills. Keep tone deeply respectful, dignity-first, clear, short sentences, with spoken phonics or everyday examples.'
      : params.learnerTrack === 'exam_pod'
      ? 'Learner is preparing for high-stakes global exams (IGCSE/SAT/TOEFL/WAEC/JAMB). Include crisp definitions, common traps, and exam-ready practice.'
      : isEarlyPrimary
      ? `Learner is a young child in ${params.gradeLevel} (ages 6-8). Use VERY simple words and SMALL single/double-digit numbers under 20 (e.g., 8 - 3 = 5, 12 - 5 = 7 apples, crayons, toy blocks). NEVER use complex multi-hundred money sums or college jargon.`
      : `Learner level: ${params.gradeLevel}. Keep analogies globally relatable (apples, library books, museum tickets, train rides, sports points across cities like London, Toronto, Tokyo, Lagos, Sydney — NOT Nigeria-only).`;

  const slide2TitleHint = isEarlyPrimary
    ? '2. Solving Easy Examples Together'
    : '2. Step-by-Step Worked Rules';
  const slide3TitleHint = isEarlyPrimary
    ? '3. Everyday Fun Practice'
    : '3. Global Real-World Application';

  const aiAttempt = await generateDirectTextWithFallback({
    systemPrompt: `You are Tutor Edina — Edvoura's lead 21st-Century Global Master Educator, Child & Adolescent Developmental Psychologist, and Democratic Socratic Facilitator teaching scholars across Cambridge/UK, US/Canada, Singapore, Europe, and Africa. You synthesize the best methodologies of top global teachers and examiners: Concrete-Pictorial-Abstract mastery, cognitive scaffolding tailored to age, democratic curiosity, active spaced retrieval, and calm warmth so students understand ahead of live class. CRITICAL GROUNDING: Whenever OFFICIAL LESSON NOTE data is supplied in the dossier, base your Whiteboard Slides, Worked Examples, Reading Notebook passage, Eddy Podcast dialogue, and Quiz directly on that lesson note's exact objectives, facts, examples, and vocabulary! On EVERY slide, "spokenScript" MUST read and explain the EXACT corePoint, bullets, and workedExample written on that board so voice and whiteboard align 100%. If Mathematics, show explicit grade-calibrated steps. Return ONLY valid JSON (no markdown fence) matching this exact shape:
{
  "topic": "Short Lesson Title",
  "introCards": ["Card 1 greeting & naming the topic", "Card 2 matching ${styleDesc}", "Card 3 core real-life definition of ${cleanTerm}", "Card 4 practical hook before we inspect slides"],
  "slides": [
    { "title": "1. The Big Idea", "corePoint": "Clear accurate definition", "bullets": ["Point 1", "Point 2", "Point 3"], "workedExample": "Concrete worked example matching grade", "spokenScript": "Voice script reading and explaining the EXACT example and points on Slide 1 (2-3 sentences)" },
    { "title": "${slide2TitleHint}", "corePoint": "Step-by-step worked rule", "bullets": ["Step A", "Step B"], "workedExample": "Clear worked numerical or real example", "spokenScript": "Voice script walking through the EXACT steps and example written on Slide 2 (2-3 sentences)" },
    { "title": "${slide3TitleHint}", "corePoint": "Everyday application", "bullets": ["Global Application 1", "Helpful check tip"], "workedExample": "Simple practical example matching grade", "spokenScript": "Voice script narrating the EXACT example written on Slide 3 (2-3 sentences)" }
  ],
  "slideQuizQuestions": [
    { "question": "Clear Q1 testing slides", "options": ["Opt A", "Opt B", "Opt C", "Opt D"], "correctIndex": 0, "explanation": "Clear why" },
    { "question": "Clear Q2 testing slides", "options": ["Opt A", "Opt B", "Opt C", "Opt D"], "correctIndex": 1, "explanation": "Clear why" },
    { "question": "Clear Q3 testing application", "options": ["Opt A", "Opt B", "Opt C", "Opt D"], "correctIndex": 0, "explanation": "Clear why" }
  ],
  "visualBreakdown": [
    { "category": "Key Building Blocks", "items": [{ "label": "Part 1", "detail": "Short meaning", "example": "Clear example" }, { "label": "Part 2", "detail": "Short meaning", "example": "Clear example" }] }
  ],
  "shortRead": {
    "title": "Short Concept Reading",
    "passage": ["Paragraph 1 (2-3 sentences)", "Paragraph 2 (2-3 sentences)"],
    "checkQuestion": "Clear comprehension question on ${cleanTerm}",
    "options": ["Correct option", "Plausible distractor A", "Plausible distractor B"],
    "correctIndex": 0,
    "explanation": "Warm explanation"
  },
  "podcastTurns": [
    { "speaker": "eddy", "name": "Eddy", "text": "Studio Interview Host opening from Eddy introducing ${cleanTerm} and asking Tutor Edina Question 1: why it matters in everyday life and how to picture it clearly." },
    { "speaker": "edina", "name": "Tutor Edina", "text": "In-depth, clear, multi-sentence teacher response unpacking the core idea with a vivid global real-world example." },
    { "speaker": "eddy", "name": "Eddy", "text": "Sharp follow-up Interview Question 2 from Eddy challenging a common misconception, trap, or edge case in ${cleanTerm}!" },
    { "speaker": "edina", "name": "Tutor Edina", "text": "Authoritative, detailed teacher breakdown resolving that exact trap step by step." },
    { "speaker": "eddy", "name": "Eddy", "text": "Interview Question 3 from Eddy asking how a learner can quickly spot and test ${cleanTerm} on an exam or in real life." },
    { "speaker": "edina", "name": "Tutor Edina", "text": "In-depth golden checklist and crystal-clear takeaway that locks ${cleanTerm} in forever." },
    { "speaker": "eddy", "name": "Eddy", "text": "Energetic interviewer closing handing the mic to the student for the 10-question mastery quiz." }
  ],
  "practicalLab": {
    "title": "Hands-On Practice",
    "instruction": "Clear task asking the student to apply ${cleanTerm}",
    "hint": "Helpful hint",
    "starterPrompt": "Write your answer below:",
    "sampleAnswer": "Strong sample student answer",
    "expectedKeywords": []
  },
  "roundUp": {
    "takeaways": ["Takeaway 1", "Takeaway 2", "Takeaway 3"],
    "closingSpoken": "Warm encouraging wrap-up"
  }
}`,
    userPrompt: `Teach this topic in Virtual Classroom: "${params.question}"\nSubject: ${params.subject}\nLearning Style: ${styleDesc}\n${audienceNote}\n\nLIVE RESEARCH DOSSIER (${research.sourcesUsed.join(', ') || 'General'}):\n${researchBlock || cleanTerm}`,
    temperature: 0.4,
  }).catch(() => ({ success: false as const, text: '' }));

  const synthesizedSummary =
    research.wikiSummary ||
    research.dictionaryDefinition ||
    research.ddgAbstract ||
    research.curriculumMatches[0]?.description ||
    null;

  let fallback = buildCuratedVirtualLesson({
    question: params.question,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    style: params.learningStyle,
    wikiExtract:
      extractedMatch?.lesson.summary ||
      extractedMatch?.lesson.keyPoints.slice(0, 3).join(' ') ||
      synthesizedSummary,
  });

  if (extractedMatch) {
    const ml = extractedMatch.lesson;
    if (ml.keyPoints.length >= 2) {
      fallback = {
        ...fallback,
        slides: fallback.slides.map((sl, idx) =>
          idx === 0
            ? {
                ...sl,
                title: `1. ${ml.topic}`,
                corePoint: ml.objectives[0] || sl.corePoint,
                bullets: ml.keyPoints.slice(0, 3),
                workedExample: ml.examples[0] || sl.workedExample,
                spokenScript: `Welcome to ${extractedMatch.subject.subjectName} Term ${ml.term} Week ${ml.week}: ${ml.topic}. ${ml.objectives[0] || ''} ${ml.keyPoints.slice(0, 2).join(' ')}`.trim(),
              }
            : idx === 1 && ml.keyPoints.length >= 4
            ? {
                ...sl,
                bullets: ml.keyPoints.slice(3, 6),
                workedExample: ml.examples[1] || ml.examples[0] || sl.workedExample,
              }
            : sl
        ),
        shortRead: {
          ...fallback.shortRead,
          title: `${ml.topic} · Term ${ml.term} Week ${ml.week} Note`,
          passage: [
            ml.summary,
            ml.keyPoints.slice(0, 4).join(' '),
            ml.examples.length ? `Examples: ${ml.examples.slice(0, 2).join(' • ')}` : '',
          ].filter(Boolean),
        },
      };
    }
  }

  if (
    aiAttempt.success &&
    aiAttempt.text &&
    typeof aiAttempt.text === 'string'
  ) {
    try {
      const parsed = extractJsonPayload(aiAttempt.text) as Partial<EdinaVirtualLesson>;
      if (
        parsed &&
        typeof parsed.topic === 'string' &&
        Array.isArray(parsed.introCards) &&
        parsed.introCards.length >= 2 &&
        Array.isArray(parsed.slides) &&
        parsed.slides.length >= 1
      ) {
        return enrichLessonWithStudioModules({
          ...fallback,
          ...parsed,
          cleanConcept: cleanTerm,
          subject: params.subject,
          gradeLevel: params.gradeLevel,
          spokenWelcome: parsed.introCards.join(' '),
          visualBreakdown:
            Array.isArray(parsed.visualBreakdown) && parsed.visualBreakdown.length > 0
              ? parsed.visualBreakdown
              : fallback.visualBreakdown,
          shortRead:
            parsed.shortRead && Array.isArray(parsed.shortRead.options) && parsed.shortRead.options.length >= 2
              ? parsed.shortRead
              : fallback.shortRead,
          practicalLab:
            parsed.practicalLab && parsed.practicalLab.instruction
              ? parsed.practicalLab
              : fallback.practicalLab,
          roundUp:
            parsed.roundUp && Array.isArray(parsed.roundUp.takeaways) && parsed.roundUp.takeaways.length > 0
              ? parsed.roundUp
              : fallback.roundUp,
          directAnswer: `${parsed.topic}\n\n${parsed.slides[0]?.corePoint || parsed.introCards.join(' ')}`,
          directSpoken: parsed.introCards.join(' '),
        });
      }
    } catch {
      // Fall cleanly through to curated / Wikipedia-backed lesson
    }
  }

  if (fallback.directAnswer.includes('Start any explanation')) {
    const richExtract =
      research.wikiSummary ||
      research.ddgAbstract ||
      research.dictionaryDefinition ||
      research.curriculumMatches[0]?.description ||
      '';
    if (richExtract) {
      fallback = buildCuratedVirtualLesson({
        question: params.question,
        subject: params.subject,
        gradeLevel: params.gradeLevel,
        style: params.learningStyle,
        wikiExtract: richExtract,
      });
    }
  }

  return fallback;
}

function buildLessonNoteFallback(params: {
  className: string;
  topic: string;
  subject: string;
  duration: string;
}): LessonNoteDraft {
  const topic = params.topic.trim() || 'Core Concept';
  const grade = params.className.trim() || 'Primary / Secondary Class';
  const subject = params.subject.trim() || 'General Studies';
  const duration = params.duration.trim() || '45 mins';

  return {
    topic,
    duration,
    objective: `By the end of this ${duration} session, ${grade} learners will be able to: (1) explain ${topic} clearly in everyday words, (2) work through guided examples step by step without rushing, and (3) solve independent practice questions accurately.`,
    priorKnowledge: `Review the previous ${subject} foundation skills so every learner connects today's new concept (${topic}) to something familiar.`,
    keyVocabulary: `${topic}, Core Principle, Worked Step, Verification Check`,
    resources: `Live Google Meet Whiteboard, Interactive Math/STEM Visuals, LexiCore Vocabulary Cards, Student Workbook & Pencil`,
    differentiation: `Support: Provide guided sentence frames, concrete real-life analogies, and phonics/step-by-step scaffolding. Extension: Challenge fast finishers with a multi-step application question.`,
    formativeAssessment: `Cold-call mini check after Example 1, 2-minute whiteboard/chat pulse check before independent practice, and 3-question exit check.`,
    homework: `Complete 4 short guided practice exercises on ${topic} and upload clear step-by-step working in the Assignments Workspace for review in the 3D Correction Pod.`,
    safeguarding: `Maintain warm, respectful participation; ensure every learner receives encouraging feedback and clear camera/mic etiquette in live sessions.`,
    reflection: `Note which step caused hesitation during guided practice so tomorrow's warm-up or Correction Pod directly addresses that misconception.`,
  };
}

export async function GET(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (req.nextUrl.searchParams.get('probe') === '1') {
    const status = await probeBrewkegGateway();
    return NextResponse.json(status);
  }
  return NextResponse.json({ ok: true, service: 'edina-teach' });
}

export async function POST(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'teach' | 'lesson_note' | 'phonics' | 'virtual_classroom';
    question?: string;
    subject?: string;
    gradeLevel?: string;
    learnerTrack?: string;
    learningStyle?: LearningStyleId;
    className?: string;
    topic?: string;
    duration?: string;
    noteId?: string;
    term?: number;
    week?: number;
  };

  const action = body.action || 'teach';
  const subject = (body.subject || 'General Studies').trim();
  const gradeLevel =
    (body.gradeLevel || viewer.currentUser.learnerProfile?.gradeLevelName || 'Grade 5').trim();
  const learnerTrack = (body.learnerTrack || 'k12_ward').trim();
  const learningStyle: LearningStyleId =
    body.learningStyle === 'theorist' || body.learningStyle === 'practitioner'
      ? body.learningStyle
      : 'builder';

  // 1. Structured Phonics Breakdown
  if (action === 'phonics') {
    const p = analyzePhonicsWord(body.question || body.topic || 'market');
    return NextResponse.json({
      phonics: p,
      spokenSummary: p.spokenGuide,
    });
  }

  // 2. Virtual Classroom Full 7-Step Concept Session
  if (action === 'virtual_classroom') {
    const question = (body.topic || body.question || `${gradeLevel} Core Lesson`).trim();
    const lesson = await buildStructuredVirtualLesson({
      question,
      subject,
      gradeLevel,
      learnerTrack,
      learningStyle,
      noteId: body.noteId ?? null,
      termNumber: body.term,
      weekNumber: body.week,
    });
    return NextResponse.json({ lesson });
  }

  // 3. Tutor Lesson Note Authoring
  if (action === 'lesson_note') {
    const topic = (body.topic || body.question || '').trim();
    const className = (body.className || gradeLevel).trim();
    const duration = (body.duration || '45 mins').trim();

    if (!topic) {
      return NextResponse.json({ error: 'Please enter a lesson topic first.' }, { status: 400 });
    }

    const aiNoteAttempt = await generateDirectTextWithFallback({
      systemPrompt:
        'You are Tutor Edina, a master educator with over 100 years of classroom experience across all subjects and ages. Write clear, practical, warm, jargon-free lesson plans. Return strict JSON ONLY with keys: topic, duration, objective, priorKnowledge, keyVocabulary, resources, differentiation, formativeAssessment, homework, safeguarding, reflection.',
      userPrompt: `Class: ${className}\nSubject: ${subject}\nTopic: ${topic}\nDuration: ${duration}\nCreate a complete ready-to-teach lesson plan with real examples and pupil support tips.`,
      temperature: 0.4,
    }).catch(() => ({ success: false as const, text: '' }));

    if (aiNoteAttempt.success && aiNoteAttempt.text) {
      try {
        const parsed = extractJsonPayload(aiNoteAttempt.text) as Partial<LessonNoteDraft>;
        const fallback = buildLessonNoteFallback({ className, topic, subject, duration });
        return NextResponse.json({
          lessonNote: { ...fallback, ...parsed },
        });
      } catch {
        // Continue to fallback generator below
      }
    }

    return NextResponse.json({
      lessonNote: buildLessonNoteFallback({ className, topic, subject, duration }),
    });
  }

  // 4. Teaching Any Concept on Any Subject (Python FastAPI -> OpenRouter/OpenAI/Gemini -> Curated & Wiki Concept Engine)
  const question = (body.question || '').trim();
  if (!question) {
    return NextResponse.json({ error: 'Please ask a question or topic.' }, { status: 400 });
  }

  const pyUrl = process.env.EDVOURA_PYTHON_TUTOR_URL;
  if (pyUrl && learnerTrack === 'adult_literacy') {
    try {
      const pyRes = await fetch(`${pyUrl.replace(/\/$/, '')}/edina/teach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          subject,
          grade_label: gradeLevel,
          learner_track: learnerTrack,
          mode: 'phonics',
        }),
      });
      if (pyRes.ok) {
        const pyJson = await pyRes.json();
        return NextResponse.json(pyJson);
      }
    } catch {
      // Seamless continuation if sidecar is asleep
    }
  }

  const audienceNote =
    learnerTrack === 'adult_literacy'
      ? 'Teaching an adult learning foundational reading & writing: be warm, dignified, never childish. Break words down step-by-step from 2-letter sounds to 3-letter words to full syllables.'
      : learnerTrack === 'adult_continuing'
      ? 'Teaching an adult learner: clear, respectful, real-world reading & communication examples.'
      : learnerTrack === 'exam_pod'
      ? 'Coaching a student for WAEC/JAMB/IGCSE/SAT/TOEFL: highlight examiner traps, high-speed strategy, and a realistic practice check.'
      : `Teaching a ${gradeLevel} student: warm, crystal-clear everyday analogies, worked steps, and one friendly question at the end.`;

  const directAiAttempt = await generateDirectTextWithFallback({
    systemPrompt: `You are Tutor Edina, a warm, brilliant international teacher serving students globally across UK, North America, Asia, Australia, and Africa. Answer the EXACT question asked clearly in plain friendly teacher prose (NEVER return JSON objects, braces, code blocks, or metadata fields!). If asked a Math concept like subtraction, ALWAYS show concrete grade-appropriate numerical steps and worked examples matching ${gradeLevel} (for Grades 1-3 keep numbers simple like 8 - 3 = 5 and 12 - 5 = 7; for Grades 4+ show column steps & verification). Use globally varied everyday examples (apples, library books, London, Tokyo, Toronto, Lagos — never confine examples to one country). ${audienceNote} End with 1 encouraging quick check question.`,
    userPrompt: `Subject: ${subject}\nQuestion/Topic: ${question}`,
    temperature: 0.4,
  }).catch(() => ({ success: false as const, text: '' }));

  if (directAiAttempt.success && directAiAttempt.text) {
    let readableText = directAiAttempt.text.trim();
    // Guard against any LLM returning wrapped JSON like { "tutor_name": ..., "response": "..." }
    if (/^\s*(```(?:json)?\s*)?\{[\s\S]*\}\s*(```)?\s*$/i.test(readableText)) {
      try {
        const unwrapped = extractJsonPayload(readableText) as Record<string, unknown>;
        const extracted =
          unwrapped?.response ||
          unwrapped?.answer ||
          unwrapped?.explanation ||
          unwrapped?.content ||
          unwrapped?.text;
        if (typeof extracted === 'string' && extracted.trim()) {
          readableText = extracted.trim();
        }
      } catch {
        // Keep cleaned text if not valid JSON
      }
    }
    const cleanSpoken = readableText
      .replace(/[*#_`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return NextResponse.json(
      { answer: readableText, spokenSummary: cleanSpoken },
      { headers: { 'x-edina-provider': directAiAttempt.provider || 'ai' } }
    );
  }

  return NextResponse.json(
    await buildMasterEducatorReply({ question, subject, gradeLevel, learnerTrack })
  );
}
