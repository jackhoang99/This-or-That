-- Star currency + furniture store. Each match adds a star to a shared
-- wallet on the room; players spend stars on furniture items that get
-- dropped into their personal room canvas as draggable decorations.

alter table public.game_rooms
  add column if not exists stars integer not null default 0;

create table if not exists public.room_furniture (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  player_number smallint not null check (player_number in (1, 2)),
  item_id text not null,
  x real not null default 50,
  y real not null default 50,
  created_at timestamptz not null default now()
);

create index if not exists room_furniture_room_player_idx
  on public.room_furniture (room_id, player_number);

alter table public.room_furniture enable row level security;
drop policy if exists "room_furniture_all" on public.room_furniture;
create policy "room_furniture_all" on public.room_furniture
  for all using (true) with check (true);

do $$ begin
  execute 'alter publication supabase_realtime add table public.room_furniture';
exception when duplicate_object then null; end $$;
