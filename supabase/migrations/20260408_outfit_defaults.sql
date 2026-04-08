-- Wardrobe was redesigned with new garment IDs (pixel-art sprites).
-- Update column defaults so brand-new rooms start with valid outfit IDs.
alter table game_rooms alter column player1_outfit set default 'red_puffer';
alter table game_rooms alter column player2_outfit set default 'blue_puffer';
