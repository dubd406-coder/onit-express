import { DELIVERY_FEE_CENTS, markupCents } from "./stripe";
import type { CartLine } from "./types";

/**
 * Order pricing — the whole business model in one place.
 *
 *   subtotal      = sum of menu prices (what the partner is owed)
 *   markup        = MARKUP_PERCENT of subtotal (what the platform keeps)
 *   delivery fees = DELIVERY_FEE_CENTS per delivery leg — one leg per
 *                   place in the order (what the courier is owed)
 *   total         = subtotal + markup + delivery fees
 *
 * The split is recorded on the order and on each delivery leg, so
 * payouts are exact: partner gets their leg's menu-price subtotal,
 * courier gets their leg's fee, platform keeps the markup.
 */

export interface LegTotals {
  partner_id: string;
  partner_name: string;
  /** Menu-price subtotal for this place (the partner's payout). */
  subtotal_cents: number;
  /** Delivery fee for this leg (the courier's payout). */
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

/** Group cart lines by place and price the whole order. */
export function priceOrder(lines: CartLine[]): OrderTotals {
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
        fee_cents: DELIVERY_FEE_CENTS,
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
