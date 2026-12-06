-- first_name and last_name replace profiles.full_name, so remove the extra column
-- the new-user trigger wrote to full_name, so change it first (otherwise adding a user would fail)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, first_name, last_name)
  values (new.id, new.raw_user_meta_data ->> 'first_name', new.raw_user_meta_data ->> 'last_name');
  return new;
end $$;

alter table profiles drop column full_name;
