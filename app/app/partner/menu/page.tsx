import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getCurrentUser,
  getServiceSupabase,
  isSupabaseConfigured,
} from "@/lib/supabase-server";
import MenuManager from "@/components/MenuManager";
import type { MenuItem, Partner } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Partner menu management — add/edit menu & catalog items. */
export default async function PartnerMenuPage() {
  if (!isSupabaseConfigured()) {
    return (
      <section className="section white">
        <div className="wrap">
          <h2>Manage menu</h2>
          <p className="muted">
            Menu management needs Supabase connected (see SETUP.md).
          </p>
        </div>
      </section>
    );
  }
  const user = await getCurrentUser();
  if (!user) redirect("/auth/sign-in?next=/partner/menu");

  const service = getServiceSupabase();
  const { data: partners } = await service!
    .from("partners")
    .select("*, menu_items(*)")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });
  const myPartners = (partners as unknown as Partner[] | null) ?? [];
  if (myPartners.length === 0) redirect("/partner/onboard");
  const partner = myPartners[0];
  const items = ((partner.menu_items ?? []) as MenuItem[]).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  return (
    <section className="section white">
      <div className="wrap">
        <p>
          <Link href="/partner" style={{ fontWeight: 800 }}>
            ← Partner dashboard
          </Link>
        </p>
        <h2>Menu — {partner.name}</h2>
        <p className="muted" style={{ maxWidth: 640 }}>
          Prices are the menu prices customers see. A service fee and the
          delivery fee are added at checkout — you keep the full menu
          price on every order.
        </p>
        <MenuManager partner={partner} items={items} />
      </div>
    </section>
  );
}
