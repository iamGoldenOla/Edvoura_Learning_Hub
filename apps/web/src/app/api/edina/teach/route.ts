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
      ? `Good question — let us master fractions, ratios, and percentages at exam speed.\n\n1. Convert key benchmarks mentally fast: 1/2 = 50%, 1/4 = 25%, 1/5 = 20%, and 1/8 = 12.5%.\n2. Never add denominators directly — find a common denominator and scale numerators first.\n3. Watch for percentage traps: always ask whether the question wants the increase or the new total.\n\nQuick Check: If a textbook rises from ₦800 to ₦1,000, what is the percentage increase?`
      : `Let us walk through this together! Imagine slicing a fresh loaf of bread into equal pieces:\n\n1. The Bottom Number (Denominator) tells us how many equal slices make one whole loaf.\n2. The Top Number (Numerator) tells us how many slices we actually pick up.\n3. Golden Rule: Only add or compare slices when the slice sizes match.\n\nLet us check together: If you share 2 out of 8 equal slices, what fraction of the loaf is left?`;
    return {
      answer,
      spokenSummary: isExam
        ? 'Good question. Let us master fractions and percentages for exams. First, memorize fast conversions like one half is fifty percent and one quarter is twenty five percent. Second, never add denominators directly. Always match bottom numbers first. Quick check: if a book rises from 800 naira to 1000 naira, what is the percentage increase?'
        : 'Let us walk through fractions together. Picture slicing a fresh loaf of bread into equal pieces. The bottom number tells you how many equal slices make one whole loaf. The top number tells you how many slices you pick up. Remember, always make sure the bottom numbers match before adding slices. Now try this check: if you share 2 out of 8 equal slices, how much is left?',
    };
  }

  if (/photosynthesis|osmosis|cell|force|energy|atom|biology|chemistry|physics|science/i.test(qLower)) {
    const answer = `Let us explore "${q}" just as we do in our classroom lab:\n\n1. The Big Idea: Every scientific process follows clear cause and effect — raw materials go in, energy drives a change, and something useful comes out.\n2. Everyday Picture: Think of a plant leaf or living cell as a tiny well-organized workshop running quietly every second.\n3. Exam Habit: State the clear definition first, name the conditions needed, then give one concrete real-life example.\n\nQuick Check: In one simple sentence, what goes in and what comes out during ${q}?`;
    return {
      answer,
      spokenSummary: `Let us explore ${q} together like we are in our science room. Focus on three clear parts. First, what goes in at the start. Second, what energy or change happens inside. Third, one concrete everyday example you can see in real life. Can you tell me in one simple sentence what changes during ${q}?`,
    };
  }

  if (/essay|paragraph|grammar|comprehension|letter|writing|noun|verb|sentence/i.test(qLower)) {
    const answer = `Here is how confident writers build strong sentences and paragraphs:\n\n1. Keep One Clear Thought Per Sentence: Say who does what before adding extra detail.\n2. Paragraph Builder: State your Point, back it with one concrete Example, then Explain why it matters.\n3. Always Read Aloud: Hearing your own sentence catches missing full stops or repeated words right away.\n\nTry This Now: Write one clear opening sentence for "${q}" and I will review it with you!`;
    return {
      answer,
      spokenSummary:
        'Great writing starts with one clear idea per sentence. First, state who is doing what clearly. Next, build every paragraph with a main point, a concrete example, and a short explanation. Finally, read your sentence aloud to catch missing punctuation. Write one opening sentence now and let us polish it together.',
    };
  }

  const answer = [
    `Let us break "${q}" down calmly together (${params.gradeLevel} · ${params.subject}):`,
    ``,
    `1. Start From What You Know: Every big topic connects directly to an everyday idea you already understand.`,
    `2. Picture a Staircase: You never jump from step 1 to step 4 — write one clean line of reasoning at a time.`,
    `3. Verify Your Final Step: Ask yourself, "Does my final answer make practical sense?"`,
    ``,
    isExam
      ? `Exam Habit: Cross out impossible multiple-choice options early and double-check units before submitting.`
      : `Quick Check: What is the very first step you would take to solve or explain "${q}"?`,
  ].join('\n');

  return {
    answer,
    spokenSummary: `Let us break down ${q} in ${params.subject} together. First, connect it to something familiar you already know. Second, work one small clear step at a time without rushing. Third, check whether your answer makes everyday sense. What would your very first step be?`,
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
              content: `You are Tutor Edina, an extraordinarily wise, warm, patient master teacher with over 100 years of classroom experience across Mathematics, English, Phonics, Sciences, and Global Exams. Teach aloud as a fluent, natural human educator speaking live in class — warm tone, crisp logical transitions, clear everyday analogies, zero robotic jargon, never mention AI, prompts, models, or APIs. ${audienceNote} Format clearly for reading AND natural listening, ending with 1 encouraging check question.`,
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
          // Keep complete fluent sentences without cutting off mid-word
          const cleanSpoken = answer
            .replace(/[*#_`]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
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
