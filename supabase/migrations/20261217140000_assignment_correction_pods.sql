-- Assignment Correction Pod Schema & RLS Policies
-- Idempotent migration for group assignment walkthrough & live corrections.

BEGIN;

CREATE TABLE IF NOT EXISTS public.assignment_correction_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  grade_level_code text NOT NULL,
  assignment_id uuid REFERENCES public.assignments (id) ON DELETE SET NULL,
  title text NOT NULL,
  subject_name text NOT NULL DEFAULT 'General',
  problem_prompt text NOT NULL,
  common_mistake text,
  model_solution text NOT NULL,
  steps_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_step_index integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS assignment_correction_sessions_grade_active_idx
  ON public.assignment_correction_sessions (grade_level_code, is_active, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.assignment_correction_acks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.assignment_correction_sessions (id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'reviewing' CHECK (status IN ('reviewing', 'needs_help', 'corrected')),
  student_note text,
  awarded_sp integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, student_user_id)
);

CREATE INDEX IF NOT EXISTS assignment_correction_acks_session_idx
  ON public.assignment_correction_acks (session_id, status);

ALTER TABLE public.assignment_correction_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_correction_acks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "correction_sessions_select" ON public.assignment_correction_sessions;
CREATE POLICY "correction_sessions_select"
  ON public.assignment_correction_sessions
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL
    AND (
      private.current_user_is_admin()
      OR tutor_user_id = auth.uid()
      OR private.current_user_is_approved_tutor()
      OR EXISTS (
        SELECT 1
        FROM public.student_profiles sp
        JOIN public.grade_levels gl ON gl.id = sp.grade_level_id
        WHERE gl.code = assignment_correction_sessions.grade_level_code
          AND (sp.user_id = auth.uid() OR private.can_access_student(sp.user_id))
      )
    )
  );

DROP POLICY IF EXISTS "correction_sessions_tutor_insert" ON public.assignment_correction_sessions;
CREATE POLICY "correction_sessions_tutor_insert"
  ON public.assignment_correction_sessions
  FOR INSERT
  WITH CHECK (
    auth.uid() = tutor_user_id
    AND (private.current_user_is_admin() OR private.current_user_is_approved_tutor())
  );

DROP POLICY IF EXISTS "correction_sessions_tutor_update" ON public.assignment_correction_sessions;
CREATE POLICY "correction_sessions_tutor_update"
  ON public.assignment_correction_sessions
  FOR UPDATE
  USING (
    private.current_user_is_admin()
    OR (tutor_user_id = auth.uid() AND private.current_user_is_approved_tutor())
  );

DROP POLICY IF EXISTS "correction_acks_select" ON public.assignment_correction_acks;
CREATE POLICY "correction_acks_select"
  ON public.assignment_correction_acks
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL
    AND (
      private.current_user_is_admin()
      OR student_user_id = auth.uid()
      OR private.can_access_student(student_user_id)
      OR private.current_user_is_approved_tutor()
      OR EXISTS (
        SELECT 1
        FROM public.assignment_correction_sessions acs
        JOIN public.student_profiles sp ON sp.user_id = auth.uid()
        JOIN public.grade_levels gl ON gl.id = sp.grade_level_id
        WHERE acs.id = assignment_correction_acks.session_id
          AND gl.code = acs.grade_level_code
      )
    )
  );

DROP POLICY IF EXISTS "correction_acks_student_upsert" ON public.assignment_correction_acks;
CREATE POLICY "correction_acks_student_upsert"
  ON public.assignment_correction_acks
  FOR INSERT
  WITH CHECK (student_user_id = auth.uid());

DROP POLICY IF EXISTS "correction_acks_student_update" ON public.assignment_correction_acks;
CREATE POLICY "correction_acks_student_update"
  ON public.assignment_correction_acks
  FOR UPDATE
  USING (
    student_user_id = auth.uid()
    OR private.current_user_is_admin()
    OR private.current_user_is_approved_tutor()
  );

COMMIT;
