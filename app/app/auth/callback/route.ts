import { NextResponse } from "next/server";
import { getServerSupabase, isSupabaseConfigured } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * GET /auth/callback — Google OAuth sends the user back here with a
 * ?code=. We exchange it for a session (cookies are set on the
 * response) and send the user on their way.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/";
  const home = new URL(next.startsWith("/") ? next : "/", request.url);

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(new URL("/auth/sign-in?error=Sign-in failed. Try again.", request.url));
  }
  const supabase = await getServerSupabase();
  if (!supabase) {
    return NextResponse.redirect(new URL("/auth/sign-in?error=Sign-in failed. Try again.", request.url));
  }
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      new URL(`/auth/sign-in?error=${encodeURIComponent(error.message)}`, request.url)
    );
  }
  return NextResponse.redirect(home);
}
