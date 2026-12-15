-- Edvoura Audit Communication, Targeting Isolation & RLS Hardening Migration
-- Idempotent migration safe for direct execution in Supabase SQL Editor.

BEGIN;

-- ============================================================================
-- 1. Dashboard Chat Messages: Support Scoped DM & Admin Support Channels
-- ============================================================================
ALTER TABLE public.dashboard_chat_messages
  DROP CONSTRAINT IF EXISTS dashboard_chat_messages_channel_id_check;

ALTER TABLE public.dashboard_chat_messages
  DROP CONSTRAINT IF EXISTS dashboard_chat_messages_sender_role_check;

ALTER TABLE public.dashboard_chat_messages
  ADD CONSTRAINT dashboard_chat_messages_channel_id_check
  CHECK (
    channel_id IN ('tutor-parent', 'tutor-student-7-12', 'parent-student-7-12')
    OR channel_id ~ '^dm:[0-9a-fA-F-]{36}:[0-9a-fA-F-]{36}$'
    OR channel_id ~ '^support:[0-9a-fA-F-]{36}$'
  );

ALTER TABLE public.dashboard_chat_messages
  ADD CONSTRAINT dashboard_chat_messages_sender_role_check
  CHECK (sender_role::text IN ('student', 'parent', 'tutor', 'admin', 'super_admin'));

DROP POLICY IF EXISTS "dashboard_chat_messages_select_channel_role_members" ON public.dashboard_chat_messages;
CREATE POLICY "dashboard_chat_messages_select_channel_role_members"
  ON public.dashboard_chat_messages
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL
    AND (
      private.current_user_is_admin()
      OR (channel_id LIKE 'dm:%' AND channel_id LIKE ('%' || auth.uid()::text || '%'))
      OR (channel_id = ('support:' || auth.uid()::text))
    )
  );

DROP POLICY IF EXISTS "dashboard_chat_messages_insert_sender_only" ON public.dashboard_chat_messages;
CREATE POLICY "dashboard_chat_messages_insert_sender_only"
  ON public.dashboard_chat_messages
  FOR INSERT
  WITH CHECK (
    auth.uid() = sender_user_id
    AND (
      private.current_user_is_admin()
      OR (channel_id LIKE 'dm:%' AND channel_id LIKE ('%' || auth.uid()::text || '%'))
      OR (channel_id = ('support:' || auth.uid()::text))
    )
  );

-- ============================================================================
-- 2. Tutor Live Content Posts: Grade / Target-Student Scoping
-- ============================================================================
ALTER TABLE public.tutor_live_content_posts
  ADD COLUMN IF NOT EXISTS target_student_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS grade_level_code text,
  ADD COLUMN IF NOT EXISTS target_scope text DEFAULT 'all';

DROP POLICY IF EXISTS "tutor_live_content_posts_select_authenticated" ON public.tutor_live_content_posts;
CREATE POLICY "tutor_live_content_posts_select_authenticated"
  ON public.tutor_live_content_posts
  FOR SELECT
  USING (
    private.current_user_is_admin()
    OR tutor_user_id = auth.uid()
    OR (target_student_id IS NOT NULL AND (target_student_id = auth.uid() OR private.can_access_student(target_student_id)))
    OR (
      target_student_id IS NULL
      AND (
        grade_level_code IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.student_profiles sp
          JOIN public.grade_levels gl ON gl.id = sp.grade_level_id
          WHERE gl.code = tutor_live_content_posts.grade_level_code
            AND (sp.user_id = auth.uid() OR private.can_access_student(sp.user_id))
        )
      )
    )
  );

-- ============================================================================
-- 3. Learning Activity Events: Direct Student Targeting Column & Policy
-- ============================================================================
ALTER TABLE public.learning_activity_events
  ADD COLUMN IF NOT EXISTS target_student_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS learning_activity_events_target_student_idx
  ON public.learning_activity_events (target_student_id, created_at DESC);

DROP POLICY IF EXISTS "learning_activity_events_select_admin_tutor_parent_student" ON public.learning_activity_events;
CREATE POLICY "learning_activity_events_select_admin_tutor_parent_student"
  ON public.learning_activity_events
  FOR SELECT
  USING (
    private.current_user_is_admin()
    OR actor_user_id = auth.uid()
    OR (target_student_id IS NOT NULL AND (target_student_id = auth.uid() OR private.can_access_student(target_student_id)))
    OR (
      target_student_id IS NULL
      AND (
        (class_id IS NOT NULL AND private.can_access_class(class_id))
        OR (lesson_id IS NOT NULL AND private.can_access_lesson(lesson_id))
        OR (assignment_id IS NOT NULL AND private.can_access_assignment(assignment_id))
      )
    )
  );

-- ============================================================================
-- 4. AI Generated Content: Audience & Parent Read Isolation
-- ============================================================================
ALTER TABLE public.ai_generated_content
  ADD COLUMN IF NOT EXISTS target_student_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL;

