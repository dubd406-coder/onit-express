import { NextResponse } from "next/server";
import { priceOrder, type OrderTotals } from "@/lib/pricing";
import type { CartLine } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Price the cart lines the customer has in localStorage.
 *
 * This runs on the server on purpose: priceOrder needs the platform
 * markup, which lives in a server-only env var. The browser must never
 * see that value, so the client never computes totals itself — it asks
 * here and gets back dollar amounts only. (Computing totals in the
 * browser threw on every page load, because process.env is not
 * available client-side.)
 *
 * Body: { lines, offered_fees?: { partner_id: cents } } — the
 * customer's offered delivery fee per leg. Every fee is clamped
 * into range server-side (never below the flat-rate floor), and
 * checkout re-validates them the same way.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      lines?: unknown;
      offered_fees?: unknown;
    };
    const raw = Array.isArray(body.lines) ? body.lines : [];
    const lines = raw.filter((l): l is CartLine => {
      if (!l || typeof l !== "object") return false;
      const c = l as Record<string, unknown>;
      return (
        typeof c.menu_item_id === "string" &&
        typeof c.partner_id === "string" &&
        typeof c.name === "string" &&
        Number.isFinite(c.price_cents) &&
        Number.isFinite(c.quantity)
      );
    });
    const offeredFees: Record<string, number> = {};
    if (body.offered_fees && typeof body.offered_fees === "object") {
      for (const [key, value] of Object.entries(
        body.offered_fees as Record<string, unknown>
      )) {
        if (typeof value === "number" && Number.isFinite(value)) {
          offeredFees[key] = value;
        }
      }
    }
    const totals: OrderTotals = priceOrder(lines, offeredFees);
    return NextResponse.json({ totals });
  } catch {
    // priceOrder throws when the markup isn't configured server-side.
    return NextResponse.json(
      { error: "Pricing isn't configured yet." },
      { status: 503 },
    );
  }
}
