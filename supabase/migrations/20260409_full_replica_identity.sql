-- Make Supabase realtime ship the full row on UPDATE events instead of
-- just the changed columns. Without this, postgres_changes UPDATE payloads
-- contain only the primary key + columns that changed, which makes it
-- impossible for the client to do field-level merges reliably.
alter table game_rooms replica identity full;
