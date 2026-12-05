import Stripe from "stripe";

/**
 * Server-only Stripe helpers.
 * No Stripe code runs when keys are missing — every route checks
 * isStripeConfigured() first and returns a clear "not connected"
 * error instead of crashing. No keys are ever hardcoded.
 *
 * Environment variables (see .env.local.example):
 *   STRIPE_SECRET_KEY        Secret key (server only).
 *   STRIPE_PUBLISHABLE_KEY   Publishable key (only needed if client-side
 *                            Stripe.js is added later; Checkout here is
 *                            hosted, so the secret key is enough).
 *   STRIPE_WEBHOOK_SECRET    Signing secret for /api/stripe/webhook.
 *   MARKUP_PERCENT           Platform markup, percent of the items
 *                            subtotal. ONE configurable value.
 *   DELIVERY_FEE_CENTS       Minimum delivery fee per leg, in cents.
 *                            The customer offers the fee for each leg
 *                            (never below this floor) — see lib/pricing.
 *   DELIVERY_FEE_PLATFORM_PERCENT
 *                            The platform's share of the agreed
 *                            delivery amount, in percent. The courier
 *                            keeps the rest. Server only, never shown
 *                            in the UI (customers and couriers see
 *                            dollar amounts only).
 */

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

let stripeClient: Stripe | null = null;

/** Stripe client. Returns null when STRIPE_SECRET_KEY is not set. */
export function getStripe(): Stripe | null {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

/**
 * THE platform markup, in percent of the items subtotal (menu prices).
 * Set MARKUP_PERCENT in .env.local (or Vercel env vars).
 * There is no default in the code — the value must be configured.
 *
 * Read lazily, and only on the server: this module is also imported by
 * client components (for formatPrice), and process.env is not available
 * in the browser — reading it at module scope threw on every page load.
 */
export function getMarkupPercent(): number {
  const raw = Number(process.env.MARKUP_PERCENT);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 100) return raw;
  throw new Error(
    "MARKUP_PERCENT is not set. Set it in .env.local or in the Vercel env vars.",
  );
}

/**
 * THE minimum delivery fee per leg, in cents — the flat-rate floor.
 * A customer offers the delivery fee for each leg at checkout and
 * can raise it for faster service, but never below this. A courier
 * can bid below the offered fee to win a leg, but never below this
 * either. Change DELIVERY_FEE_CENTS in .env.local to change the
 * floor. Default: 1000 ($10.00).
 *
 * This is a dollar amount, not a share — it is shown to customers
 * and couriers as a price, which is fine. The platform's share of
 * the delivery amount (a percentage) never appears in the UI.
 */
export const DELIVERY_FEE_CENTS: number = (() => {
  const raw = Number(process.env.DELIVERY_FEE_CENTS);
  if (Number.isFinite(raw) && raw >= 0) return Math.round(raw);
  return 1000;
})();

/**
 * The platform's share of the courier's TOTAL on a delivery, in
 * percent — the agreed delivery fee PLUS any tip the customer left.
 * Set DELIVERY_FEE_PLATFORM_PERCENT in .env.local (or Vercel env
 * vars); when unset, the default applies. The share applies to the
 * total whether or not there is a tip: with no tip it is simply the
 * share of the agreed fee.
 *
 * Read lazily, and only on the server — like getMarkupPercent,
 * this module is also imported by client components and
 * process.env is not available in the browser.
 */
const DEFAULT_DELIVERY_FEE_PLATFORM_PERCENT = 10;

export function getDeliveryFeePlatformPercent(): number {
  const raw = Number(process.env.DELIVERY_FEE_PLATFORM_PERCENT);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 100) return raw;
  return DEFAULT_DELIVERY_FEE_PLATFORM_PERCENT;
}

/**
 * The platform's share of a courier's total on a delivery, in
 * cents — the agreed delivery fee plus any tip. The courier keeps
 * the rest (see courierDeliveryEarningsCents) — the two always add
 * up to the total exactly.
 */
export function platformDeliveryFeeCents(
  agreedCents: number,
  tipCents: number = 0
): number {
  const total = agreedCents + tipCents;
  return Math.round((total * getDeliveryFeePlatformPercent()) / 100);
}

/**
 * What the courier earns from a delivery, in cents — their share
 * of the agreed fee plus any tip (the total minus the platform's
 * share — the two always add up to the total exactly).
 */
export function courierDeliveryEarningsCents(
  agreedCents: number,
  tipCents: number = 0
): number {
  return agreedCents + tipCents - platformDeliveryFeeCents(agreedCents, tipCents);
}

/** Markup for an items subtotal, in integer cents (rounded). */
export function markupCents(subtotalCents: number): number {
  return Math.round((subtotalCents * getMarkupPercent()) / 100);
}

/** Format integer cents as $X.XX. */
export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
