-- ============================================================
-- OnIt Express — Phase 1 schema
-- Run this in the Supabase SQL Editor (see SETUP.md).
-- Safe to re-run: uses IF NOT EXISTS / ON CONFLICT where possible.
--
-- Business model (see lib/pricing.ts):
--   * Partners are local restaurants/stores that do NOT offer their
--     own delivery (no_own_delivery attestation).
--   * Customer pays menu price + MARKUP_PERCENT markup on the items
--     subtotal + the delivery fee they OFFER for each leg (never
--     below the flat-rate floor — they can raise it for faster
--     service). Couriers claim a leg at the offered fee or bid
--     lower to win it (see lib/bidding.ts); if a lower bid wins,
--     the difference is refunded to the customer.
--   * One delivery leg per place in the order, each with its own fee.
--   * Partner gets the full menu price; courier gets their share of
--     the leg's agreed delivery amount; the platform keeps the
--     markup plus its share of the agreed amount.
--   * A future multi-stop option can group legs under one courier;
--     Phase 1 keeps legs independent (one courier per leg).
-- ============================================================

-- ---------- Extensions ----------
create extension if not exists "pgcrypto";

-- ---------- Profiles ----------
-- One row per auth user. Role picks what the user can do:
-- customer (order), partner (list a place + menu), courier
-- (claim delivery legs), admin (everything).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text,
  role text not null default 'customer'
    check (role in ('customer', 'partner', 'courier', 'admin')),
  phone text,
  stripe_account_id text,
  stripe_onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_username_idx on public.profiles (username);
create index if not exists profiles_role_idx on public.profiles (role);

-- Auto-create a profile row when a user signs up.
-- Username comes from the sign-up metadata (or the email prefix);
-- role comes from the sign-up metadata (customer | partner | courier).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen_username text;
  chosen_role text;
begin
  chosen_username := coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    split_part(new.email, '@', 1)
  );
  chosen_role := coalesce(
    nullif(new.raw_user_meta_data ->> 'role', ''),
    'customer'
  );
  if chosen_role not in ('customer', 'partner', 'courier', 'admin') then
    chosen_role := 'customer';
  end if;
  -- Guarantee uniqueness by appending a short suffix on conflict.
  loop
    begin
      insert into public.profiles (id, username, display_name, role)
      values (
        new.id,
        chosen_username,
        coalesce(new.raw_user_meta_data ->> 'display_name', chosen_username),
        chosen_role
      );
      exit;
    exception when unique_violation then
      chosen_username := chosen_username || '-' || substr(md5(random()::text), 1, 4);
    end;
  end loop;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at fresh.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Partners ----------
-- A local restaurant or store that does NOT offer its own delivery.
-- The owner attests to that (no_own_delivery) when they sign up.
create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  category text not null
    check (category in ('restaurants', 'groceries', 'household', 'hardware', 'auto-parts')),
  description text,
  address text,
  city text,
  hours text,
  delivery_radius_miles integer,
  is_active boolean not null default true,
  no_own_delivery boolean not null default false,
  stripe_account_id text,
  stripe_onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists partners_owner_idx on public.partners (owner_id);
create index if not exists partners_category_idx on public.partners (category);
create index if not exists partners_active_idx on public.partners (is_active, created_at desc);
drop trigger if exists partners_updated_at on public.partners;
create trigger partners_updated_at
  before update on public.partners
  for each row execute function public.set_updated_at();
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- Menu / catalog items ----------
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners (id) on delete cascade,
  name text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  category text,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists menu_items_partner_idx on public.menu_items (partner_id, is_available);
drop trigger if exists menu_items_updated_at on public.menu_items;
create trigger menu_items_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

