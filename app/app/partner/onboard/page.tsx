import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getCurrentUser,
  getServiceSupabase,
  isSupabaseConfigured,
} from "@/lib/supabase-server";
import PartnerForm from "@/components/PartnerForm";
import type { Partner } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Partner onboarding — create (or edit) your place. */
export default async function PartnerOnboardPage() {
  if (!isSupabaseConfigured()) {
    return (
      <section className="section white">
        <div className="wrap">
          <h2>List your place</h2>
          <p className="muted">
            Partner onboarding needs Supabase connected (see SETUP.md).
            Until then, here&apos;s how it works: you list your menu or
            catalog, confirm you don&apos;t offer your own delivery, and
            OnIt Express handles the delivery — you keep the full menu
            price on every order.
          </p>
          <Link className="btn" href="/browse">
            See example places →
          </Link>
        </div>
      </section>
    );
  }
  const user = await getCurrentUser();
  if (!user) redirect("/auth/sign-up?role=partner");

  const service = getServiceSupabase();
  const { data } = await service!
    .from("partners")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1);
  const existing = (data as unknown as Partner[] | null)?.[0] ?? null;

  return (
    <section className="section white">
      <div className="wrap">
        <h2>{existing ? "Edit your place" : "List your place"}</h2>
        <p className="muted" style={{ maxWidth: 640 }}>
          {existing
            ? "Update how your place shows up to customers."
            : "Tell customers about your place. Once it's listed, add your menu — and set up payouts so you get paid the full menu price on every order."}
        </p>
        <PartnerForm existing={existing} />
        {existing && (
          <p style={{ marginTop: 16 }}>
            <Link className="btn dark" href="/partner/menu">
              Manage menu →
            </Link>{" "}
            <Link className="btn ghost" href="/partner">
              Partner dashboard
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
