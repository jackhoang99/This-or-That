-- Room archiving. Rooms move to archived=true after 3 days of no
-- activity (lazy-evaluated client-side on lobby mount — no cron). The
-- last_active_at timestamp is stamped on any meaningful event:
--   * a player submits an answer
--   * a rematch starts
--   * a player rejoins / opens the room
-- Versus + group rooms archive immediately on finish since the lobby
-- isn't a return-to-play surface for them.

alter table public.game_rooms
  add column if not exists last_active_at timestamptz not null default now(),
  add column if not exists archived boolean not null default false;

-- Backfill last_active_at for existing rows: use the row's id as a
-- weak proxy (rooms are uuids so this won't help ordering, but the
-- default of now() means every legacy row resets its 3-day clock at
-- migration time — acceptable for a soft-archive feature).

create index if not exists game_rooms_archived_idx on public.game_rooms (host_user_id, archived);
create index if not exists game_rooms_last_active_idx on public.game_rooms (last_active_at);
