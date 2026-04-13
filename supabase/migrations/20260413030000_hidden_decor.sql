-- Lets each player toggle off individual starter decor pieces (window,
-- painting, bookshelf, bed, desk, rug) that ship with every bedroom
-- theme. Stored as text arrays per player on the room row.

alter table public.game_rooms
  add column if not exists player1_hidden_decor text[] not null default '{}';

alter table public.game_rooms
  add column if not exists player2_hidden_decor text[] not null default '{}';
