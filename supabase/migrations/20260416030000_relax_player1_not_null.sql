-- Versus mode allows the slot 1 player to move into another slot,
-- which leaves player1_name temporarily null. The original schema set
-- player1_name NOT NULL because classic rooms always have a host on
-- insert. Relaxing this is safe: classic create flow still sets the
-- column on insert, and joinRoom/customize never write null in classic.

alter table public.game_rooms
  alter column player1_name drop not null;