-- ---------- Orders ----------
-- status flow: pending (awaiting payment) -> placed (paid) ->
-- accepted -> preparing -> ready -> picked_up -> delivered
-- (or cancelled). "Courier assigned" is a leg-level state:
-- a leg moves pending -> assigned when a courier claims it.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'placed', 'accepted', 'preparing', 'ready', 'picked_up', 'delivered', 'cancelled')),
  subtotal_cents integer not null default 0,       -- menu prices only
  markup_cents integer not null default 0,        -- platform markup (MARKUP_PERCENT of subtotal)
  delivery_fees_cents integer not null default 0, -- sum of the per-leg fees
  total_cents integer not null default 0,         -- subtotal + markup + delivery fees
  currency text not null default 'USD',
  delivery_address jsonb,
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  stripe_receipt_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_customer_idx on public.orders (customer_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);
create index if not exists orders_session_idx on public.orders (stripe_checkout_session_id);
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------- Order items ----------
-- name/price are snapshots at order time — the menu can change later.
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  partner_id uuid not null references public.partners (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete set null,
  name text not null,
  price_cents integer not null check (price_cents >= 0),
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_partner_idx on public.order_items (partner_id);

-- ---------- Delivery legs ----------
-- One leg per place in the order. Each leg has its own fee and its
-- own courier (Phase 1: one courier per leg). A future multi-stop
-- option can group legs under one courier — the model already
-- supports it, nothing here needs to change to add it.
-- offered_fee_cents is what the customer offered at checkout (what
-- they were charged); agreed_fee_cents is the final amount — the
-- offered fee, or a lower winning bid — set when the leg is claimed
-- or won. tip_cents is the tip the customer left for the courier
-- (0 until a tip flow is built); the courier's share applies to the
-- agreed fee plus the tip. refund_cents is what went back to the
-- customer when a lower bid won.
create table if not exists public.delivery_legs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  partner_id uuid not null references public.partners (id) on delete cascade,
  courier_id uuid references public.profiles (id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'assigned', 'picked_up', 'delivered')),
  fee_cents integer not null default 1000,
  offered_fee_cents integer not null default 1000,
  agreed_fee_cents integer,
  tip_cents integer not null default 0,
  refund_cents integer not null default 0,
  stripe_refund_id text,
  refund_error text,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists delivery_legs_order_idx on public.delivery_legs (order_id);
create index if not exists delivery_legs_courier_idx on public.delivery_legs (courier_id, created_at desc);
create index if not exists delivery_legs_available_idx on public.delivery_legs (status, created_at desc);
drop trigger if exists delivery_legs_updated_at on public.delivery_legs;
create trigger delivery_legs_updated_at
  before update on public.delivery_legs
  for each row execute function public.set_updated_at();

-- ---------- Leg bids ----------
-- A courier's binding bid to run a leg for less than the customer's
-- offered fee. The lowest open bid wins when the order becomes
-- ready (or immediately, if it already is). A courier claiming the
-- leg at the offered fee beats every bid.
create table if not exists public.leg_bids (
  id uuid primary key default gen_random_uuid(),
  leg_id uuid not null references public.delivery_legs (id) on delete cascade,
  courier_id uuid not null references public.profiles (id) on delete cascade,
  bid_cents integer not null check (bid_cents > 0),
  status text not null default 'open'
    check (status in ('open', 'won', 'lost')),
  created_at timestamptz not null default now()
);
create index if not exists leg_bids_leg_idx on public.leg_bids (leg_id, bid_cents, created_at);
create index if not exists leg_bids_courier_idx on public.leg_bids (courier_id, created_at desc);

-- ---------- Payouts ----------
-- Money owed to partners and couriers, recorded when a leg is
-- delivered. Partner: the leg's menu-price subtotal. Courier: their
-- share of the leg's agreed delivery amount. Paid out via Stripe
-- Connect transfers (see lib/payouts.ts / POST /api/payouts/[id]/release).
create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('partner', 'courier')),
  order_id uuid references public.orders (id) on delete set null,
  leg_id uuid references public.delivery_legs (id) on delete set null,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'USD',
  status text not null default 'owed'
    check (status in ('owed', 'paid', 'failed')),
  stripe_payout_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payouts_recipient_idx on public.payouts (recipient_id, created_at desc);
create index if not exists payouts_status_idx on public.payouts (status, created_at desc);
create index if not exists payouts_leg_idx on public.payouts (leg_id);
drop trigger if exists payouts_updated_at on public.payouts;
create trigger payouts_updated_at
  before update on public.payouts
  for each row execute function public.set_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles enable row level security;
alter table public.partners enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.delivery_legs enable row level security;
alter table public.leg_bids enable row level security;
alter table public.payouts enable row level security;

-- Profiles: anyone can read; a user manages only their own row.
drop policy if exists "profiles_read_all" on public.profiles;
create policy "profiles_read_all" on public.profiles
  for select using (true);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- Partners: anyone can read active partners; owners manage their own.
drop policy if exists "partners_read_active" on public.partners;
create policy "partners_read_active" on public.partners
  for select using (is_active = true or owner_id = auth.uid());
drop policy if exists "partners_insert_own" on public.partners;
create policy "partners_insert_own" on public.partners
  for insert with check (owner_id = auth.uid());
drop policy if exists "partners_update_own" on public.partners;
create policy "partners_update_own" on public.partners
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "partners_delete_own" on public.partners;
create policy "partners_delete_own" on public.partners
  for delete using (owner_id = auth.uid());

