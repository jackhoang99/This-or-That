-- Track which question and challenge IDs a room has already played,
-- so subsequent games in the same room never repeat content.

alter table public.game_rooms
  add column if not exists played_question_ids integer[] not null default '{}';

alter table public.game_rooms
  add column if not exists played_challenge_ids integer[] not null default '{}';
