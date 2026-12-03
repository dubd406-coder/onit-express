import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Payouts (Phase 1).
 *
 * When a delivery leg is delivered, the money owed is recorded in
 * the `payouts` table — nothing is faked:
 *   * the partner is owed the leg's menu-price subtotal,
 *   * the courier is owed the leg's delivery fee.
 * The platform keeps the markup; it never enters a payout row.
 *
 * Paying out uses Stripe Connect transfers: the platform is the
 * merchant of record (it collected the payment at checkout), so it
 * transfers each recipient's share to their Connect account
 * (POST /api/payouts/[id]/release). The recipient must have finished
 * Connect onboarding first — otherwise the release returns a clear
 * error and the payout stays "owed". Transfers are idempotent by
 * payout id: a payout already marked paid is never sent twice.
 */

export interface LegPayoutInput {
  leg_id: string;
  order_id: string;
  partner_id: string;
  partner_owner_id: string;
  partner_subtotal_cents: number;
  courier_id: string | null;
  fee_cents: number;
}

/**
 * Record the two payouts owed for a delivered leg. Safe to call
 * twice — rows are keyed off the leg, so a second call finds the
 * existing rows and does nothing.
 */
export async function recordLegPayouts(
  service: SupabaseClient,
  input: LegPayoutInput
): Promise<void> {
  const { data: existing } = await service
    .from("payouts")
    .select("id, role")
    .eq("leg_id", input.leg_id);
  const have = new Set(
    ((existing as { role: string }[] | null) ?? []).map((r) => r.role)
  );

  const rows: {
    recipient_id: string;
    role: string;
    order_id: string;
    leg_id: string;
    amount_cents: number;
    currency: string;
    status: string;
  }[] = [];
  if (!have.has("partner") && input.partner_subtotal_cents > 0) {
    rows.push({
      recipient_id: input.partner_owner_id,
      role: "partner",
      order_id: input.order_id,
      leg_id: input.leg_id,
      amount_cents: input.partner_subtotal_cents,
      currency: "USD",
      status: "owed",
    });
  }
  if (!have.has("courier") && input.courier_id && input.fee_cents > 0) {
    rows.push({
      recipient_id: input.courier_id,
      role: "courier",
      order_id: input.order_id,
      leg_id: input.leg_id,
      amount_cents: input.fee_cents,
      currency: "USD",
      status: "owed",
    });
  }
  if (rows.length === 0) return;
  const { error } = await service.from("payouts").insert(rows);
  if (error) {
    console.error(
      "[payouts] couldn't record payouts for leg",
      input.leg_id,
      error.message
    );
  }
}
