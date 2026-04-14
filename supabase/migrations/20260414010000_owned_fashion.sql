-- Fashion ownership: each player has an array of fashion item ids
-- they've unlocked. Default seed gives everyone a minimal starter
-- wardrobe so the game isn't unplayable at zero stars.

alter table public.game_rooms
  add column if not exists player1_owned_fashion text[] not null
    default '{"hair_0","hair_1","hair_2","shirt_0","shirt_1","shirt_2","pants_0","pants_1","hat_none"}';

alter table public.game_rooms
  add column if not exists player2_owned_fashion text[] not null
    default '{"hair_0","hair_1","hair_2","shirt_0","shirt_1","shirt_2","pants_0","pants_1","hat_none"}';

-- Backfill existing rooms with the same starter set so older rooms
-- aren't stuck without anything equipable.
update public.game_rooms
  set player1_owned_fashion = '{"hair_0","hair_1","hair_2","shirt_0","shirt_1","shirt_2","pants_0","pants_1","hat_none"}'
  where coalesce(array_length(player1_owned_fashion, 1), 0) = 0;

update public.game_rooms
  set player2_owned_fashion = '{"hair_0","hair_1","hair_2","shirt_0","shirt_1","shirt_2","pants_0","pants_1","hat_none"}'
  where coalesce(array_length(player2_owned_fashion, 1), 0) = 0;
