-- Personal "challenge" questions — free-text answers judged by the target
-- player. Added on top of the 10 regular match questions.

-- Store the chosen challenge set alongside the regular questions so both
-- clients see the same prompts.
alter table game_rooms add column if not exists challenges jsonb default '[]';

-- Each row is one player's free-text answer to one challenge in a room.
-- `judged` is NULL until the target player judges the guesser's answer.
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

alter table challenge_answers enable row level security;
drop policy if exists "Allow all on challenge_answers" on challenge_answers;
create policy "Allow all on challenge_answers" on challenge_answers for all using (true) with check (true);

do $$ begin
  execute 'alter publication supabase_realtime add table challenge_answers';
exception when duplicate_object then null; end $$;

alter table challenge_answers replica identity full;
