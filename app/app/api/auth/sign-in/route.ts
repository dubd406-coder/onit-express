import { NextResponse } from "next/server";
import { getServerSupabase, isSupabaseConfigured } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/** POST /api/auth/sign-in — email + password sign-in (form POST). */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(
      new URL("/auth/sign-in?error=Supabase isn't connected yet.", request.url)
    );
  }
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/");
  const dest = next.startsWith("/") ? next : "/";

  const supabase = await getServerSupabase();
  if (!supabase) {
    return NextResponse.redirect(
      new URL("/auth/sign-in?error=Supabase isn't connected yet.", request.url)
    );
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return NextResponse.redirect(
      new URL(
        `/auth/sign-in?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(dest)}`,
        request.url
      )
    );
  }
  return NextResponse.redirect(new URL(dest, request.url));
}
