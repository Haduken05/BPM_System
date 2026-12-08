-- packed weight not equal to the ordered amount: the order needs a reason to become "packed"

alter table orders add column if not exists pack_reason text;

create or replace function check_packing() returns trigger
language plpgsql set search_path = public as $$
begin
  -- back to an earlier step: the old reason no longer counts
  if new.status in ('confirmed', 'sourcing') then
    new.pack_reason := null;
  end if;

  if new.status = 'packed' and old.status in ('confirmed', 'sourcing') then
    if exists (select 1 from order_items i where i.order_id = new.id and coalesce(i.packed_qty, 0) = 0) then
      raise exception 'Weigh every item first.';
    end if;
    if coalesce(trim(new.pack_reason), '') = '' and exists (
      select 1 from order_items i where i.order_id = new.id and i.packed_qty <> i.ordered_qty
    ) then
      raise exception 'The packed weight is not the same as ordered. A reason is needed.';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists orders_check_packing on orders;
create trigger orders_check_packing
  before update of status on orders
  for each row execute function check_packing();

-- make the API see the new column right away
notify pgrst, 'reload schema';
