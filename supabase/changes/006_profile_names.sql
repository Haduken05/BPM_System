-- first name and last name for each user (shown in the sidebar instead of the email)
alter table profiles add column first_name text;
alter table profiles add column last_name text;

-- a user may change ONLY their own first and last name
-- (the role column can no longer be changed from the app, only from the SQL Editor)
revoke update on profiles from authenticated;
grant update (first_name, last_name) on profiles to authenticated;

create policy "update own name" on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
