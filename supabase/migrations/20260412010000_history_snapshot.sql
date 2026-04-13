-- Snapshot the questions and challenges from the finished game onto its
-- history row so the settings > history tab can replay each past game's
-- answers long after the room's current questions array has been
-- overwritten by a new game.

alter table public.game_history
  add column if not exists questions_snapshot jsonb not null default '[]';

alter table public.game_history
  add column if not exists challenges_snapshot jsonb not null default '[]';
