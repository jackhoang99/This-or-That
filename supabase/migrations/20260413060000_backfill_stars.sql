-- One-off backfill: give any pre-existing rooms the starter 10-star
-- wallet so users who made rooms before the stars default existed
-- don't see an empty wallet. Safe to re-run (condition never matches
-- twice for the same room once bumped).

update public.game_rooms set stars = 10 where stars = 0;
