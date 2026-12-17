-- Deactivate legacy unscoped demo rows from tutor_live_content_posts so new students start with 0 mock items.
UPDATE public.tutor_live_content_posts
SET is_active = false
WHERE is_active = true
  AND target_student_id IS NULL
  AND grade_level_code IS NULL;
