-- Friends mode: a room can be played in either "couple" mode (the
-- existing default — all topics including Romance + 18+ available) or
-- "friends" mode (Romance + 18+ topics hidden, journey copy relabelled).

alter table public.game_rooms
  add column if not exists mode text not null default 'couple';
