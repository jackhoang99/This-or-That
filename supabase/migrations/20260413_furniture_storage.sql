-- Furniture storage cabinet: items can either be placed in the room
-- (placed = true) or tucked away in the player's inventory cabinet
-- (placed = false). Storing is non-destructive — a stored item keeps
-- its row and can be placed back into the room any time.

alter table public.room_furniture
  add column if not exists placed boolean not null default true;
