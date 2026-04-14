-- Friends + gifting V1. Users can send a friend request via a shareable
-- 6-char friend code, visit an accepted friend's personal room, and
-- drop a small emoji gift there. Gift emoji lands as a room_treasures
-- row in the recipient's personal room plus a friend_gifts log entry
-- for the notification badge.

-- Short, shareable handle. Generated server-side so the client can't
-- fabricate or collide on them at will. 6 chars of uppercased md5 keeps
-- it memorable (~2B combinations, fine for a small social graph).
create or replace function public.gen_friend_code() returns text language sql as $$
  select upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
$$;

alter table public.user_profiles
  add column if not exists friend_code text unique default public.gen_friend_code();

-- Backfill any existing rows that predate this column.
update public.user_profiles
  set friend_code = public.gen_friend_code()
  where friend_code is null;

-- Friendships: canonical lowest-id-first pair with status. Either party
-- can initiate; the requester field tracks who hit "send" so the
-- addressee sees an inbox entry to accept.
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null,
  addressee_id uuid not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  -- Enforce a canonical pair so you can't double-send requests in both
  -- directions. least/greatest makes (A,B) and (B,A) map to the same row.
  pair_key text generated always as (
    least(requester_id::text, addressee_id::text) || '|' ||
    greatest(requester_id::text, addressee_id::text)
  ) stored,
  unique (pair_key)
);

create index if not exists friendships_requester_idx on public.friendships (requester_id);
create index if not exists friendships_addressee_idx on public.friendships (addressee_id);
create index if not exists friendships_status_idx on public.friendships (status);

alter table public.friendships enable row level security;
do $$ begin
  drop policy if exists "friendships_all" on public.friendships;
  create policy "friendships_all" on public.friendships for all using (true) with check (true);
end $$;

-- Friend gifts: lightweight log of emoji gifts sent friend→friend. The
-- gift also drops a room_treasures row in the recipient's personal
-- room (handled app-side), but this table powers the "new gifts"
-- inbox badge on the lobby.
create table if not exists public.friend_gifts (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null,
  to_user uuid not null,
  gift_emoji text not null,
  message text,
  created_at timestamptz not null default now(),
  seen boolean not null default false
);

create index if not exists friend_gifts_to_idx on public.friend_gifts (to_user, seen);
create index if not exists friend_gifts_from_idx on public.friend_gifts (from_user);

alter table public.friend_gifts enable row level security;
do $$ begin
  drop policy if exists "friend_gifts_all" on public.friend_gifts;
  create policy "friend_gifts_all" on public.friend_gifts for all using (true) with check (true);
end $$;
