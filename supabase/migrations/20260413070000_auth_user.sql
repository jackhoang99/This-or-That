-- Optional link between a game_room and the auth.users account of
-- whoever created it. Remains NULL for guest-created rooms so the
-- existing anonymous lobby flow keeps working.

alter table public.game_rooms
  add column if not exists host_user_id uuid;

create index if not exists game_rooms_host_user_idx
  on public.game_rooms (host_user_id);
