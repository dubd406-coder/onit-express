import { NextResponse } from "next/server";
import { getServerSupabase, isSupabaseConfigured } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/sign-up — email + password sign-up (form POST).
 * The chosen role + username go into the user metadata; the
 * handle_new_user() DB trigger copies them onto the profile row.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(
      new URL("/auth/sign-up?error=Supabase isn't connected yet.", request.url)
    );
  }
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const username = String(form.get("username") ?? "").trim();
  const role = String(form.get("role") ?? "customer");

  if (!username || username.length < 3) {
    return NextResponse.redirect(
      new URL("/auth/sign-up?error=Pick a username (at least 3 characters).", request.url)
    );
  }
  if (!["customer", "partner", "courier"].includes(role)) {
    return NextResponse.redirect(
      new URL("/auth/sign-up?error=Pick a valid role.", request.url)
    );
  }

  const supabase = await getServerSupabase();
  if (!supabase) {
    return NextResponse.redirect(
      new URL("/auth/sign-up?error=Supabase isn't connected yet.", request.url)
    );
  }
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username, display_name: username, role },
      emailRedirectTo: `${new URL(request.url).origin}/auth/callback`,
    },
  });
  if (error) {
    return NextResponse.redirect(
      new URL(
        `/auth/sign-up?error=${encodeURIComponent(error.message)}`,
        request.url
      )
    );
  }
  // Email confirmation may be on: either way the user lands on the
  // sign-in page with a note to check their inbox if needed.
  return NextResponse.redirect(
    new URL(
      "/auth/sign-in?error=" +
        encodeURIComponent(
          "Account created — check your email to confirm, then sign in."
        ),
      request.url
    )
  );
}
