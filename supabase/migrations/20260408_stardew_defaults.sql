-- Switched to sprite-sheet-based characters and outfits.
-- Update column defaults so brand-new rooms start with valid IDs.
alter table game_rooms alter column player1_outfit set default 'of_classic';
alter table game_rooms alter column player2_outfit set default 'of_adventurer';
alter table game_rooms alter column player1_character set default 'ch_alex';
alter table game_rooms alter column player2_character set default 'ch_mia';
