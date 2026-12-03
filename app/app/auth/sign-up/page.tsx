import Link from "next/link";
import GoogleSignInButton from "@/components/GoogleSignInButton";

/**
 * Sign-up page. Role selection happens here — customer, partner
 * (list a place), or courier (deliver). The role is stored in the
 * sign-up metadata and the DB trigger copies it onto the profile
 * row (see supabase/schema.sql).
 */
export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; role?: string }>;
}) {
  const { error, role } = await searchParams;
  const selectedRole = role === "partner" || role === "courier" ? role : "customer";

  return (
    <section className="section white">
      <div className="wrap">
        <div className="card auth-card">
          <h2>Create your account</h2>
          <p className="muted">
            One account for ordering, listing a place, or delivering —
            pick what you&apos;ll do first.
          </p>
          <form className="form" method="post" action="/api/auth/sign-up">
            <label>
              Username
              <input
                type="text"
                name="username"
                required
                minLength={3}
                maxLength={30}
                autoComplete="username"
                placeholder="e.g. derrick"
              />
            </label>
            <label>
              Email
              <input type="email" name="email" required autoComplete="email" />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <label>
              I&apos;m here to…
              <select name="role" defaultValue={selectedRole}>
                <option value="customer">Order food &amp; goods (customer)</option>
                <option value="partner">List my restaurant or store (partner)</option>
                <option value="courier">Deliver orders (courier)</option>
              </select>
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="btn" type="submit">
              Create account
            </button>
          </form>
          <div className="divider">or</div>
          <GoogleSignInButton />
          <p className="muted" style={{ marginTop: 16, fontSize: 13 }}>
            Already have an account?{" "}
            <Link href="/auth/sign-in" style={{ fontWeight: 800, textDecoration: "underline" }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
