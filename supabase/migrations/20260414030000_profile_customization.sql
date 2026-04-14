-- User-scoped customization + wallet. Powers the logged-in Lobby's
-- persistent room preview and stars display — independent of any
-- particular game_rooms row.

alter table public.user_profiles
  add column if not exists stars integer not null default 10,
  add column if not exists room_theme text not null default 'pink_cozy',
  add column if not exists pet text not null default 'cat',
  add column if not exists gender text not null default 'male',
  add column if not exists hair integer not null default 0,
  add column if not exists shirt integer not null default 1,
  add column if not exists pants integer not null default 0,
  add column if not exists hat integer not null default -1,
  add column if not exists hidden_decor text[] not null default '{}',
  add column if not exists owned_fashion text[] not null
    default '{"hair_0","hair_1","hair_2","shirt_0","shirt_1","shirt_2","pants_0","pants_1","hat_none"}';
