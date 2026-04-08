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
  player1_outfit text default 'of_classic',
  player2_outfit text default 'of_adventurer',
  player1_pet text default 'cat',
  player2_pet text default 'dog',
  player1_room text default 'pink_cozy',
  player2_room text default 'blue_chill',
  player1_character text default 'ch_alex',
  player2_character text default 'ch_mia',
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

-- Enable realtime for both tables
alter publication supabase_realtime add table game_rooms;
alter publication supabase_realtime add table answers;

-- RLS policies (allow all for simplicity - this is a fun couples game)
alter table game_rooms enable row level security;
alter table answers enable row level security;

create policy "Allow all on game_rooms" on game_rooms for all using (true) with check (true);
create policy "Allow all on answers" on answers for all using (true) with check (true);