-- Menu items: anyone can read items of active partners; the partner
-- owner manages their own menu.
drop policy if exists "menu_items_read" on public.menu_items;
create policy "menu_items_read" on public.menu_items
  for select using (
    exists (select 1 from public.partners p
            where p.id = partner_id and (p.is_active = true or p.owner_id = auth.uid()))
  );
drop policy if exists "menu_items_manage_owner" on public.menu_items;
create policy "menu_items_manage_owner" on public.menu_items
  for all using (
    exists (select 1 from public.partners p
            where p.id = partner_id and p.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.partners p
            where p.id = partner_id and p.owner_id = auth.uid())
  );

-- Orders: the customer reads their own; a partner reads orders that
-- include one of their places; a courier reads orders for legs they
-- claimed (or any leg's order once assigned).
drop policy if exists "orders_read_customer" on public.orders;
create policy "orders_read_customer" on public.orders
  for select using (
    customer_id = auth.uid()
    or exists (select 1 from public.order_items oi
               join public.partners p on p.id = oi.partner_id
               where oi.order_id = id and p.owner_id = auth.uid())
    or exists (select 1 from public.delivery_legs dl
               where dl.order_id = id and dl.courier_id = auth.uid())
  );
drop policy if exists "orders_insert_customer" on public.orders;
create policy "orders_insert_customer" on public.orders
  for insert with check (customer_id = auth.uid());
-- Status changes go through the API routes (service role), not the client.

-- Order items: same visibility as their order.
drop policy if exists "order_items_read" on public.order_items;
create policy "order_items_read" on public.order_items
  for select using (
    exists (select 1 from public.orders o
            where o.id = order_id and (
              o.customer_id = auth.uid()
              or exists (select 1 from public.partners p
                         where p.id = partner_id and p.owner_id = auth.uid())
              or exists (select 1 from public.delivery_legs dl
                         where dl.order_id = o.id and dl.courier_id = auth.uid())
            ))
  );
drop policy if exists "order_items_insert_customer" on public.order_items;
create policy "order_items_insert_customer" on public.order_items
  for insert with check (
    exists (select 1 from public.orders o
            where o.id = order_id and o.customer_id = auth.uid())
  );

-- Delivery legs: unclaimed legs are visible to couriers (so they can
-- see what's available); claimed legs to their courier; partners see
-- legs for their own places; customers see legs for their orders.
drop policy if exists "delivery_legs_read" on public.delivery_legs;
create policy "delivery_legs_read" on public.delivery_legs
  for select using (
    courier_id = auth.uid()
    or status = 'pending'
    or exists (select 1 from public.partners p
               where p.id = partner_id and p.owner_id = auth.uid())
    or exists (select 1 from public.orders o
               where o.id = order_id and o.customer_id = auth.uid())
  );
-- Claims and status changes go through the API routes (service role).

-- Leg bids: visible to couriers on legs they can see (pending legs
-- are public to couriers) and to the courier who placed them.
-- Writes go through the API routes (service role) only.
drop policy if exists "leg_bids_read" on public.leg_bids;
create policy "leg_bids_read" on public.leg_bids
  for select using (
    courier_id = auth.uid()
    or exists (select 1 from public.delivery_legs dl
               where dl.id = leg_id and dl.status = 'pending')
    or exists (select 1 from public.delivery_legs dl
               where dl.id = leg_id and dl.courier_id = auth.uid())
  );

-- Payouts: only the recipient reads their own payouts.
drop policy if exists "payouts_read_own" on public.payouts;
create policy "payouts_read_own" on public.payouts
  for select using (recipient_id = auth.uid());

-- ============================================================
-- Grants
-- Row Level Security is enabled on every table above, and the
-- policies are the real access control. But Postgres checks table
-- privileges before RLS, so without these grants every query fails
-- with "permission denied for table ..." — even for service_role.
-- (ONIT Market lesson: RLS alone is not enough.)
-- ============================================================
grant select, insert, update on public.profiles to anon, authenticated, service_role;
grant select, insert, update, delete on public.partners to anon, authenticated, service_role;
grant select, insert, update, delete on public.menu_items to anon, authenticated, service_role;
grant select, insert, update on public.orders to anon, authenticated, service_role;
grant select, insert on public.order_items to anon, authenticated, service_role;
grant select, insert, update on public.delivery_legs to anon, authenticated, service_role;
grant select, insert, update on public.leg_bids to anon, authenticated, service_role;
grant select, insert, update on public.payouts to anon, authenticated, service_role;
