-- the tracker shows the real weight and price of a per-piece line only AFTER the order is Packed
-- (before that it keeps saying "after weighing", even if staff already saved some weights)
create or replace function get_order_by_code(order_code text) returns jsonb
language sql security definer set search_path = public stable as $$
  select jsonb_build_object(
    'code', o.code,
    'status', o.status,
    'is_pahabol', o.is_pahabol,
    'items', coalesce(jsonb_agg(jsonb_build_object(
        'name', v.name,
        'unit', case when p.pending then 'piece' else va.unit end,
        'qty', case when p.pending then i.ordered_qty else coalesce(i.packed_qty, i.ordered_qty) end,
        'price', i.unit_price,
        'pending', p.pending
    )) filter (where i.id is not null), '[]'::jsonb),
    'total', coalesce(sum(
      case when p.pending then 0 else coalesce(i.packed_qty, i.ordered_qty) * i.unit_price end
    ), 0)
  )
  from orders o
  left join order_items i on i.order_id = o.id
  left join lateral (
    select i.by_piece and (i.packed_qty is null or o.status in ('confirmed', 'sourcing')) as pending
  ) p on true
  left join variants va on va.id = i.variant_id
  left join vegetables v on v.id = va.vegetable_id
  where o.code = upper(trim(order_code))
  group by o.id;
$$;

grant execute on function get_order_by_code(text) to anon, authenticated;

notify pgrst, 'reload schema';
