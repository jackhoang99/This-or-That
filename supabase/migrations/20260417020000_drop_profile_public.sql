-- Drop the profile_public opt-in column. The lobby toggle was removed;
-- the /profile/[coupleId] page now gates on friendship-accepted only.
alter table public.user_profiles
  drop column if exists profile_public;
