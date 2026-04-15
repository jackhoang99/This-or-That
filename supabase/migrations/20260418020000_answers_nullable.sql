-- Answers.answer was originally 'A' or 'B' with NOT NULL enforced.
-- Versus mode's auto-submit-on-timeout writes null to represent a
-- player who didn't answer in the 30s window (counts as a miss).
-- Relax the constraint so those writes succeed. Classic flow always
-- sends a real A/B value on user tap, so it's unaffected.

alter table public.answers
  alter column answer drop not null;
