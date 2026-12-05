-- system settings: one row per setting (key + value)
-- more settings can be added later without changing the table
create table system_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now()
);

alter table system_settings enable row level security;
grant select, insert, update, delete on system_settings to authenticated;

-- everyone logged in can read, only admins can change
create policy "read settings" on system_settings for select to authenticated using (true);
create policy "admin writes settings" on system_settings for all to authenticated
  using (is_admin()) with check (is_admin());

-- starting values
insert into system_settings (key, value, description) values
  ('auto_start_enabled', 'true', 'Start a cycle automatically on the start day if none is open'),
  ('auto_start_time', '"23:59"', 'Time of day of the automatic start (in the time zone below)'),
  ('warning_time', '"18:00"', 'From this time the app shows a final warning about the automatic start'),
  ('timezone', '"Asia/Manila"', 'Time zone used by the automatic start')
on conflict (key) do nothing;

-- the automatic start (the scheduler in 005 calls this every minute)
-- it starts a cycle only when: turned on, it is Thursday, the time has come, and no cycle is open
-- it returns a short text about what it did, so you can test it by hand: select auto_start_cycle();
-- select auto_start_cycle(true); skips the Thursday and time checks (for testing only)
create or replace function auto_start_cycle(skip_checks boolean default false)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  tz text;
  is_on boolean;
  start_time time;
  local_now timestamp;
begin
  select coalesce((select value #>> '{}' from system_settings where key = 'timezone'), 'Asia/Manila') into tz;
  select coalesce((select (value #>> '{}')::boolean from system_settings where key = 'auto_start_enabled'), false) into is_on;
  select coalesce((select (value #>> '{}')::time from system_settings where key = 'auto_start_time'), time '23:59') into start_time;
  local_now := now() at time zone tz;

  if not is_on then
    return 'off: automatic start is turned off';
  end if;

  if not skip_checks then
    if extract(dow from local_now) <> 4 then -- 4 = Thursday
      return 'wait: today is not Thursday';
    end if;
    if local_now::time < start_time then
      return 'wait: it is before the automatic start time';
    end if;
  end if;

  if exists (select 1 from cycles where status = 'open') then
    return 'skip: a cycle is already open';
  end if;

  insert into cycles (week_start) values (local_now::date);
  return 'started: new cycle dated ' || local_now::date;
exception
  when unique_violation then
    return 'skip: a cycle was just started';
end;
$$;

-- only the database scheduler may run it, not the website users
revoke execute on function auto_start_cycle(boolean) from public, anon, authenticated;
