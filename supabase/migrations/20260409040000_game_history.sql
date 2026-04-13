-- Persistent record of finished games. Inserted by player1 when status
-- transitions to "finished". Lets couples look back at past scores later.
create table if not exists game_history (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references game_rooms(id) on delete set null,
  room_code text,
  player1_name text not null,
  player2_name text,
  final_score integer not null,
  questions_count integer not null default 0,
  selected_topics text[] default '{}',
  played_at timestamp with time zone default now()
);

-- Allow public realtime + access for the same reason game_rooms does.
alter table game_history enable row level security;
drop policy if exists "Allow all on game_history" on game_history;
create policy "Allow all on game_history" on game_history for all using (true) with check (true);

-- Helpful index when fetching by name in the future.
create index if not exists game_history_player1_idx on game_history (player1_name);
create index if not exists game_history_player2_idx on game_history (player2_name);
