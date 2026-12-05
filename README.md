# OnIt Express

**Anything local, delivered.**

A separate delivery app from ONIT Market: local restaurants and stores
that don't offer their own delivery list their menus/catalogs, customers
order, and a local courier delivers.

## The deal

- Customer pays: **menu price + service fee + the delivery fee they
  offer per place** in the order (from $10 per leg — offering more
  gets a courier faster).
- The **partner keeps the full menu price**.
- The **courier earns their share of the agreed delivery amount** —
  they can take a leg at the offered fee or bid lower to win it.
  If a lower bid wins, the customer is refunded the difference.
- The **platform keeps the service fee plus its share of the agreed
  delivery amount** — that's all.
- An order with items from several places splits into one delivery leg
  per place, each with its own delivery fee. (A multi-stop option — one
  courier, several places — is planned for later; the data model already
  supports it.)

## Stack

Next.js 16 (App Router + TypeScript) · Supabase (Postgres / Auth) ·
Stripe (hosted Checkout + Connect Accounts v2 payouts).

## Project layout

```
app/                  Next.js app
  app/                Pages: home, browse, places/[id], cart, checkout,
                      orders, partner, courier, auth
  app/api/            API routes: auth, partner, menu-items, stripe
                      (checkout / webhook / onboarding), orders, legs,
                      payouts, profile
  components/         Header, Footer, CartProvider (localStorage cart),
                      PartnerForm, MenuManager, order/leg actions
  lib/                supabase (client/server), stripe, pricing
                      (the whole business model), demo-data, payouts
  supabase/schema.sql Full schema: RLS + explicit Postgres GRANTs
BUILD_PLAN.md         Phases, decisions, what comes next
SETUP.md              Supabase + Stripe + Vercel setup, E2E test plan
```

## Run it

```bash
cd app
npm install
cp .env.local.example .env.local   # fill in Supabase + Stripe keys
npm run dev
```

No keys? The app runs in **demo mode** with clearly-labeled example
places in Columbia Falls, MT. See `SETUP.md` for the full setup.

## Status

Phase 1 built (2026-12-02), local only. Still needed: GitHub repo,
Vercel deploy, Supabase project + schema, Stripe test keys/webhook,
courier API accounts, real partner sign-ups.
