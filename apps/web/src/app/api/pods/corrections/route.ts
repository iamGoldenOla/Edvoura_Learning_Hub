import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { getDefaultAvatar } from '@/lib/avatars';
import { sanitizeDisplayName } from '@/lib/three/studioAvatarBuilder';

export type CorrectionStep = {
  stepTitle: string;
  detail: string;
  checkQuestion?: string;
};

function buildDeterministicCorrectionDraft(input: {
  title: string;
  subjectName: string;
  problemPrompt: string;
  commonMistake?: string;
}) {
  const subject = input.subjectName || 'General Studies';
  const topic = input.title || 'Group Assignment Correction';
  const mistake =
    input.commonMistake?.trim() ||
    'Skipping intermediate working steps or misreading what the question asks you to find first.';

  const steps: CorrectionStep[] = [
    {
      stepTitle: 'Step 1 · Spot the Misconception',
      detail: `Check why answers went wrong: ${mistake}. Re-read "${input.problemPrompt || topic}" and underline the key quantities and units.`,
      checkQuestion: 'Which keyword in the prompt tells us the first operation?',
    },
    {
      stepTitle: 'Step 2 · Apply the Model Method',
      detail: `Break ${subject} working into clean numbered lines. Show each transformation explicitly before simplifying so no sign or place-value gets dropped.`,
      checkQuestion: 'What intermediate value do we get right before the final step?',
    },
    {
      stepTitle: 'Step 3 · Verify & Lock In Fix',
      detail: `Substitute or reverse-check your final result against the original question conditions, write units clearly, and mark "Corrected" to earn +10 SP.`,
      checkQuestion: 'Does the final answer pass a quick sanity check?',
    },
  ];

  const modelSolution = [
    `1. Identify the given values and target output in "${topic}".`,
    `2. Avoid common pitfall: ${mistake}.`,
    '3. Execute step-by-step working clearly, line by line, with units.',
    '4. Double-check by working backwards or testing with a simple estimate.',
  ].join('\n');

  return { commonMistake: mistake, modelSolution, steps };
}

async function generateAiCorrectionDraft(input: {
  title: string;
  subjectName: string;
  problemPrompt: string;
  commonMistake?: string;
  gradeLabel?: string;
}) {
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!openAiKey) {
    return buildDeterministicCorrectionDraft(input);
  }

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
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content:
              'You are Tutor Edina, an encouraging Master Educator leading a live group Assignment Correction Pod. Return strict JSON: {"commonMistake":"string","modelSolution":"string","steps":[{"stepTitle":"string","detail":"string","checkQuestion":"string"}]}. Create exactly 3 concise, age-appropriate steps.',
          },
          {
            role: 'user',
            content: `Grade: ${input.gradeLabel || 'Primary/Secondary'}\nSubject: ${input.subjectName}\nAssignment Title: ${input.title}\nQuestion / Task: ${input.problemPrompt}\nObserved Mistake: ${input.commonMistake || 'None noted yet'}`,
          },
        ],
      }),
    });

    if (!res.ok) return buildDeterministicCorrectionDraft(input);
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = json.choices?.[0]?.message?.content;
    if (!raw) return buildDeterministicCorrectionDraft(input);
    const parsed = JSON.parse(raw) as {
      commonMistake?: string;
      modelSolution?: string;
      steps?: CorrectionStep[];
    };
    if (!parsed.modelSolution || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
      return buildDeterministicCorrectionDraft(input);
    }
    return {
      commonMistake: parsed.commonMistake || input.commonMistake || '',
      modelSolution: parsed.modelSolution,
      steps: parsed.steps.slice(0, 4),
    };
  } catch {
    return buildDeterministicCorrectionDraft(input);
  }
}

