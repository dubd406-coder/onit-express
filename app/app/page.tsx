import Link from "next/link";
import { getServerSupabase, isSupabaseConfigured } from "@/lib/supabase-server";
import { DEMO_PARTNERS } from "@/lib/demo-data";
import { PARTNER_CATEGORIES, categoryImage, categoryName } from "@/lib/types";
import { formatPrice } from "@/lib/stripe";
import type { Partner } from "@/lib/types";

export const revalidate = 60;

async function getFeaturedPartners(): Promise<Partner[]> {
  if (!isSupabaseConfigured()) return DEMO_PARTNERS;
  try {
    const supabase = await getServerSupabase();
    if (!supabase) return DEMO_PARTNERS;
    const { data, error } = await supabase
      .from("partners")
      .select("*, menu_items(*)")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(6);
    if (error || !data || data.length === 0) return DEMO_PARTNERS;
    return data as unknown as Partner[];
  } catch {
    return DEMO_PARTNERS;
  }
}

export default async function Home() {
  const partners = await getFeaturedPartners();
  const demoMode = !isSupabaseConfigured();

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">OnIt Express · Columbia Falls, MT</div>
            <h1>
              Anything local,
              <br />
              delivered.
            </h1>
            <p>
              Order from the local restaurants and stores that don&apos;t
              offer their own delivery — and a local courier brings it to
              your door.
            </p>
            <div className="actions">
              <Link className="btn" href="/browse">
                Order now ↓
              </Link>
              <Link className="btn outline" href="/partner/onboard">
                List your place
              </Link>
            </div>
            <p style={{ fontSize: 13 }}>
              Menu price + service fee · delivery from $10 per place ·
              Partners keep the full menu price
            </p>
          </div>

          <div className="panel">
            <div className="eyebrow">How it works</div>
            <div className="deal">
              <div>
                <span className="icon">🍽️</span>
                <strong>1. Pick a place</strong>
                <small>Restaurants, groceries, hardware &amp; more</small>
              </div>
              <span className="pill">BROWSE</span>
            </div>
            <div className="deal">
              <div>
                <span className="icon">🛒</span>
                <strong>2. Fill your cart</strong>
                <small>One order can cover several places</small>
              </div>
              <span className="pill">ORDER</span>
            </div>
            <div className="deal">
              <div>
                <span className="icon">🛵</span>
                <strong>3. A courier delivers</strong>
                <small>Track it from placed to delivered</small>
              </div>
              <span className="pill">DELIVER</span>
            </div>
            <div className="deal">
              <div>
                <span className="icon">💵</span>
                <strong>Fair split</strong>
                <small>Partners get menu price · couriers get the fee</small>
              </div>
              <span className="pill">FAIR</span>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden>
        <div className="marquee-track">
          {[...PARTNER_CATEGORIES, ...PARTNER_CATEGORIES].map((cat, i) => (
            <img key={`${cat.slug}-${i}`} src={cat.image} alt="" />
          ))}
          <img src="/images/hero-bg.jpg" alt="" />
          <img src="/images/hero-bg.jpg" alt="" />
        </div>
      </div>

      <section className="section white" id="categories">
        <div className="wrap">
          <div className="intro">
            <div className="eyebrow">What can we bring you?</div>
            <h2>Browse by category.</h2>
          </div>
          <div className="grid">
            {PARTNER_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                className="feature"
                href={`/browse?category=${cat.slug}`}
              >
                <div className="feature-art" aria-hidden>
                  <img src={cat.image} alt="" />
                  <span className="feature-name">{cat.name}</span>
                </div>
                <p>{cat.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="places">
        <div className="wrap">
          <div className="intro">
            <div className="eyebrow">Featured places</div>
            <h2>Local places, delivered.</h2>
            <p className="muted">
              {demoMode
                ? "The places below are examples until the backend is connected — real partners list their own menus when they sign up."
                : "Places near you that don't deliver on their own — we handle the delivery."}
            </p>
          </div>
          <div className="grid">
            {partners.map((partner) => (
              <article key={partner.id} className="listing">
                <Link href={`/places/${partner.id}`}>
                  <div className="art" aria-hidden>
                    <img src={categoryImage(partner.category)} alt="" />
                  </div>
                  <div className="listing-body">
                    {demoMode && <span className="pill example">EXAMPLE PLACE</span>}{" "}
                    <span className="pill">{categoryName(partner.category)}</span>
                    <h3>{partner.name}</h3>
                    <p className="muted">{partner.description}</p>
                    <p className="muted" style={{ fontSize: 13 }}>
                      {partner.city ?? "Columbia Falls, MT"}
                      {partner.hours ? ` · ${partner.hours}` : ""}
                    </p>
                    <div className="listing-bottom">
                      <span style={{ fontSize: 13, fontWeight: 800 }}>
                        {(partner.menu_items?.length ?? 0)} items
                      </span>
                      <span className="btn">View menu →</span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
          <p style={{ marginTop: 20 }}>
            <Link className="btn dark" href="/browse">
              Browse all places →
            </Link>
          </p>
        </div>
      </section>

      <section className="section dark-section" id="join">
        <div className="wrap">
          <div className="intro">
            <div className="eyebrow">Join OnIt Express</div>
            <h2>Own a place? Drive a car? Get ONit.</h2>
            <p>
              Restaurants and stores that don&apos;t deliver get new orders
              with zero delivery work. Couriers earn the delivery
              amount shown on every leg they run.
            </p>
          </div>
          <div className="grid">
            <div className="feature">
              <div className="icon">🏪</div>
              <h3>For places</h3>
              <p>
                List your menu or catalog, accept orders, and keep the full
                menu price. No delivery fleet needed.
              </p>
              <Link className="btn small" href="/partner/onboard">
                List your place →
              </Link>
            </div>
            <div className="feature">
              <div className="icon">🛵</div>
              <h3>For couriers</h3>
              <p>
                Claim delivery legs near you, pick up, drop off, and earn
                the delivery amount shown on every leg.
              </p>
              <Link className="btn small" href="/courier">
                Start delivering →
              </Link>
            </div>
            <div className="feature">
              <div className="icon">💳</div>
              <h3>Payments</h3>
              <p>
                Customers pay by card at checkout. Partners and couriers
                get paid through Stripe Connect.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
