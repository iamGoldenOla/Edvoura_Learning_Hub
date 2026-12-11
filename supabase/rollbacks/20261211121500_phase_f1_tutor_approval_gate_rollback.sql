-- Rollback for Phase F1b tutor approval gate
drop function if exists private.current_user_is_approved_tutor();
