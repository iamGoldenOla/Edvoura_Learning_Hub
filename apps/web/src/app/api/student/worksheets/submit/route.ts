import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import type { GeneratedWorksheet } from '@/lib/curriculum/worksheetGenerator';

function normalizeAnswerToken(val: string): string {
  return (val || '')
    .toLowerCase()
    .replace(/[$£,]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function gradeQuestionResponse(expectedRaw: string, studentRaw: string, hasOptions: boolean): boolean {
  const s = normalizeAnswerToken(studentRaw);
  const e = normalizeAnswerToken(expectedRaw);
  if (!s || !e) return false;
  if (s === e) return true;
  if (hasOptions) {
    return e.includes(s) || s.includes(e);
  }
  // Extract leading number or core answer token before parenthetical explanation
  const expectedCore = normalizeAnswerToken(expectedRaw.split('(')[0] || expectedRaw);
  if (expectedCore && (s === expectedCore || expectedCore.includes(s) || s.includes(expectedCore))) {
    return true;
  }
  const numMatch = expectedCore.match(/-?\d+(?:\/\d+)?(?:\.\d+)?/);
  if (numMatch && s.includes(numMatch[0])) {
    return true;
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json().catch(() => null)) as {
      worksheetEventId?: string;
      worksheet?: GeneratedWorksheet;
      answers?: Record<string, string>;
    } | null;

    if (!body?.worksheet || !Array.isArray(body.worksheet.questions)) {
      return NextResponse.json({ error: 'Missing worksheet submission data.' }, { status: 400 });
    }

    const ws = body.worksheet;
    const answers = body.answers || {};

    let autoCorrect = 0;
    const perQuestionResults = ws.questions.map((q) => {
      const studentAns = String(answers[String(q.number)] || '').trim();
      const hasOptions = Boolean(q.options && q.options.length > 0);
      const isCorrect = gradeQuestionResponse(q.answer, studentAns, hasOptions);
      if (isCorrect) autoCorrect += 1;
      return {
        number: q.number,
        studentAnswer: studentAns,
        expectedAnswer: q.answer,
        isCorrect,
      };
    });

    const totalQuestions = Math.max(1, ws.questions.length);
    const percentScore = Math.round((autoCorrect / totalQuestions) * 100);
    const spEarned = Math.max(20, Math.min(75, autoCorrect * 15 + 15));

    // Check if this worksheet was already rewarded for this user (prevent duplicate SP farming)
    const key = body.worksheetEventId || ws.title.toLowerCase();
    const { data: existingRows } = await supabaseAdmin
      .from('learning_activity_events')
      .select('id, payload')
      .eq('actor_user_id', viewer.currentUser.userId)
      .eq('event_type', 'student_worksheet_submission')
      .order('created_at', { ascending: false })
      .limit(25);

    const alreadyAwarded = (existingRows || []).some((row) => {
      const p = (row.payload ?? {}) as Record<string, unknown>;
      return String(p.worksheet_key || '') === key;
    });

    await supabaseAdmin.from('learning_activity_events').insert({
      event_type: 'student_worksheet_submission',
      actor_user_id: viewer.currentUser.userId,
      payload: {
        worksheet_key: key,
        worksheet_title: ws.title,
        subject: ws.subject,
        grade: ws.grade,
        auto_correct: autoCorrect,
        total_questions: totalQuestions,
        percent_score: percentScore,
        sp_awarded: alreadyAwarded ? 0 : spEarned,
        answers,
        results: perQuestionResults,
        submitted_at: new Date().toISOString(),
      },
    });

    // Update student's cumulative SP cleanly if first submission
    if (!alreadyAwarded) {
      const { data: prof } = await supabaseAdmin
        .from('student_profiles')
        .select('total_points')
        .eq('user_id', viewer.currentUser.userId)
        .maybeSingle();
      if (prof) {
        const nextPts = Number(prof.total_points || 0) + spEarned;
        await supabaseAdmin
          .from('student_profiles')
          .update({ total_points: nextPts })
          .eq('user_id', viewer.currentUser.userId);
      }
    }

    return NextResponse.json({
      success: true,
      autoCorrect,
      totalQuestions,
      percentScore,
      spEarned: alreadyAwarded ? 0 : spEarned,
      alreadyAwarded,
      results: perQuestionResults,
    });
  } catch (err: unknown) {
    console.error('Worksheet submit error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
