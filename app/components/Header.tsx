import Link from "next/link";
import { getCurrentProfile } from "@/lib/supabase-server";
import CartLink from "./CartLink";

export default async function Header() {
  const profile = await getCurrentProfile();
  const role = (profile as { role?: string } | null)?.role;

  return (
    <header>
      <div className="wrap nav">
        <Link className="brand" href="/">
          OnIt<span>Express</span><span className="tm">™</span>
        </Link>
        <nav className="navlinks">
          <Link href="/browse">Browse</Link>
          <Link href="/browse?category=restaurants">Restaurants</Link>
          <Link href="/browse?category=groceries">Groceries</Link>
          <Link href="/partner/onboard">List your place</Link>
          <Link href="/courier">Deliver</Link>
        </nav>
        <div className="nav-actions">
          <CartLink />
          {profile ? (
            <>
              <span className="user-chip">
                @{(profile as { username?: string }).username}
                {role && role !== "customer" ? ` · ${role}` : ""}
              </span>
              {role === "partner" && (
                <Link className="btn dark small" href="/partner">
                  Partner dashboard
                </Link>
              )}
              {role === "courier" && (
                <Link className="btn dark small" href="/courier">
                  Courier dashboard
                </Link>
              )}
              <Link className="btn ghost small" href="/orders">
                My orders
              </Link>
              {/* Plain <a> + POST form for sign-out: a Next.js <Link>
                  would be prefetched in production and sign the user
                  out in the background (ONIT Market lesson, Dec 2026). */}
              <form method="post" action="/auth/sign-out" style={{ display: "inline" }}>
                <button className="btn ghost small" type="submit">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link className="btn ghost small" href="/auth/sign-in">
                Sign in
              </Link>
              <Link className="btn small" href="/auth/sign-up">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
