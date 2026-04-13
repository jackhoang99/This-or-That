-- Tiered love-journey: when the room fills the bar at 1000 hearts the
-- tier increments and the next goal becomes 2000 (tier 2 × 1000), etc.
-- `heart_score` keeps its 0..100 semantics as progress within the current
-- tier; displayed hearts are heart_score × tier × 10.

alter table public.game_rooms
  add column if not exists room_tier integer not null default 1;
