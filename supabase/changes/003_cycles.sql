-- a cycle runs Thursday to Tuesday, so it no longer has to be unique per start date
-- (you can close a cycle and start a new one on the same day)
alter table cycles drop constraint if exists cycles_week_start_key;

-- but there can only be ONE open cycle at a time
create unique index one_open_cycle on cycles (status) where status = 'open';
