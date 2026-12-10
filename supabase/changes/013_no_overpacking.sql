-- 013: packing MORE than ordered is not allowed (same or less only).
-- Per-piece lines are skipped: their packed_qty is kilos, their ordered_qty is pieces.
create function check_no_overpack() returns trigger
language plpgsql set search_path = public as $$
begin
  if not new.by_piece and new.packed_qty is not null and new.packed_qty > new.ordered_qty then
    raise exception 'You can not pack more than ordered. Pack the exact amount or less.';
  end if;
  return new;
end $$;

create trigger order_items_no_overpack
  before update of packed_qty on order_items
  for each row execute function check_no_overpack();
