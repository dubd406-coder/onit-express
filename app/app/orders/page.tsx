import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getCurrentUser,
  getServiceSupabase,
  isSupabaseConfigured,
} from "@/lib/supabase-server";
import { ORDER_STATUS_LABELS, type Order } from "@/lib/types";
import { formatPrice } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  if (!isSupabaseConfigured()) {
    return (
      <section className="section white">
        <div className="wrap">
          <h2>My orders</h2>
          <p className="muted">
            Sign in once Supabase is connected (see SETUP.md) to see your
            order history here.
          </p>
        </div>
      </section>
    );
  }
  const user = await getCurrentUser();
  if (!user) redirect("/auth/sign-in?next=/orders");

  const service = getServiceSupabase();
  const { data } = await service!
    .from("orders")
    .select("*, order_items(*), delivery_legs(*, partner:partners(*))")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false });
  const orders = (data as unknown as Order[] | null) ?? [];

  return (
    <section className="section white">
      <div className="wrap">
        <h2>My orders</h2>
        {orders.length === 0 ? (
          <div className="empty">
            <p className="muted">No orders yet.</p>
            <Link className="btn" href="/browse">
              Order something →
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            {orders.map((order) => (
              <article key={order.id} className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <Link href={`/orders/${order.id}`} style={{ fontWeight: 800 }}>
                      Order #{order.id.slice(0, 8)}
                    </Link>
                    <div className="muted" style={{ fontSize: 13 }}>
                      {new Date(order.created_at).toLocaleString()} ·{" "}
                      {(order.order_items ?? []).length} items ·{" "}
                      {(order.delivery_legs ?? []).length}{" "}
                      {(order.delivery_legs ?? []).length === 1
                        ? "delivery"
                        : "deliveries"}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <span className="pill">
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="price" style={{ fontSize: 18 }}>
                      {formatPrice(order.total_cents)}
                    </div>
                    <Link className="btn ghost small" href={`/orders/${order.id}`}>
                      Track →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
