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
 *   DELIVERY_FEE_CENTS       Delivery fee per delivery leg, in cents.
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
 * THE delivery fee per delivery leg, in cents.
 * One leg per place in the order; the courier gets the full fee.
 * Change DELIVERY_FEE_CENTS in .env.local to change it. Default: 499 ($4.99).
 */
export const DELIVERY_FEE_CENTS: number = (() => {
  const raw = Number(process.env.DELIVERY_FEE_CENTS);
  if (Number.isFinite(raw) && raw >= 0) return Math.round(raw);
  return 499;
})();

/** Markup for an items subtotal, in integer cents (rounded). */
export function markupCents(subtotalCents: number): number {
  return Math.round((subtotalCents * getMarkupPercent()) / 100);
}

/** Format integer cents as $X.XX. */
export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
