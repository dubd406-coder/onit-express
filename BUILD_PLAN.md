# OnIt Express — Build Plan

## Goal
A NEW, separate delivery app (not ONIT Market): local restaurants and
stores that do NOT offer their own delivery list their menus/catalogs;
customers order; a local courier delivers. The app charges menu price +
a service fee + the delivery fee the customer offers per delivery leg
(from $10). The partner gets the full menu price, the courier earns
their share of the agreed delivery amount, the platform keeps the
markup plus its share of the delivery amount.

## Where things stand (Phase 1, 2026-12-02)
- Fresh Next.js 16 app (App Router + TypeScript) at
  `~/workspace/onit-express-build/app`, modeled on the proven ONIT
  Market patterns (same Supabase/Stripe helpers, same demo-mode
  fallback, same Accounts v2 Connect onboarding).
- Home base: Columbia Falls, MT. No GitHub repo, no Vercel deploy yet
  — local only.

## Stack
- **Next.js 16 (App Router) on Vercel** — same hosting as ONIT Market.
- **Supabase** — Postgres database, auth (email + Google), RLS + explicit
  Postgres GRANTs (ONIT lesson: RLS alone is not enough).
- **Stripe** — hosted Checkout for buyers, Connect (Accounts v2) for
  partner + courier payouts, transfers to release payouts.

## Business model (implemented in lib/pricing.ts — one place)
- `subtotal` = menu prices (partner is owed this)
- `markup` = MARKUP_PERCENT (env, default 11) of subtotal (platform keeps)
- `delivery fee` = the customer's offered fee per delivery leg (never
  below the DELIVERY_FEE_CENTS floor, default 1000 = $10.00) — one leg
  per place in the order. Couriers claim a leg at the offered fee or
  bid lower to win it (see lib/bidding.ts); if a lower bid wins, the
  customer is refunded the difference. The courier earns their share
  of the agreed amount; the platform keeps its share of the agreed
  amount plus the markup. Dollar amounts only, everywhere.
- `total` = subtotal + markup + delivery fees
- Multi-place order = one delivery leg per place, each with its own fee.
  A future multi-stop option (one courier, several places) can group
  legs — the data model already supports it; Phase 1 keeps one courier
  per leg and does NOT build multi-stop.

## Phases

### Phase 1 — Done (2026-12-02)
- Database: profiles (role customer | partner | courier | admin),
  partners (+ no_own_delivery attestation), menu_items, orders,
  order_items, delivery_legs, payouts. Full RLS + grants, profile
  auto-create trigger (role from sign-up metadata).
- Auth: email + Google, role selection at sign-up, POST-only sign-out
  (ONIT lesson: a GET sign-out link gets prefetched and signs users out).
- Partner onboarding: create/edit place, attest no own delivery, add/edit
  menu items (price, availability). Role upgrades to partner.
- Customer browse: home + browse by category (Restaurants, Groceries,
  Household, Hardware & Tools, Auto Parts) with search; place page with
  menu; cart in localStorage, multi-place, split into legs at checkout.
- Checkout: Stripe hosted Checkout with transparent line items (menu
  items at menu price + markup line + one delivery-fee line per leg).
  Order confirmation page. Status flow: placed → accepted → preparing
  → ready → picked up → delivered. Webhook: checkout.session.completed
  marks the order placed; async_payment_failed/expired cancels it.
- Partner dashboard: incoming orders to accept/decline, preparing/ready,
  payouts owed. Courier dashboard: available legs, claim, picked up,
  delivered. Customer orders page: history + live status.
- Payouts: Connect onboarding (Accounts v2, Recipient) for partners AND
  couriers; payouts owed recorded in the DB at delivery; release via
  Connect transfer (POST /api/payouts/[id]/release).
- Demo mode: renders with clearly-labeled EXAMPLE places/items in
  Columbia Falls, MT when Supabase/Stripe aren't connected. No real
  menus were scraped — examples only until real partners sign up.

### Phase 2 — Launch prep (next)
- Supabase project + run schema.sql; Stripe test keys + webhook;
  Vercel deploy; end-to-end test purchase (buyer → partner accept →
  courier claim → deliver → payouts recorded → release).
- Real partner sign-ups in Columbia Falls; courier onboarding.
- Courier supply: Uber Direct / DoorDash Drive business accounts for
  overflow, local drivers early on.

### Phase 3 — Growth
- Multi-stop: one courier, several places in one run (extra fee).
- Reviews/ratings for places and couriers, order scheduling, tips.
- Partner dashboard analytics (sales, popular items).
- Mobile app (Expo / React Native) sharing the same backend, or PWA.

### Phase 4 — Scale
- More towns (Kalispell, Whitefish, Missoula), then statewide.
- Ads / promoted places, subscription (free delivery) option.
- Shared ONIT money card / wallet with ONIT Market.

## Decisions needed from Derrick
- Supabase project + Stripe test keys (his accounts) — see SETUP.md.
- GitHub repo + Vercel deploy go-ahead.
- Launch town/date; first partners to recruit.
- Courier API accounts (Uber Direct / DoorDash Drive) — his business info.
