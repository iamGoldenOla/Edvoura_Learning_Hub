import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

interface GradeRequestBody {
  title?: string;
  subject?: string;
  instructions?: string;
  submissionText?: string;
  fileName?: string;
  fileUrl?: string;
  assignmentId?: string;
  mode?: 'child' | 'standard';
}

interface RubricResult {
  score: number;
  band: 'Excellent' | 'Strong Progress' | 'Keep Practicing';
  feedback: string;
  strengths: string[];
  nextSteps: string[];
  awardedSp: number;
  source: 'openai' | 'edvoura-rubric';
}

function buildDeterministicRubric(params: {
  title: string;
  subject: string;
  submissionText: string;
  fileName: string;
}): RubricResult {
  const cleanText = params.submissionText.trim();
  const wordCount = cleanText ? cleanText.split(/\s+/).length : 0;
  const hasStepsOrReasoning =
    /\b(because|therefore|first|then|equals|=|\+|\-|\*|\/|%)\b/i.test(cleanText) ||
    cleanText.includes('\n');
  const hasFile = Boolean(params.fileName);

  let score = 70;
  if (wordCount >= 8) score += 8;
  if (wordCount >= 25) score += 7;
  if (hasStepsOrReasoning) score += 7;
  if (hasFile) score += 6;
  score = Math.min(96, Math.max(65, score));

  const band: RubricResult['band'] =
    score >= 85 ? 'Excellent' : score >= 75 ? 'Strong Progress' : 'Keep Practicing';

  const strengths: string[] = [];
  if (hasFile) strengths.push(`Attached completed work file (${params.fileName}).`);
  if (wordCount >= 12) strengths.push('Included a clear written explanation in your response.');
  if (hasStepsOrReasoning) strengths.push('Showed step-by-step working or reasoning.');
  if (strengths.length === 0) strengths.push('Submitted work promptly for review.');

  const nextSteps: string[] = [];
  if (wordCount < 15) {
    nextSteps.push('Add one more sentence explaining how you reached your final answer.');
  } else {
    nextSteps.push('Double-check spelling, units, and key steps before your next class.');
  }
  if (!hasFile) {
    nextSteps.push('You can also attach a photo or PDF of handwritten notebook work anytime.');
  }

  return {
    score,
    band,
    feedback: `${band}! Your ${params.subject} submission on "${params.title}" has been checked automatically and logged for your tutor's final review.`,
    strengths,
    nextSteps,
    awardedSp: score >= 85 ? 30 : 20,
    source: 'edvoura-rubric',
  };
}

async function tryOpenAiRubric(params: {
  title: string;
  subject: string;
  instructions: string;
  submissionText: string;
  fileName: string;
}): Promise<RubricResult | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || !params.submissionText.trim()) return null;

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a warm, fair K-12 school teacher at Edvoura Learning Hub. Grade the student assignment honestly and return ONLY valid JSON with keys: score (integer 40-100), band ("Excellent"|"Strong Progress"|"Keep Practicing"), feedback (short 2-sentence encouraging evaluation), strengths (array of 1-3 short bullets), nextSteps (array of 1-2 short tips).',
          },
          {
            role: 'user',
            content: `Subject: ${params.subject}\nAssignment: ${params.title}\nInstructions: ${params.instructions || 'N/A'}\nAttached File: ${params.fileName || 'None'}\nStudent Response:\n${params.submissionText.slice(0, 3000)}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RubricResult>;
    const score = Math.min(100, Math.max(40, Math.round(Number(parsed.score ?? 80))));
    const band: RubricResult['band'] =
      score >= 85 ? 'Excellent' : score >= 70 ? 'Strong Progress' : 'Keep Practicing';

    return {
      score,
      band,
      feedback: String(parsed.feedback || 'Great effort! Recorded for your tutor to review.'),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3).map(String) : ['Clear attempt recorded.'],
      nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps.slice(0, 2).map(String) : ['Keep practicing daily.'],
      awardedSp: score >= 85 ? 30 : 20,
      source: 'openai',
    };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: GradeRequestBody = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
  }

  const title = (body.title ?? 'Classwork Upload').trim();
  const subject = (body.subject ?? 'General Studies').trim();
  const instructions = (body.instructions ?? '').trim();
  const submissionText = (body.submissionText ?? '').trim();
  const fileName = (body.fileName ?? '').trim();

  if (!submissionText && !fileName) {
    return NextResponse.json(
      { error: 'Please upload a file or type your answer before grading.' },
      { status: 400 },
    );
  }

  const aiResult =
    (await tryOpenAiRubric({ title, subject, instructions, submissionText, fileName })) ??
    buildDeterministicRubric({ title, subject, submissionText, fileName });

  const userId = viewer.currentUser.userId;

  try {
    await supabaseAdmin.from('learning_activity_events').insert({
      actor_user_id: userId,
      target_student_id: userId,
      assignment_id: body.assignmentId || null,
      event_type: 'student_assignment_auto_graded',
      payload: {
        title,
        subject,
        file_name: fileName || null,
        file_url: body.fileUrl || null,
        submission_text: submissionText.slice(0, 1200) || null,
        score: aiResult.score,
        band: aiResult.band,
        feedback: aiResult.feedback,
        strengths: aiResult.strengths,
        next_steps: aiResult.nextSteps,
        tutor_review_status: 'pending_tutor_review',
        source: aiResult.source,
      },
    });

    const { data: spRow } = await supabaseAdmin
      .from('student_profiles')
      .select('skill_points')
      .eq('user_id', userId)
      .maybeSingle();

    const nextSp = Number(spRow?.skill_points ?? 0) + aiResult.awardedSp;
    await supabaseAdmin
      .from('student_profiles')
      .update({ skill_points: nextSp })
      .eq('user_id', userId);
  } catch {
    // Non-blocking audit persistence
  }

  return NextResponse.json({
    ok: true,
    ...aiResult,
    tutorReviewStatus: 'Auto-Graded (Ready for Tutor Review)',
  });
}
