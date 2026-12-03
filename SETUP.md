# OnIt Express — Setup Guide

## 1. Install & run locally

```bash
cd app
npm install
cp .env.local.example .env.local   # then fill in the values below
npm run dev                        # http://localhost:3000
```

Without any env vars the app runs in **demo mode**: example places and
items in Columbia Falls, MT, with a banner saying so. Sign-in and
checkout are disabled until Supabase + Stripe are connected.

## 2. Supabase

1. Create a project at https://supabase.com (or reuse the ONIT Market
   organization — but use a **separate project** for Express).
2. In the Supabase dashboard, go to **SQL Editor** and run the whole
   file `app/supabase/schema.sql`. It creates the tables, RLS policies,
   grants, and the profile auto-create trigger. (Re-running it is safe.)
3. In **Authentication → Providers**, enable **Email** and **Google**
   (Google needs a Google Cloud OAuth client; set the redirect URL to
   `https://<your-project>.supabase.co/auth/v1/callback`).
4. Copy the project values into `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server only — never expose it)

## 3. Stripe (test mode first)

1. Create/sign in at https://dashboard.stripe.com (test mode).
2. **Developers → API keys**: copy the test secret key
   (`sk_test_...`) into `STRIPE_SECRET_KEY` and the publishable key
   (`pk_test_...`) into `STRIPE_PUBLISHABLE_KEY`.
3. **Developers → Webhooks → Add endpoint**:
   - URL: `https://<your-domain>/api/stripe/webhook`
     (for local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`)
   - Events to send — exactly these three:
     - `checkout.session.completed`
     - `checkout.session.async_payment_failed`
     - `checkout.session.expired`
   - Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.
4. Connect onboarding needs nothing extra in the dashboard — the app
   creates Recipient accounts via Accounts v2 and the onboarding link
   is hosted by Stripe. Test it with Stripe's test data (no real SSN
   needed in test mode for the basic flow).

## 4. Pricing (env only — no code changes)

- `MARKUP_PERCENT=11` — platform markup on the items subtotal.
- `DELIVERY_FEE_CENTS=499` — delivery fee per delivery leg ($4.99).

## 5. Deploy to Vercel

1. Push the app to a GitHub repo (not created yet — see README).
2. Import it in Vercel, set the same env vars from `.env.local`
   (Production + Preview), and deploy.
3. Update the Stripe webhook URL to the live domain and the Google
   OAuth redirect in Supabase to the live domain.

## 6. End-to-end test (test mode)

1. Sign up as a customer, a partner, and a courier (three accounts).
2. Partner: list a place + menu, finish Connect onboarding.
3. Courier: switch role to courier, finish Connect onboarding.
4. Customer: add items from two places to the cart — check the cart
   shows two delivery legs with two $4.99 fees — pay with test card
   `4242 4242 4242 4242`.
5. Partner: accept → preparing → ready. Courier: claim a leg →
   picked up → delivered. Check payouts owed appear on both
   dashboards (partner: menu-price subtotal; courier: delivery fee).
6. Release a payout from the dashboard and confirm the transfer in
   the Stripe test dashboard.

## 7. What still needs Derrick (not code)

- Supabase project + Stripe test keys (his accounts).
- GitHub repo + Vercel deploy.
- Real partner sign-ups (restaurants/stores that don't deliver).
- Courier API accounts for overflow supply (Uber Direct / DoorDash
  Drive business accounts — his business info).
- Switching Stripe to live keys when ready to take real payments.
