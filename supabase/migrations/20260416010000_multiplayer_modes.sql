-- Multiplayer modes V1. Layers three new room shapes on top of the
-- existing classic 2-player flow without disturbing it:
--   * versus  — couple-vs-couple, 4 players in two teams
--   * group   — 4-8 solo players, "who would..." voting scoring
-- Classic rooms continue to use mode='couple' (default unchanged).

-- Widen the mode column. Existing rows ('couple' | 'friends') keep
-- their values; new rooms use 'versus' or 'group'.
alter table public.game_rooms
  add column if not exists player3_id uuid,
  add column if not exists player4_id uuid,
  add column if not exists player3_name text,
  add column if not exists player4_name text,
  add column if not exists player3_avatar jsonb,
  add column if not exists player4_avatar jsonb,
  add column if not exists player3_ready boolean not null default false,
  add column if not exists player4_ready boolean not null default false,
  -- Cumulative versus score across rounds. Shape: { coupleA: int, coupleB: int }.
  -- Couple A is players 1+2, couple B is players 3+4.
  add column if not exists versus_score jsonb not null default '{"coupleA":0,"coupleB":0}'::jsonb,
  -- Per-question versus log: [{ questionIndex, winner: 'A'|'B'|'tie', matchesA, matchesB }]
  add column if not exists versus_rounds jsonb not null default '[]'::jsonb,
  -- Shareable token for versus invites and profile "challenge us" links.
  -- Distinct from room_code so the lobby join-by-code flow is unaffected.
  add column if not exists challenge_token text unique,
  -- Group mode roster (extends past 4 players up to 8). Stored as array
  -- of { user_id, name, avatar } so we don't add 8 sets of columns.
  add column if not exists group_players jsonb not null default '[]'::jsonb,
  -- Per-question group state: { answers: { uid: text }, votes: { voterUid: { answerUid: guessedUid } }, scores: { uid: int } }
  add column if not exists group_round_state jsonb not null default '{}'::jsonb,
  -- Phase within a question for versus/group: 'answering' | 'voting' | 'reveal'
  add column if not exists round_phase text not null default 'answering',
  -- Tracks when current question started so client-side 30s auto-submit
  -- has a server-anchored start time (avoids drift across players).
  add column if not exists round_started_at timestamptz;

-- Spectators: signed-in users watching a versus room. Capped at 10
-- per room app-side. RLS open since we already trust the client.
create table if not exists public.spectators (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid not null,
  display_name text,
  joined_at timestamptz not null default now(),
  unique (room_id, user_id)
);

create index if not exists spectators_room_idx on public.spectators (room_id);

alter table public.spectators enable row level security;
do $$ begin
  drop policy if exists "spectators_all" on public.spectators;
  create policy "spectators_all" on public.spectators for all using (true) with check (true);
end $$;

-- Profile opt-in: couples must toggle this on for /profile/[coupleId]
-- to render. Couple ID = friendships.pair_key (canonical pair string).
alter table public.user_profiles
  add column if not exists profile_public boolean not null default false,
  -- Cumulative versus W/L tracked per user (pair-aware aggregation done
  -- at read time by joining against friendships).
  add column if not exists versus_wins int not null default 0,
  add column if not exists versus_losses int not null default 0;

-- Generator for short challenge tokens (10 chars of md5, ~10^15 space).
-- Shareable in URLs without leaking the room UUID.
create or replace function public.gen_challenge_token() returns text language sql as $$
  select substr(md5(random()::text || clock_timestamp()::text), 1, 10);
$$;

-- Backfill: existing rooms get nothing (challenge_token stays null);
-- only newly created versus rooms allocate one app-side.
