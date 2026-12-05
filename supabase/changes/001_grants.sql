-- let logged-in users use the tables (RLS rules still decide which rows)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- same for tables we create later
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
