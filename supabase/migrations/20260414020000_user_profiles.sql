-- Per-user question history so logged-in players never repeat a
-- question they've already seen across any of their rooms. When BOTH
-- players are logged in we union their lists — so pairs don't see
-- anything either partner has already played.

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  played_question_ids integer[] not null default '{}',
  played_challenge_ids integer[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

drop policy if exists "user_profiles_read_all" on public.user_profiles;
create policy "user_profiles_read_all" on public.user_profiles
  for select using (true);

drop policy if exists "user_profiles_insert_own" on public.user_profiles;
create policy "user_profiles_insert_own" on public.user_profiles
  for insert with check (auth.uid() = user_id);

drop policy if exists "user_profiles_update_own" on public.user_profiles;
create policy "user_profiles_update_own" on public.user_profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Joiner-side auth id on rooms so we can look up the second player's
-- played-history at game-start time.
alter table public.game_rooms
  add column if not exists joiner_user_id uuid;
