-- Vs Mode 9-round overhaul: cooperative challenges + finale.
--
-- Structure goes from 8 A/B rounds (with 2× points on rounds 3 and 6) to
-- a 9-round arc:
--   Rounds 1, 2, 3  — standard A/B questions (1 pt)
--   Round 4         — challenge round (2 pts, first couple to solve wins)
--   Rounds 5, 6, 7  — standard A/B questions (1 pt)
--   Round 8         — challenge round (2 pts, second challenge type)
--   Round 9         — finale (3 pts, suddenly-swings-the-match weight)
--
-- Three new columns on game_rooms:
--
--   challenge_pool   — jsonb array of 2 challenge type strings selected
--                      at room creation, e.g. ["treasure","wordsync"].
--                      Round 4 uses index 0, round 8 uses index 1. They
--                      are always distinct.
--
--   challenge_state  — jsonb holding the live state for whichever
--                      challenge is currently active. Shape varies per
--                      challenge type — see the component for each type
--                      (TreasureVision, WordSync, etc). Reset between
--                      challenges by the host transitioning into round 8.
--
--   challenge_roles  — jsonb per-round role assignment:
--                        { round4: { p1, p2, p3, p4 },
--                          round8: { p1, p2, p3, p4 } }
--                      Values are 'sender' | 'receiver' | 'equal'.
--                      Roles flip between round 4 and round 8 so every
--                      player experiences both sides of the challenge.
--
-- `versus_rounds` (already jsonb, additive-only) gains optional fields:
--   type: "ab" | "challenge" | "finale"    (defaults to "ab" when missing
--                                           so old 8-round rows stay valid)
--   challengeType?: string                  (matches challenge_pool entry)
--   challengeCompletedAt?: { A: iso, B: iso }
--   challengeWinner?: "A" | "B" | "timeout"
-- Enforcement is application-side; the column is schemaless jsonb.
--
-- `round_phase` (text, no check constraint) gains new allowed values in
-- application code: 'challenge' | 'finale'. No migration required — the
-- column is already free-form text.
--
-- All three new columns have safe defaults so non-versus rooms (classic,
-- group) that never touch them keep working unchanged.

alter table public.game_rooms
  add column if not exists challenge_pool  jsonb not null default '[]'::jsonb,
  add column if not exists challenge_state jsonb not null default '{}'::jsonb,
  add column if not exists challenge_roles jsonb not null default '{}'::jsonb;
