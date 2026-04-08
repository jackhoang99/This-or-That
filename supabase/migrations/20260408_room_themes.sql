-- Each player picks a bedroom theme on the customization screen.
alter table game_rooms add column if not exists player1_room text default 'pink_cozy';
alter table game_rooms add column if not exists player2_room text default 'blue_chill';
