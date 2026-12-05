-- run this AFTER 004. It turns on the scheduler and runs the automatic start every minute.
-- (You can also turn on pg_cron in the dashboard: Integrations, Cron.)
create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

-- every minute: the function itself checks the day, the time and the settings
select cron.schedule('auto-start-cycle', '* * * * *', 'select auto_start_cycle()');

-- the scheduler keeps a history of every run, so delete runs older than 7 days
select cron.schedule(
  'job-run-details-cleanup',
  '0 0 * * *',
  $$ delete from cron.job_run_details where end_time < now() - interval '7 days' $$
);
