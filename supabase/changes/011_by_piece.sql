-- per-piece orders: no fixed price. The suki orders a NUMBER of pieces, and after packing
-- staff type the real weight in kg. The bill is that weight x the per-kg price.
--   by_piece = true:  ordered_qty = number of pieces, packed_qty = kg weighed (null until packed),
--                     unit_price = the per-kg price saved at order time
alter table order_items add column if not exists by_piece boolean not null default false;

-- packing: a piece line can not be compared with kg, so it never needs a reason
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
      select 1 from order_items i where i.order_id = new.id and not i.by_piece and i.packed_qty <> i.ordered_qty
    ) then
      raise exception 'The packed weight is not the same as ordered. A reason is needed.';
    end if;
  end if;
  return new;
end $$;

-- public tracker: a piece line has no price until it is weighed (total counts weighed lines only)
create or replace function get_order_by_code(order_code text) returns jsonb
language sql security definer set search_path = public stable as $$
  select jsonb_build_object(
    'code', o.code,
    'status', o.status,
    'is_pahabol', o.is_pahabol,
    'items', coalesce(jsonb_agg(jsonb_build_object(
        'name', v.name,
        'unit', case when i.by_piece and i.packed_qty is null then 'piece' else va.unit end,
        'qty', coalesce(i.packed_qty, i.ordered_qty),   -- ASSUMPTION: bill uses packed weight
        'price', i.unit_price,
        'pending', i.by_piece and i.packed_qty is null
    )) filter (where i.id is not null), '[]'::jsonb),
    'total', coalesce(sum(
      case when i.by_piece and i.packed_qty is null then 0
           else coalesce(i.packed_qty, i.ordered_qty) * i.unit_price end
    ), 0)
  )
  from orders o
  left join order_items i on i.order_id = o.id
  left join variants va on va.id = i.variant_id
  left join vegetables v on v.id = va.vegetable_id
  where o.code = upper(trim(order_code))
  group by o.id;
$$;

grant execute on function get_order_by_code(text) to anon, authenticated;

notify pgrst, 'reload schema';
