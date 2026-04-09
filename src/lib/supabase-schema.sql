-- Run this in Supabase SQL Editor to set up the database

-- Game rooms table
create table if not exists game_rooms (
  id uuid default gen_random_uuid() primary key,
  room_code text unique not null,
  player1_name text not null,
  player2_name text,
  selected_topics text[] default '{}',
  heart_score integer default 50,
  current_question integer default 0,
  questions jsonb default '[]',
  status text default 'waiting', -- waiting, customizing, selecting_topics, playing, finished
  player1_pet text default 'cat',
  player2_pet text default 'dog',
  player1_room text default 'pink_cozy',
  player2_room text default 'blue_chill',
  player1_gender text default 'male',
  player2_gender text default 'female',
  player1_hair integer default 0,
  player2_hair integer default 16,
  player1_shirt integer default 1,
  player2_shirt integer default 5,
  player1_pants integer default 0,
  player2_pants integer default 1,
  player1_hat integer default -1,
  player2_hat integer default -1,
  player1_ready boolean default false,
  player2_ready boolean default false,
  challenges jsonb default '[]',
  created_at timestamp with time zone default now()
);

-- Player answers table
create table if not exists answers (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references game_rooms(id) on delete cascade,
  question_id integer not null,
  player_number integer not null, -- 1 or 2
  answer text not null, -- 'A' or 'B'
  created_at timestamp with time zone default now(),
  unique(room_id, question_id, player_number)
);

-- Personal "challenge" free-text answers, judged by the target player
create table if not exists challenge_answers (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references game_rooms(id) on delete cascade,
  challenge_id integer not null,
  player_number integer not null,
  answer text not null,
  judged boolean,
  created_at timestamp with time zone default now(),
  unique(room_id, challenge_id, player_number)
);

-- Game history — persistent record of finished games for "past games" lookups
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
create index if not exists game_history_player1_idx on game_history (player1_name);
create index if not exists game_history_player2_idx on game_history (player2_name);

-- Realtime: only game_rooms + answers + challenge_answers need it. Make
-- game_rooms ship the whole row on UPDATE so the client merge logic is
-- reliable.
alter publication supabase_realtime add table game_rooms;
alter publication supabase_realtime add table answers;
alter publication supabase_realtime add table challenge_answers;
alter table game_rooms replica identity full;
alter table challenge_answers replica identity full;

-- RLS policies (allow all for simplicity - this is a fun couples game)
alter table game_rooms enable row level security;
alter table answers enable row level security;
alter table challenge_answers enable row level security;
alter table game_history enable row level security;

create policy "Allow all on game_rooms" on game_rooms for all using (true) with check (true);
create policy "Allow all on answers" on answers for all using (true) with check (true);
create policy "Allow all on challenge_answers" on challenge_answers for all using (true) with check (true);
create policy "Allow all on game_history" on game_history for all using (true) with check (true);
