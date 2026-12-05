import { DELIVERY_FEE_CENTS, markupCents } from "./stripe";
import type { CartLine } from "./types";

/**
 * Order pricing — the whole business model in one place.
 *
 *   subtotal      = sum of menu prices (what the partner is owed)
 *   markup        = MARKUP_PERCENT of subtotal
 *   delivery fees = the customer's offered fee per delivery leg —
 *                   one leg per place in the order (what the courier
 *                   earns from, after the platform's share — see
 *                   lib/stripe.ts; the split is in dollars only)
 *   total         = subtotal + markup + delivery fees
 *
 * The split is recorded on the order and on each delivery leg, so
 * payouts are exact: partner gets their leg's menu-price subtotal,
 * courier gets their share of their leg's agreed delivery amount,
 * platform keeps the markup plus its share of the delivery amount.
 */

/** The most a customer can offer for one leg, in cents ($100).
 * A sanity cap against typos — nobody needs a higher delivery fee. */
export const MAX_OFFERED_FEE_CENTS = 10000;

/**
 * A customer-offered delivery fee, forced into the allowed range:
 * never below the flat-rate floor, never above the cap. The floor
 * is the guarantee — a fee can never price below it, even if the
 * client sends a smaller number (checkout re-validates this too).
 */
export function clampOfferedFee(cents: number): number {
  if (!Number.isFinite(cents)) return DELIVERY_FEE_CENTS;
  return Math.max(
    DELIVERY_FEE_CENTS,
    Math.min(MAX_OFFERED_FEE_CENTS, Math.round(cents))
  );
}

export interface LegTotals {
  partner_id: string;
  partner_name: string;
  /** Menu-price subtotal for this place (the partner's payout). */
  subtotal_cents: number;
  /** The customer's offered delivery fee for this leg. */
  fee_cents: number;
  lines: CartLine[];
}

export interface OrderTotals {
  subtotal_cents: number;
  markup_cents: number;
  delivery_fees_cents: number;
  total_cents: number;
  legs: LegTotals[];
}

/**
 * Group cart lines by place and price the whole order.
 * offeredFees maps partner_id -> the customer's offered delivery fee
 * for that leg, in cents (from the cart page). Missing entries fall
 * back to the flat-rate floor; every fee is clamped into range.
 */
export function priceOrder(
  lines: CartLine[],
  offeredFees?: Record<string, number>
): OrderTotals {
  const byPartner = new Map<string, LegTotals>();
  for (const line of lines) {
    const existing = byPartner.get(line.partner_id);
    const lineTotal = line.price_cents * line.quantity;
    if (existing) {
      existing.subtotal_cents += lineTotal;
      existing.lines.push(line);
    } else {
      byPartner.set(line.partner_id, {
        partner_id: line.partner_id,
        partner_name: line.partner_name,
        subtotal_cents: lineTotal,
        fee_cents: clampOfferedFee(offeredFees?.[line.partner_id] ?? DELIVERY_FEE_CENTS),
        lines: [line],
      });
    }
  }
  const legs = [...byPartner.values()];
  const subtotal_cents = legs.reduce((sum, leg) => sum + leg.subtotal_cents, 0);
  const markup = markupCents(subtotal_cents);
  const delivery_fees_cents = legs.reduce((sum, leg) => sum + leg.fee_cents, 0);
  return {
    subtotal_cents,
    markup_cents: markup,
    delivery_fees_cents,
    total_cents: subtotal_cents + markup + delivery_fees_cents,
    legs,
  };
}
