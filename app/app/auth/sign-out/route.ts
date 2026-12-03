import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * POST /auth/sign-out — signs the user out and clears the session
 * cookies. POST-only, on purpose: the ONIT Market dashboard once
 * rendered sign-out as a Next.js <Link>, and Next.js prefetches
 * visible links in production — the prefetch hit GET /auth/sign-out
 * in the background and signed users out seconds after the page
 * rendered. A POST form is never prefetched.
 */
export async function POST(request: Request) {
  const supabase = await getServerSupabase();
  if (supabase) {
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/", request.url));
}
