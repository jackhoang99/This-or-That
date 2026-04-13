-- Stardew-style furniture interaction: each placed piece can be rotated
-- in 90° increments. Rotation is stored alongside x/y so it persists.

alter table public.room_furniture
  add column if not exists rotation integer not null default 0;