export async function GET(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey === 'dummy_key_for_build') {
    return NextResponse.json({
      tableReady: true,
      sessions: [],
      acks: [],
      enrolledStudents: [],
      assignments: [],
    });
  }

  const role = viewer.currentUser.primaryRole ?? 'student';
  const requestedGrade = req.nextUrl.searchParams.get('grade');
  const studentGrade = viewer.currentUser.learnerProfile?.gradeLevelCode ?? 'grade_5';
  const effectiveGrade =
    role === 'tutor' || role === 'admin' || role === 'super_admin'
      ? requestedGrade || 'grade_5'
      : studentGrade;

  try {
    const { data: sessionsData, error: sessionsErr } = await supabaseAdmin
      .from('assignment_correction_sessions')
      .select(
        'id, tutor_user_id, grade_level_code, assignment_id, title, subject_name, problem_prompt, common_mistake, model_solution, steps_json, current_step_index, is_active, created_at, updated_at'
      )
      .eq('grade_level_code', effectiveGrade)
      .order('updated_at', { ascending: false })
      .limit(10);

    if (sessionsErr) {
      const missingTable =
        /relation .*assignment_correction_sessions.* does not exist/i.test(sessionsErr.message) ||
        /could not find the table/i.test(sessionsErr.message);
      if (missingTable) {
        return NextResponse.json({
          tableReady: false,
          sessions: [],
          acks: [],
          enrolledStudents: [],
          assignments: [],
          effectiveGrade,
        });
      }
      throw sessionsErr;
    }

    const sessions = sessionsData ?? [];
    const activeSessionId = (sessions.find((s) => s.is_active) ?? sessions[0])?.id ?? null;

    // Fetch real students enrolled in this exact grade (no fake students)
    const { data: gradeRow } = await supabaseAdmin
      .from('grade_levels')
      .select('id, code, display_name')
      .eq('code', effectiveGrade)
      .maybeSingle();

    const { data: enrolledSp } = gradeRow?.id
      ? await supabaseAdmin
          .from('student_profiles')
          .select('user_id, avatar_config, skill_points')
          .eq('grade_level_id', gradeRow.id)
          .limit(24)
      : { data: [] as Array<{ user_id: string; avatar_config: unknown; skill_points: number | null }> };

    const studentIds = (enrolledSp ?? []).map((sp) => sp.user_id);
    const { data: profileRows } = studentIds.length
      ? await supabaseAdmin
          .from('profiles')
          .select('id, full_name, avatar_path')
          .in('id', studentIds)
      : { data: [] as Array<{ id: string; full_name: string | null; avatar_path: string | null }> };

    const profileMap = new Map((profileRows ?? []).map((p) => [p.id, p]));
    const enrolledStudents = await Promise.all(
      (enrolledSp ?? []).map(async (sp) => {
        const p = profileMap.get(sp.user_id);
        const cfg = (sp.avatar_config as { shirtColor?: string; hairColor?: string; portraitSrc?: string } | null) ?? null;
        let portraitSrc = cfg?.portraitSrc;
        if (p?.avatar_path) {
          if (p.avatar_path.startsWith('http') || p.avatar_path.startsWith('/')) {
            portraitSrc = p.avatar_path;
          } else {
            const { data: signed } = await supabaseAdmin.storage
              .from('avatars')
              .createSignedUrl(p.avatar_path, 60 * 60);
            if (signed?.signedUrl) portraitSrc = signed.signedUrl;
          }
        }
        const cleanName = sanitizeDisplayName(p?.full_name, 'Learner');
        return {
          userId: sp.user_id,
          fullName: cleanName,
          skillPoints: Number(sp.skill_points ?? 0),
          shirtColor: cfg?.shirtColor || '#38BDF8',
          hairColor: cfg?.hairColor || '#1E293B',
          portraitSrc: portraitSrc || getDefaultAvatar('student', cleanName).src,
        };
      })
    );

    const { data: acksData } = activeSessionId
      ? await supabaseAdmin
          .from('assignment_correction_acks')
          .select('id, session_id, student_user_id, status, student_note, awarded_sp, updated_at')
          .eq('session_id', activeSessionId)
      : { data: [] };

    // Recent real tutor assignments (for tutor dropdown when launching a correction session)
    let assignments: Array<{ id: string; title: string; instructions: string | null; subjectName: string }> = [];
    if (role === 'tutor' || role === 'admin' || role === 'super_admin') {
      const { data: rawAssignments } = await supabaseAdmin
        .from('assignments')
        .select('id, title, instructions, classes(subjects(name))')
        .order('created_at', { ascending: false })
        .limit(20);
      assignments = (rawAssignments ?? []).map((a) => {
        const cls = Array.isArray(a.classes) ? a.classes[0] : (a.classes as { subjects?: { name?: string } | Array<{ name?: string }> } | null);
        const subj = cls && 'subjects' in cls ? (Array.isArray(cls.subjects) ? cls.subjects[0]?.name : cls.subjects?.name) : undefined;
        return {
          id: a.id,
          title: a.title,
          instructions: a.instructions,
          subjectName: subj || 'General',
        };
      });
    }

    return NextResponse.json({
      tableReady: true,
      effectiveGrade,
      sessions,
      acks: acksData ?? [],
      enrolledStudents,
      assignments,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to load correction pod.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'ai_draft' | 'create';
    gradeLevelCode?: string;
    assignmentId?: string | null;
    title?: string;
    subjectName?: string;
    problemPrompt?: string;
    commonMistake?: string;
    modelSolution?: string;
    steps?: CorrectionStep[];
  };

  if (body.action === 'ai_draft') {
    const draft = await generateAiCorrectionDraft({
      title: body.title || 'Assignment Correction',
      subjectName: body.subjectName || 'Mathematics',
      problemPrompt: body.problemPrompt || '',
      commonMistake: body.commonMistake,
      gradeLabel: body.gradeLevelCode?.replace('_', ' ').toUpperCase(),
    });
    return NextResponse.json({ draft });
  }

  const role = viewer.currentUser.primaryRole ?? 'student';
  if (!['tutor', 'admin', 'super_admin'].includes(role)) {
    return NextResponse.json({ error: 'Only tutors can publish a correction pod session.' }, { status: 403 });
  }

  const title = (body.title || '').trim();
  const problemPrompt = (body.problemPrompt || '').trim();
  const modelSolution = (body.modelSolution || '').trim();
  const gradeLevelCode = body.gradeLevelCode || 'grade_5';

  if (!title || !problemPrompt || !modelSolution) {
    return NextResponse.json(
      { error: 'Please provide Title, Question/Task, and Model Solution.' },
      { status: 400 }
    );
  }

  const steps =
    Array.isArray(body.steps) && body.steps.length > 0
      ? body.steps
      : buildDeterministicCorrectionDraft({
          title,
          subjectName: body.subjectName || 'General',
          problemPrompt,
          commonMistake: body.commonMistake,
        }).steps;

  try {
    await supabaseAdmin
      .from('assignment_correction_sessions')
      .update({ is_active: false })
      .eq('grade_level_code', gradeLevelCode)
      .eq('is_active', true);

    const { data: created, error } = await supabaseAdmin
      .from('assignment_correction_sessions')
      .insert({
        tutor_user_id: viewer.currentUser.userId,
        grade_level_code: gradeLevelCode,
        assignment_id: body.assignmentId || null,
        title,
        subject_name: (body.subjectName || 'General').trim(),
        problem_prompt: problemPrompt,
        common_mistake: body.commonMistake?.trim() || null,
        model_solution: modelSolution,
        steps_json: steps,
        current_step_index: 0,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Notify enrolled students in that grade cleanly (non-blocking)
    try {
      const { data: gradeRow } = await supabaseAdmin
        .from('grade_levels')
        .select('id')
        .eq('code', gradeLevelCode)
        .maybeSingle();
      if (gradeRow?.id) {
        const { data: spRows } = await supabaseAdmin
          .from('student_profiles')
          .select('user_id')
          .eq('grade_level_id', gradeRow.id);
        if (spRows && spRows.length > 0) {
          await supabaseAdmin.from('notifications').insert(
            spRows.map((sp) => ({
              recipient_user_id: sp.user_id,
              title: `Correction Pod Live: ${title}`,
              body: `Your tutor opened the 3D Assignment Correction Pod for ${body.subjectName || 'class'}. Join your pod seats now!`,
              status: 'unread',
            }))
          );
        }
      }
    } catch {
      // Ignore notification delivery hiccup
    }

    return NextResponse.json({ session: created });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to save correction session.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'step' | 'ack' | 'close';
    sessionId?: string;
    stepIndex?: number;
    status?: 'reviewing' | 'needs_help' | 'corrected';
    studentNote?: string;
  };

  if (!body.sessionId) {
    return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });
  }

  const role = viewer.currentUser.primaryRole ?? 'student';

  try {
    if (body.action === 'step' || body.action === 'close') {
      if (!['tutor', 'admin', 'super_admin'].includes(role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      const updates: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (body.action === 'step' && typeof body.stepIndex === 'number') {
        updates.current_step_index = Math.max(0, body.stepIndex);
      }
      if (body.action === 'close') {
        updates.is_active = false;
      }
      const { data: updated, error } = await supabaseAdmin
        .from('assignment_correction_sessions')
        .update(updates)
        .eq('id', body.sessionId)
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ session: updated });
    }

    // Student acknowledges / flags help / marks corrected (+10 SP once per session)
    const nextStatus = body.status || 'reviewing';
    const userId = viewer.currentUser.userId;

    const { data: existingAck } = await supabaseAdmin
      .from('assignment_correction_acks')
      .select('id, awarded_sp')
      .eq('session_id', body.sessionId)
      .eq('student_user_id', userId)
      .maybeSingle();

    const shouldAwardSp = nextStatus === 'corrected' && Number(existingAck?.awarded_sp ?? 0) === 0;
    const awardedSp = shouldAwardSp ? 10 : Number(existingAck?.awarded_sp ?? 0);

    const { data: ack, error: ackErr } = await supabaseAdmin
      .from('assignment_correction_acks')
      .upsert(
        {
          session_id: body.sessionId,
          student_user_id: userId,
          status: nextStatus,
          student_note: body.studentNote?.trim() || null,
          awarded_sp: awardedSp,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'session_id,student_user_id' }
      )
      .select()
      .single();

    if (ackErr) throw ackErr;

    let updatedSkillPoints: number | undefined;
    if (shouldAwardSp) {
      const { data: spRow } = await supabaseAdmin
        .from('student_profiles')
        .select('skill_points')
        .eq('user_id', userId)
        .maybeSingle();
      const nextSp = Number(spRow?.skill_points ?? 0) + 10;
      await supabaseAdmin
        .from('student_profiles')
        .update({ skill_points: nextSp })
        .eq('user_id', userId);
      updatedSkillPoints = nextSp;

      await supabaseAdmin.from('learning_activity_events').insert({
        actor_user_id: userId,
        target_student_id: userId,
        event_type: 'assignment_correction_completed',
        payload: { session_id: body.sessionId, awarded_sp: 10 },
      });
    }

    return NextResponse.json({ ack, awardedSp: shouldAwardSp ? 10 : 0, skillPoints: updatedSkillPoints });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to update correction pod.' },
      { status: 500 }
    );
  }
}
