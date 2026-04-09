-- These columns are vestigial. The original implementation stored a packed
-- "outfit ID" string and "character ID" string per player, but the Stardew
-- sprite-sheet system replaced them with separate gender/hair/shirt/pants/hat
-- integer columns. No code reads or writes these anymore — drop them so
-- realtime payloads don't carry dead bytes.
alter table game_rooms drop column if exists player1_outfit;
alter table game_rooms drop column if exists player2_outfit;
alter table game_rooms drop column if exists player1_character;
alter table game_rooms drop column if exists player2_character;
