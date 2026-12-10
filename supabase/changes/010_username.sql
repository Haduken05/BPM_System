-- username for each user, so they can log in without typing the email
alter table profiles add column if not exists username text;

-- lowercase letters, numbers, _ and . (3 to 20 characters), and no two users share one
alter table profiles add constraint profiles_username_format
  check (username is null or username ~ '^[a-z0-9_.]{3,20}$');
create unique index if not exists profiles_username_key on profiles (username);

-- a user may change their own username too (together with first and last name)
revoke update on profiles from authenticated;
grant update (first_name, last_name, username) on profiles to authenticated;

-- the login page calls this BEFORE the user is logged in: username in, email out
-- (it is like a Postgres function that skips row security, "security definer")
create or replace function email_for_username(name text) returns text
language sql security definer set search_path = public, auth stable as $$
  select u.email::text
  from profiles p
  join auth.users u on u.id = p.id
  where p.username = lower(trim(name))
$$;

revoke all on function email_for_username(text) from public;
grant execute on function email_for_username(text) to anon, authenticated;

notify pgrst, 'reload schema';
