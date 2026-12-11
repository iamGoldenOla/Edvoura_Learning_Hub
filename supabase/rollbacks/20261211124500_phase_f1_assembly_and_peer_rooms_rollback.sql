-- Rollback for Phase F1d assembly_pledges and peer_game_rooms
drop table if exists public.peer_game_rooms;
drop function if exists private.current_user_key_stage();
drop table if exists public.assembly_pledges;
