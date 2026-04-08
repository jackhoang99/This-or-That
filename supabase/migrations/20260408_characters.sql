-- Player character selection (mixed genders, hair styles, skin tones).
alter table game_rooms add column if not exists player1_character text default 'alex';
alter table game_rooms add column if not exists player2_character text default 'mia';
