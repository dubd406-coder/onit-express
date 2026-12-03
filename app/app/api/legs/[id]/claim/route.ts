import { NextResponse } from "next/server";
import {
  getCurrentUser,
  getServiceSupabase,
  isSupabaseConfigured,
} from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/legs/[id]/claim — a courier claims an available leg.
 * Only legs with status "pending" and an order that is paid
 * ("placed" or later) can be claimed, and only by a user whose
 * role is courier. The claim is atomic: the update only succeeds
 * while the leg is still "pending", so two couriers can't claim
 * the same leg.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase isn't connected yet." },
      { status: 503 }
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  const service = getServiceSupabase();
  if (!service) {
    return NextResponse.json(
      { error: "Supabase isn't configured." },
      { status: 503 }
    );
  }

  const { data: profile } = await service
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if ((profile as { role?: string } | null)?.role !== "courier") {
    return NextResponse.json(
      { error: "Only couriers can claim deliveries. Switch your role to courier first." },
      { status: 403 }
    );
  }

  const { data: leg } = await service
    .from("delivery_legs")
    .select("id, status, order_id, orders(status)")
    .eq("id", id)
    .single();
  if (!leg) {
    return NextResponse.json(
      { error: "Delivery not found." },
      { status: 404 }
    );
  }
  const legRow = leg as unknown as {
    id: string;
    status: string;
    order_id: string;
    orders: { status: string } | null;
  };
  if (legRow.status !== "pending") {
    return NextResponse.json(
      { error: "This delivery was already claimed." },
      { status: 409 }
    );
  }
  const orderStatus = legRow.orders?.status;
  if (
    orderStatus !== "placed" &&
    orderStatus !== "accepted" &&
    orderStatus !== "preparing" &&
    orderStatus !== "ready"
  ) {
    return NextResponse.json(
      { error: "This order isn't ready for a courier yet." },
      { status: 400 }
    );
  }

  // Atomic claim: only succeeds while the leg is still pending.
  const { data: claimed, error } = await service
    .from("delivery_legs")
    .update({ courier_id: user.id, status: "assigned" })
    .eq("id", id)
    .eq("status", "pending")
    .select("id")
    .limit(1);
  if (error || !claimed || claimed.length === 0) {
    return NextResponse.json(
      { error: "This delivery was already claimed." },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: true, leg_id: id });
}
