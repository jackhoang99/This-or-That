-- Switched from hardcoded outfit/character combos to mix-and-match.
-- Each player now picks gender, hair, shirt, pants, hat independently.
alter table game_rooms add column if not exists player1_gender text default 'male';
alter table game_rooms add column if not exists player2_gender text default 'female';
alter table game_rooms add column if not exists player1_hair  integer default 0;
alter table game_rooms add column if not exists player2_hair  integer default 16;
alter table game_rooms add column if not exists player1_shirt integer default 1;
alter table game_rooms add column if not exists player2_shirt integer default 5;
alter table game_rooms add column if not exists player1_pants integer default 0;
alter table game_rooms add column if not exists player2_pants integer default 1;
-- -1 means "no hat"
alter table game_rooms add column if not exists player1_hat   integer default -1;
alter table game_rooms add column if not exists player2_hat   integer default -1;
