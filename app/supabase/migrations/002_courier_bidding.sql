-- ============================================================
-- OnIt Express — migration 002: courier bidding
-- Run this in the Supabase SQL Editor (see SETUP.md).
-- Safe to re-run: uses IF NOT EXISTS / guards where possible.
--
-- NOTE (Dec 5, 2026): the Express Supabase project does not exist
-- yet, so this migration has NOT been run live. Run it in the SQL
-- Editor once the project is created, before the next deploy.
--
-- What changes (see lib/bidding.ts, lib/pricing.ts):
--   * The customer offers the delivery fee for each leg at checkout
--     (never below the flat-rate floor). delivery_legs keeps the
--     offered fee and records the final agreed amount — the offered
--     fee, or a lower winning bid. If a lower bid wins, the
--     difference is refunded to the customer (refund_cents).
--   * New leg_bids table: a courier's binding bid to run a leg for
--     less than the offered fee. The lowest open bid wins when the
--     order becomes ready (or immediately, if it already is).
--   * The courier's payout is their share of the leg's TOTAL on
--     the delivery — the AGREED amount plus any tip (see
--     lib/payouts.ts; tipping isn't built yet, so tip_cents is 0
--     for now). The platform keeps its share of that total plus
--     the markup. Dollar amounts only, everywhere.
-- ============================================================

-- ---------- Delivery legs: offered + agreed fees ----------
alter table public.delivery_legs
  add column if not exists offered_fee_cents integer not null default 1000;
-- Backfill from the fee the leg was created with (all existing
-- legs were created at the flat rate, so this is a no-op for them).
update public.delivery_legs
  set offered_fee_cents = fee_cents
  where offered_fee_cents = 1000;

alter table public.delivery_legs
  add column if not exists agreed_fee_cents integer;
alter table public.delivery_legs
  add column if not exists tip_cents integer not null default 0;
alter table public.delivery_legs
  add column if not exists refund_cents integer not null default 0;
alter table public.delivery_legs
  add column if not exists stripe_refund_id text;
alter table public.delivery_legs
  add column if not exists refund_error text;

-- ---------- Leg bids ----------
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

-- ---------- RLS ----------
alter table public.leg_bids enable row level security;

-- Bids are visible to couriers on legs they can see (pending legs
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

-- ---------- Grants ----------
-- (Postgres checks table privileges before RLS — see schema.sql.)
grant select, insert, update on public.leg_bids to anon, authenticated, service_role;
