import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { generateDirectTextWithFallback, extractJsonPayload } from '@/lib/ai';
import {
  generateCurriculumWorksheet,
  generateThreeStarWorksheetPack,
  type GeneratedWorksheet,
  type GeneratorParams,
} from '@/lib/curriculum/worksheetGenerator';

function enrichAiWorksheet(
  parsed: Partial<GeneratedWorksheet>,
  fallback: GeneratedWorksheet
): GeneratedWorksheet {
  return {
    title: parsed.title || fallback.title,
    subject: parsed.subject || fallback.subject,
    grade: parsed.grade || fallback.grade,
    starLevel: parsed.starLevel || fallback.starLevel,
    starLabel: parsed.starLabel || fallback.starLabel,
    learningObjective: parsed.learningObjective || fallback.learningObjective,
    instructions: parsed.instructions || fallback.instructions,
    workedExample:
      parsed.workedExample && Array.isArray(parsed.workedExample.steps)
        ? parsed.workedExample
        : fallback.workedExample,
    wordBank:
      Array.isArray(parsed.wordBank) && parsed.wordBank.length > 0
        ? parsed.wordBank
        : fallback.wordBank,
    matchingPairs:
      Array.isArray(parsed.matchingPairs) && parsed.matchingPairs.length > 0
        ? parsed.matchingPairs
        : fallback.matchingPairs,
    diagramKind: parsed.diagramKind ?? fallback.diagramKind ?? null,
    handwritingLines: parsed.handwritingLines ?? fallback.handwritingLines ?? false,
    questions:
      Array.isArray(parsed.questions) && parsed.questions.length > 0
        ? parsed.questions
        : fallback.questions,
    bonusChallenge: parsed.bonusChallenge || fallback.bonusChallenge,
    answerKey:
      Array.isArray(parsed.answerKey) && parsed.answerKey.length > 0
        ? parsed.answerKey
        : fallback.answerKey,
  };
}

export async function POST(request: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as {
      topic?: string;
      subject?: string;
      gradeLevel?: string;
      difficulty?: 'Foundation' | 'Standard' | 'Advanced';
      questionCount?: number;
      pupilName?: string;
      currencySymbol?: '$' | '£' | 'NGN ';
      activityStyle?: GeneratorParams['activityStyle'];
      generatePack?: boolean;
    } | null;

    if (!body || !body.topic?.trim()) {
      return NextResponse.json({ error: 'Missing topic' }, { status: 400 });
    }

    const topic = body.topic.trim();
    const subject = (body.subject || 'Mathematics').trim();
    const gradeLevel = (body.gradeLevel || 'Grade 4').trim();
    const difficulty = body.difficulty || 'Standard';
    const questionCount = Math.min(10, Math.max(3, Number(body.questionCount) || 6));
    const pupilName = (body.pupilName || 'Pupil').trim();
    const currencySymbol = body.currencySymbol || '$';
    const activityStyle = body.activityStyle || 'mixed';

    if (body.generatePack) {
      const pack = generateThreeStarWorksheetPack({
        topic,
        subject,
        gradeLevel,
        questionCount,
        pupilName,
        currencySymbol,
        activityStyle,
      });
      return NextResponse.json({ pack, worksheet: pack[1] });
    }

    const proceduralFallback = generateCurriculumWorksheet({
      topic,
      subject,
      gradeLevel,
      difficulty,
      questionCount,
      pupilName,
      currencySymbol,
      activityStyle,
    });

    const starTierDesc =
      difficulty === 'Foundation'
        ? '1-Star Emerging (scaffolded hints, smaller friendly numbers, word bank support)'
        : difficulty === 'Advanced'
        ? '3-Star Greater Depth (multi-step reasoning, deeper challenge)'
        : '2-Star Expected (solid grade-level curriculum mastery)';

    const systemPrompt = `You are the Lead Twinkl-Style Curriculum & Worksheet Architect for Edvoura Learning Hub (serving global UK/US/International/West African learners).
Create a visually structured, engaging, print-ready worksheet that matches top platforms like Twinkl.

CRITICAL RULES:
- Use globally varied real-world contexts and currency "${currencySymbol}" (never confine everything to one city).
- Every question MUST be concrete, specific, and complete — NEVER write generic placeholder text.
- Include a mix of activity formats matching "${activityStyle}": MCQ options ("options": string[]), fill-in-the-blank ("questionType": "fill_blank" with "wordBank"), vertical math ("columnFormat" for arithmetic), or short written reasoning.
- Return raw JSON ONLY (no markdown fences) matching:
{
  "title": string,
  "subject": string,
  "grade": string,
  "learningObjective": "I can ...",
  "instructions": string,
  "workedExample": { "title": string, "steps": [string, string, string], "tip": string },
  "wordBank": [string, string, string, string],
  "matchingPairs": [{ "left": string, "right": string }],
  "questions": [
    {
      "number": number,
      "questionType": "mcq" | "fill_blank" | "column_math" | "short_answer" | "trace",
      "badge": string,
      "question": string,
      "columnFormat"?: { "topNumber": string, "bottomNumber": string, "operator": string },
      "options"?: [string, string, string, string],
      "hint"?: string,
      "answerSpaceLines": number,
      "answer": string
    }
  ],
  "bonusChallenge": string,
  "answerKey": string[]
}`;

    const userPrompt = `Topic: "${topic}"
Subject: ${subject}
Target Grade: ${gradeLevel}
Differentiation Tier: ${starTierDesc}
Activity Format: ${activityStyle}
Total Questions: ${questionCount}
Scholar Example Name: ${pupilName}`;

    try {
      const res = await generateDirectTextWithFallback({
        systemPrompt,
        userPrompt,
        temperature: 0.4,
      });

      if (res.success && res.text) {
        const parsed = extractJsonPayload(res.text) as Partial<GeneratedWorksheet>;
        if (
          parsed &&
          parsed.title &&
          Array.isArray(parsed.questions) &&
          parsed.questions.length > 0 &&
          !String(parsed.questions[0]?.question || '').includes('Solve problem #')
        ) {
          return NextResponse.json({
            worksheet: enrichAiWorksheet(parsed, proceduralFallback),
            provider: res.provider || 'ai',
          });
        }
      }
    } catch (aiErr) {
      console.warn('AI direct generation fallback triggered:', aiErr);
    }

    return NextResponse.json({
      worksheet: proceduralFallback,
      provider: 'curriculum-engine',
    });
  } catch (error: unknown) {
    console.error('Worksheet API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Server error' },
      { status: 500 }
    );
  }
}
