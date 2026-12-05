import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSupabase, isSupabaseConfigured } from "@/lib/supabase-server";
import { demoPartnerById, demoItemsForPartner } from "@/lib/demo-data";
import { categoryImage, categoryName } from "@/lib/types";
import { formatPrice } from "@/lib/stripe";
import AddToCartButton from "@/components/AddToCartButton";
import type { MenuItem, Partner } from "@/lib/types";

export const dynamic = "force-dynamic";

async function getPlace(id: string): Promise<{ partner: Partner; items: MenuItem[] } | null> {
  if (!isSupabaseConfigured()) {
    const partner = demoPartnerById(id);
    if (!partner) return null;
    return { partner, items: demoItemsForPartner(id) };
  }
  try {
    const supabase = await getServerSupabase();
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("partners")
      .select("*, menu_items(*)")
      .eq("id", id)
      .single();
    if (error || !data) return null;
    const partner = data as unknown as Partner;
    const items = ((partner.menu_items ?? []) as MenuItem[]).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    return { partner, items };
  } catch {
    return null;
  }
}

export default async function PlacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const place = await getPlace(id);
  if (!place) notFound();
  const { partner, items } = place;
  const demoMode = !isSupabaseConfigured();
  const available = items.filter((i) => i.is_available);

  return (
    <section className="section white">
      <div className="wrap">
        <p>
          <Link href="/browse" style={{ fontWeight: 800 }}>
            ← Back to browse
          </Link>
        </p>
        <div className="detail">
          <div>
            <div className="detail-photo" aria-hidden>
              <img src={categoryImage(partner.category)} alt="" />
            </div>
            <div style={{ marginTop: 16 }}>
              <div className="meta-row">
                {demoMode && <span className="pill example">EXAMPLE PLACE</span>}
                <span className="pill">{categoryName(partner.category)}</span>
                {partner.city && <span className="tag">{partner.city}</span>}
                {partner.hours && <span className="tag">🕐 {partner.hours}</span>}
                {partner.delivery_radius_miles && (
                  <span className="tag">
                    Delivers within {partner.delivery_radius_miles} miles
                  </span>
                )}
              </div>
              <h2 style={{ margin: "8px 0" }}>{partner.name}</h2>
              <p className="muted">{partner.description}</p>
              {partner.address && (
                <p className="muted" style={{ fontSize: 13 }}>
                  {partner.address}
                  {partner.city ? `, ${partner.city}` : ""}
                </p>
              )}
              <p className="muted" style={{ fontSize: 13 }}>
                This place doesn&apos;t offer its own delivery — OnIt
                Express delivers for them.
              </p>
            </div>
          </div>

          <div className="card">
            <h3>Menu</h3>
            <p className="muted" style={{ fontSize: 13 }}>
              Prices are the menu prices. A service fee and a delivery
              fee are added at checkout — you set the delivery fee
              for each place (from $10), and couriers can take it
              or bid lower to win the delivery.
            </p>
            {available.length === 0 ? (
              <p className="muted">No items available right now.</p>
            ) : (
              available.map((item) => (
                <div key={item.id} className="menu-row">
                  <div>
                    <h4>{item.name}</h4>
                    {item.description && <p>{item.description}</p>}
                    {item.category && (
                      <p style={{ fontSize: 12 }}>{item.category}</p>
                    )}
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div className="price" style={{ fontSize: 16 }}>
                      {formatPrice(item.price_cents)}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <AddToCartButton item={{ ...item, partner }} />
                    </div>
                  </div>
                </div>
              ))
            )}
            <p style={{ marginTop: 16 }}>
              <Link className="btn dark" href="/cart">
                View cart →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
