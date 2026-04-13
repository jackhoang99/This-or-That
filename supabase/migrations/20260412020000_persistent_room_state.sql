-- Cumulative score across all games played in a room, plus per-player
-- achievement counters (incremented when heart_score reaches 100 during
-- a game) and room-scoped treasures (gifts dropped on a win that players
-- can drag around their pixel room).

alter table public.game_rooms
  add column if not exists total_score integer not null default 0;

create table if not exists public.room_achievements (
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  player_number smallint not null check (player_number in (1, 2)),
  full_score_wins integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (room_id, player_number)
);

alter table public.room_achievements enable row level security;
drop policy if exists "room_achievements_all" on public.room_achievements;
create policy "room_achievements_all" on public.room_achievements
  for all using (true) with check (true);

do $$ begin
  execute 'alter publication supabase_realtime add table public.room_achievements';
exception when duplicate_object then null; end $$;

create table if not exists public.room_treasures (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  player_number smallint not null check (player_number in (1, 2)),
  gift_type text not null,
  x real not null default 50,
  y real not null default 50,
  opened boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists room_treasures_room_player_idx
  on public.room_treasures (room_id, player_number);

alter table public.room_treasures enable row level security;
drop policy if exists "room_treasures_all" on public.room_treasures;
create policy "room_treasures_all" on public.room_treasures
  for all using (true) with check (true);

do $$ begin
  execute 'alter publication supabase_realtime add table public.room_treasures';
exception when duplicate_object then null; end $$;
