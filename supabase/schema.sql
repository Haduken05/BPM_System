-- =====================================================
-- Suki System: tables, security rules, tracker function
-- Paste this whole file in Supabase > SQL Editor > Run
-- =====================================================

-- ---------- 1. TABLES ----------

-- staff accounts (one row per login user)
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text,
  last_name text,
  username text check (username is null or username ~ '^[a-z0-9_.]{3,20}$'),
  role text not null default 'staff' check (role in ('staff', 'admin'))
);

-- customers (suki)
create table suki (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  messenger_name text,          -- name shown in Messenger
  address text,
  contact text,
  delivery_notes text,
  active boolean not null default true,   -- false = removed (added by changes/002)
  removed_reason text,                    -- why they were removed (changes/008)
  removed_at timestamptz,
  created_at timestamptz not null default now()
);

-- vegetables (Carrot, Pechay...)
create table vegetables (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  shelf_life_days int not null default 5,
  active boolean not null default true
);

-- price per vegetable variant (size + quality + unit)
create table variants (
  id uuid primary key default gen_random_uuid(),
  vegetable_id uuid not null references vegetables on delete cascade,
  size text check (size in ('small', 'medium', 'large')),
  quality text check (quality in ('young', 'regular', 'mature')),
  unit text not null default '1 kg',   -- '1 kg', '0.5 kg', '0.25 kg', '1 piece', '1 pack', '1 bundle'
  price numeric(10,2) not null check (price >= 0),
  active boolean not null default true
);

-- weekly cycle
create table cycles (
  id uuid primary key default gen_random_uuid(),
  week_start date not null,            -- the day the cycle started
  status text not null default 'open' check (status in ('open', 'closed')),
  closed_at timestamptz
);

-- only ONE open cycle at a time (added by changes/003)
create unique index one_open_cycle on cycles (status) where status = 'open';

-- customer orders
create table orders (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references cycles,
  suki_id uuid not null references suki,
  code text not null unique,            -- tracking code, set by trigger
  status text not null default 'confirmed'
    check (status in ('confirmed', 'sourcing', 'packed', 'out_for_delivery', 'delivered')),
  is_pahabol boolean not null default false,
  pack_reason text,                     -- why the packed weights differ (changes/009)
  created_at timestamptz not null default now()
);

-- lines inside an order
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders on delete cascade,
  variant_id uuid not null references variants,
  ordered_qty numeric(8,2) not null check (ordered_qty > 0),
  packed_qty numeric(8,2),              -- filled in on Sunday when weighed
  unit_price numeric(10,2) not null,    -- price saved at order time, old bills never change
  by_piece boolean not null default false  -- true: ordered_qty = pieces, packed_qty = kg weighed, unit_price = per-kg price (see changes/011)
);

-- what farmers actually harvested (supplier intake)
create table supplier_intake (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references cycles,
  source text not null,                 -- 'Farm Staff GC', 'Dasma Kadiwa', 'TJ'...
  variant_id uuid not null references variants,
  qty numeric(8,2) not null check (qty > 0),
  cost numeric(10,2) not null check (cost >= 0),   -- total cost paid
  intake_date date not null default current_date
);

-- ---------- 2. TRACKING CODE ----------

-- make a code like SUKI-K7M4 (no 0, O, 1, I so it is easy to read)
create function make_order_code() returns trigger
language plpgsql as $$
declare
  letters text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  new_code text;
begin
  loop
    new_code := 'SUKI-';
    for i in 1..4 loop
      new_code := new_code || substr(letters, 1 + floor(random() * length(letters))::int, 1);
    end loop;
    exit when not exists (select 1 from orders where code = new_code);
  end loop;
  new.code := new_code;
  return new;
end $$;

create trigger orders_make_code
  before insert on orders
  for each row execute function make_order_code();

-- a customer with an order in the open cycle cannot be removed (changes/008)
create function block_suki_removal() returns trigger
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

create trigger suki_block_removal
  before update of active on suki
  for each row execute function block_suki_removal();

-- packed weights that differ need a reason (changes/009)
create function check_packing() returns trigger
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

create trigger orders_check_packing
  before update of status on orders
  for each row execute function check_packing();

-- packing more than ordered is not allowed (same or less only)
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

-- ---------- 3. AUTO PROFILE ON SIGN UP ----------

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, first_name, last_name)
  values (new.id, new.raw_user_meta_data ->> 'first_name', new.raw_user_meta_data ->> 'last_name');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- 4. SECURITY (RLS) ----------

-- helper: is the logged-in user an admin?
create function is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

alter table profiles enable row level security;
alter table suki enable row level security;
alter table vegetables enable row level security;
alter table variants enable row level security;
alter table cycles enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table supplier_intake enable row level security;

-- ASSUMPTION: any logged-in user is a manager (staff) and can work on everything below.
-- Analytics is hidden in the app for non-admins. (business question 20: roles not decided yet)
create policy "staff all" on suki             for all to authenticated using (true) with check (true);
create policy "staff all" on vegetables       for all to authenticated using (true) with check (true);
create policy "staff all" on variants         for all to authenticated using (true) with check (true);
create policy "staff all" on cycles           for all to authenticated using (true) with check (true);
create policy "staff all" on orders           for all to authenticated using (true) with check (true);
create policy "staff all" on order_items      for all to authenticated using (true) with check (true);
create policy "staff all" on supplier_intake  for all to authenticated using (true) with check (true);

-- profiles: everyone logged in can read, only admin can change roles
create policy "read profiles"   on profiles for select to authenticated using (true);
create policy "admin profiles"  on profiles for update to authenticated using (is_admin());
-- a user can change only their own first and last name (see changes/006_profile_names.sql:
-- the update grant is limited to those two columns, so role cannot be changed from the app)
create policy "update own name" on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- (010_username.sql adds username to the update grant: first_name, last_name, username)

-- the login page calls this BEFORE the user is logged in: username in, email out
-- (it is like a Postgres function that skips row security, "security definer")
create or replace function email_for_username(name text) returns text
language sql security definer set search_path = public, auth stable as $$
  select u.email::text
  from profiles p
  join auth.users u on u.id = p.id
  where p.username = lower(trim(name))
$$;

revoke all on function email_for_username(text) from public;
grant execute on function email_for_username(text) to anon, authenticated;

-- anonymous visitors (not logged in) get NO table access at all.

-- ---------- 5. PUBLIC TRACKER FUNCTION ----------

-- the /track page calls this. It returns only ONE order, found by code.
create function get_order_by_code(order_code text) returns jsonb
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

-- ---------- 6. TABLE ACCESS (GRANTS) ----------
-- logged-in users can use the tables, RLS above decides which rows
-- (added from changes/001_grants.sql)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

-- ---------- 7. SYSTEM SETTINGS AND AUTOMATIC START ----------
-- the full SQL is in changes/004_system_settings.sql (table, starting values, auto_start_cycle function)
-- the scheduler that calls it every minute is in changes/005_auto_start_cron.sql
-- also: only ONE open cycle at a time, see changes/003_cycles.sql
