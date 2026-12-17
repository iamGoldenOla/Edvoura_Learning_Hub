import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';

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

function buildMasterEducatorReply(params: {
  question: string;
  subject: string;
  gradeLevel: string;
  learnerTrack: string;
}) {
  const q = params.question.trim();
  const qLower = q.toLowerCase();
  const isAdult =
    params.learnerTrack === 'adult_literacy' || params.learnerTrack === 'adult_continuing';
  const isExam = params.learnerTrack === 'exam_pod';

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

  if (/fraction|decimal|percent|ratio/i.test(qLower)) {
    const answer = isExam
      ? `Tutor Edina · High-Speed Exam Method\n\nWhen tackling fractions, ratios, or percentages under timed exam conditions:\n1. Put everything over a clean common denominator or convert key benchmarks fast (1/2 = 50%, 1/4 = 25%, 1/5 = 20%, 1/8 = 12.5%).\n2. Never add denominators across fractions — scale numerators first.\n3. Common Trap Check: Watch whether the question asks for "percentage increase" vs "percentage of the original".\n\nQuick Check: If a price rises from ₦800 to ₦1,000, what is the percentage increase?`
      : `Tutor Edina · Clear Way to Master Fractions\n\nThink of a fraction like slicing a whole loaf of bread into equal shares:\n1. Bottom Number (Denominator): How many equal slices make the whole.\n2. Top Number (Numerator): How many slices you actually pick up.\n3. Golden Rule: Only add or compare slices when the slice sizes (denominators) match!\n\nPractice Check: If you eat 2 out of 8 equal slices, how much is left as a simplified fraction?`;
    return {
      answer,
      spokenSummary:
        'A fraction names equal parts of a whole. Always make the bottom numbers match before adding or subtracting slices.',
    };
  }

  if (/photosynthesis|osmosis|cell|force|energy|atom|biology|chemistry|physics|science/i.test(qLower)) {
    const answer = `Tutor Edina · Understanding ${q}\n\n1. The Big Idea: Every scientific law tracks cause and effect — what goes in, what changes, and what comes out.\n2. Real-Life Picture: Imagine your kitchen or garden working step by step: raw materials enter, energy powers the change, and a useful product leaves.\n3. Exam Habit: State the clear definition first, name the key conditions, then give one concrete everyday example.\n\nQuick Check: In one clear sentence, what is the main job or energy change happening here?`;
    return {
      answer,
      spokenSummary: `Let us look at ${q} in ${params.subject}. Focus on what goes in, what changes inside, and the clear real-world example.`,
    };
  }

  if (/essay|paragraph|grammar|comprehension|letter|writing|noun|verb|sentence/i.test(qLower)) {
    const answer = `Tutor Edina · Writing & Language Craft\n\n1. One Clear Thought Per Sentence: Say who is doing what clearly before adding extra detail.\n2. Paragraph Builder (P-E-E): Point (state your idea) -> Evidence (give a real example) -> Explain (show why it matters).\n3. Polish Before Finishing: Read your sentence aloud to catch missing punctuation or repeated words.\n\nTry Now: Write one crisp opening topic sentence for "${q}" and I will check it with you!`;
    return {
      answer,
      spokenSummary:
        'Strong writing starts with one clear idea per sentence. Open with your main point, support it with one clear example, then read it aloud to check flow.',
    };
  }

  const answer = [
    `Tutor Edina · ${params.gradeLevel} (${params.subject})`,
    ``,
    `1. Core Meaning: "${q}" works by following clear cause-and-effect steps from what you already know to the new result.`,
    `2. Simple Analogy: Picture building a staircase — you never jump from step 1 to step 4; each small line locks cleanly onto the one before it.`,
    `3. Step-by-Step Habit:`,
    `   • Underline what the question gives you.`,
    `   • Write one clean working step per line.`,
    `   • Check whether your answer makes practical common sense.`,
    ``,
    isExam
      ? `Exam Strategy: Eliminate obviously impossible choices first and verify units before picking an option.`
      : `Quick Check: Try explaining the very first step of "${q}" back to me in your own words!`,
  ].join('\n');

  return {
    answer,
    spokenSummary: `Here is how to master ${q} in ${params.subject}. Underline what you know first, work one clean step per line, and check if the final answer makes sense.`,
  };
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

export async function POST(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'teach' | 'lesson_note' | 'phonics';
    question?: string;
    subject?: string;
    gradeLevel?: string;
    learnerTrack?: string;
    className?: string;
    topic?: string;
    duration?: string;
  };

  const action = body.action || 'teach';
  const subject = (body.subject || 'General Studies').trim();
  const gradeLevel =
    (body.gradeLevel || viewer.currentUser.learnerProfile?.gradeLevelName || 'Grade 5').trim();
  const learnerTrack = (body.learnerTrack || 'k12_ward').trim();

  // 1. Structured Phonics Breakdown
  if (action === 'phonics') {
    const p = analyzePhonicsWord(body.question || body.topic || 'market');
    return NextResponse.json({
      phonics: p,
      spokenSummary: p.spokenGuide,
    });
  }

  // 2. Tutor Lesson Note Authoring
  if (action === 'lesson_note') {
    const topic = (body.topic || body.question || '').trim();
    const className = (body.className || gradeLevel).trim();
    const duration = (body.duration || '45 mins').trim();

    if (!topic) {
      return NextResponse.json({ error: 'Please enter a lesson topic first.' }, { status: 400 });
    }

    const openAiKey = process.env.OPENAI_API_KEY;
    if (openAiKey) {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            response_format: { type: 'json_object' },
            temperature: 0.4,
            messages: [
              {
                role: 'system',
                content:
                  'You are Tutor Edina, a master educator with over 100 years of classroom experience across all subjects and ages. Write clear, practical, warm, jargon-free lesson plans. Return strict JSON with keys: topic, duration, objective, priorKnowledge, keyVocabulary, resources, differentiation, formativeAssessment, homework, safeguarding, reflection.',
              },
              {
                role: 'user',
                content: `Class: ${className}\nSubject: ${subject}\nTopic: ${topic}\nDuration: ${duration}\nCreate a complete ready-to-teach lesson plan with real examples and pupil support tips.`,
              },
            ],
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = json.choices?.[0]?.message?.content;
          if (content) {
            const parsed = JSON.parse(content) as Partial<LessonNoteDraft>;
            const fallback = buildLessonNoteFallback({ className, topic, subject, duration });
            return NextResponse.json({
              lessonNote: { ...fallback, ...parsed },
            });
          }
        }
      } catch {
        // Continue cleanly to structured local generator
      }
    }

    return NextResponse.json({
      lessonNote: buildLessonNoteFallback({ className, topic, subject, duration }),
    });
  }

  // 3. Teaching Any Concept on Any Subject (Python FastAPI -> OpenAI Master Prompt -> Rich Engine)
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

  const openAiKey = process.env.OPENAI_API_KEY;
  if (openAiKey) {
    try {
      const audienceNote =
        learnerTrack === 'adult_literacy'
          ? 'Teaching an adult learning foundational reading & writing: be warm, dignified, never childish. Break words down step-by-step from 2-letter sounds to 3-letter words to full syllables.'
          : learnerTrack === 'adult_continuing'
          ? 'Teaching an adult learner: clear, respectful, real-world reading & communication examples.'
          : learnerTrack === 'exam_pod'
          ? 'Coaching a student for WAEC/JAMB/IGCSE/SAT/TOEFL: highlight examiner traps, high-speed strategy, and a realistic practice check.'
          : `Teaching a ${gradeLevel} student: warm, crystal-clear everyday analogies, worked steps, and one friendly question at the end.`;

      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.45,
          messages: [
            {
              role: 'system',
              content: `You are Tutor Edina, an extraordinarily wise, warm, patient master teacher with over 100 years of classroom experience across Mathematics, English, Phonics, Sciences, and Global Exams. NEVER mention AI, prompts, models, APIs, or technical jargon — speak directly as their human teacher Tutor Edina. ${audienceNote} Keep answers well-structured with numbered steps, real everyday examples, and end with 1 quick check question.`,
            },
            {
              role: 'user',
              content: `Subject: ${subject}\nQuestion/Topic: ${question}`,
            },
          ],
        }),
      });
      if (aiRes.ok) {
        const json = (await aiRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const answer = json.choices?.[0]?.message?.content?.trim();
        if (answer) {
          const cleanSpoken = answer
            .replace(/[*#_`]/g, '')
            .replace(/\s+/g, ' ')
            .slice(0, 320);
          return NextResponse.json({ answer, spokenSummary: cleanSpoken });
        }
      }
    } catch {
      // Seamless continuation to built-in teacher engine
    }
  }

  return NextResponse.json(
    buildMasterEducatorReply({ question, subject, gradeLevel, learnerTrack })
  );
}
