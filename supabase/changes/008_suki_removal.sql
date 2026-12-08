-- removing a customer: keep the reason, and do not allow it while they have an order this cycle

alter table suki add column if not exists removed_reason text;
alter table suki add column if not exists removed_at timestamptz;

-- the rule is checked by the database too, not only by the app
create or replace function block_suki_removal() returns trigger
language plpgsql set search_path = public as $$
begin
  if old.active and not new.active and exists (
    select 1 from orders o
    join cycles c on c.id = o.cycle_id
    where o.suki_id = new.id and c.status = 'open'
  ) then
    raise exception 'This customer has an order in the current cycle.';
  end if;
  return new;
end $$;

drop trigger if exists suki_block_removal on suki;
create trigger suki_block_removal
  before update of active on suki
  for each row execute function block_suki_removal();

-- make the API see the new columns right away
notify pgrst, 'reload schema';