DROP POLICY IF EXISTS "Students can read published AI content" ON public.ai_generated_content;
CREATE POLICY "Students can read published AI content"
  ON public.ai_generated_content
  FOR SELECT
  USING (
    private.current_user_is_admin()
    OR private.current_user_has_role('tutor'::public.app_role)
    OR (
      upper(status) = 'PUBLISHED'
      AND (
        (target_student_id IS NOT NULL AND (target_student_id = auth.uid() OR private.can_access_student(target_student_id)))
        OR (
          target_student_id IS NULL
          AND auth.uid() IS NOT NULL
        )
      )
    )
  );

-- ============================================================================
-- 5. Lesson Attendance, Lessons & Assignments Parent Read Fixes
-- ============================================================================
DROP POLICY IF EXISTS "lesson_attendance_select_authorized" ON public.lesson_attendance;
CREATE POLICY "lesson_attendance_select_authorized"
  ON public.lesson_attendance
  FOR SELECT
  USING (
    student_user_id = auth.uid()
    OR private.can_access_lesson(lesson_id)
    OR private.current_user_is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.parent_student_links psl
      WHERE psl.student_user_id = public.lesson_attendance.student_user_id
        AND psl.parent_user_id = auth.uid()
        AND psl.is_active = true
    )
  );

DROP POLICY IF EXISTS "lessons_select_linked_parent" ON public.lessons;
CREATE POLICY "lessons_select_linked_parent"
  ON public.lessons
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.class_enrollments ce
      JOIN public.parent_student_links psl ON psl.student_user_id = ce.student_user_id
      WHERE ce.class_id = public.lessons.class_id
        AND ce.status = 'active'
        AND psl.parent_user_id = auth.uid()
        AND psl.is_active = true
    )
  );

DROP POLICY IF EXISTS "assignments_select_linked_parent" ON public.assignments;
CREATE POLICY "assignments_select_linked_parent"
  ON public.assignments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.class_enrollments ce
      JOIN public.parent_student_links psl ON psl.student_user_id = ce.student_user_id
      WHERE ce.class_id = public.assignments.class_id
        AND ce.status = 'active'
        AND psl.parent_user_id = auth.uid()
        AND psl.is_active = true
    )
  );

-- ============================================================================
-- 6. Notifications: Allow Recipient Read/Unread Toggling + Admin Read Access
-- ============================================================================
DROP POLICY IF EXISTS "notifications_select_recipient" ON public.notifications;
CREATE POLICY "notifications_select_recipient"
  ON public.notifications
  FOR SELECT
  USING (
    recipient_user_id = auth.uid()
    OR private.current_user_is_admin()
  );

DROP POLICY IF EXISTS "notifications_update_recipient" ON public.notifications;
CREATE POLICY "notifications_update_recipient"
  ON public.notifications
  FOR UPDATE
  USING (recipient_user_id = auth.uid())
  WITH CHECK (recipient_user_id = auth.uid());

-- ============================================================================
-- 7. Enable RLS on Open Storybook & Nursery/Game Tables
-- ============================================================================
ALTER TABLE IF EXISTS public.storybooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.storybook_reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notable_figures ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.biography_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.riddle_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.nursery_milestones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "storybooks_select_authenticated" ON public.storybooks;
CREATE POLICY "storybooks_select_authenticated"
  ON public.storybooks FOR SELECT
  USING (auth.uid() IS NOT NULL AND status = 'published');

DROP POLICY IF EXISTS "storybook_progress_owner_select" ON public.storybook_reading_progress;
CREATE POLICY "storybook_progress_owner_select"
  ON public.storybook_reading_progress FOR ALL
  USING (
    student_id = auth.uid()
    OR private.can_access_student(student_id)
    OR private.current_user_is_admin()
  )
  WITH CHECK (
    student_id = auth.uid()
    OR private.current_user_is_admin()
  );

DROP POLICY IF EXISTS "notable_figures_select_authenticated" ON public.notable_figures;
CREATE POLICY "notable_figures_select_authenticated"
  ON public.notable_figures FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "biography_questions_select_authenticated" ON public.biography_questions;
CREATE POLICY "biography_questions_select_authenticated"
  ON public.biography_questions FOR SELECT
  USING (auth.uid() IS NOT NULL AND (status = 'approved' OR private.current_user_is_admin()));

DROP POLICY IF EXISTS "riddle_sequences_select_authenticated" ON public.riddle_sequences;
CREATE POLICY "riddle_sequences_select_authenticated"
  ON public.riddle_sequences FOR SELECT
  USING (auth.uid() IS NOT NULL AND (status = 'approved' OR private.current_user_is_admin()));

DROP POLICY IF EXISTS "nursery_milestones_authorized" ON public.nursery_milestones;
CREATE POLICY "nursery_milestones_authorized"
  ON public.nursery_milestones FOR ALL
  USING (
    student_id = auth.uid()
    OR private.can_access_student(student_id)
    OR private.current_user_has_role('tutor'::public.app_role)
    OR private.current_user_is_admin()
  )
  WITH CHECK (
    private.current_user_has_role('tutor'::public.app_role)
    OR private.current_user_is_admin()
  );

COMMIT;
