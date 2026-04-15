-- Versus mode slot swaps. When a player wants to switch which player
-- slot they occupy, they write {from, to, by} into pending_swap. The
-- target slot's player sees a confirm banner and either accepts (host
-- executes the swap) or declines (clears the column).
--
-- Shape: { from: 1|2|3|4, to: 1|2|3|4, by: "name" }
-- Null = no pending request.

alter table public.game_rooms
  add column if not exists pending_swap jsonb;
