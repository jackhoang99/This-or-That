-- Adds Scene 2 (pixel customization) state to game rooms.
-- Each player picks an outfit + pet for their side (bedroom / living room),
-- and signals readiness before the game advances to topic selection.

alter table game_rooms add column if not exists player1_outfit text default 'pink_hoodie';
alter table game_rooms add column if not exists player2_outfit text default 'blue_tee';
alter table game_rooms add column if not exists player1_pet text default 'cat';
alter table game_rooms add column if not exists player2_pet text default 'dog';
alter table game_rooms add column if not exists player1_ready boolean default false;
alter table game_rooms add column if not exists player2_ready boolean default false;
