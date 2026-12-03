import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | OnIt Express",
  description:
    "How OnIt Express collects, uses, and protects your information.",
};

export default function PrivacyPage() {
  return (
    <section className="section white">
      <div className="wrap">
        <div className="intro">
          <div className="eyebrow">Legal</div>
          <h2>Privacy Policy</h2>
          <p className="muted">Last updated: December 2, 2026</p>
        </div>

        <div style={{ maxWidth: 720, display: "grid", gap: 24 }}>
          <div>
            <h3>What OnIt Express is</h3>
            <p>
              OnIt Express is a marketplace for ordering from local
              restaurants and stores that don&apos;t offer their own
              delivery. This policy explains what information we
              collect and what we do with it.
            </p>
          </div>

          <div>
            <h3>What we collect</h3>
            <ul>
              <li>
                <strong>Account information</strong> — your name,
                email address, and the username you choose when you
                sign up. If you sign in with Google, we receive the
                basic profile information Google shares for sign-in.
              </li>
              <li>
                <strong>Delivery information</strong> — the delivery
                address and any delivery instructions you give, so a
                courier can find you.
              </li>
              <li>
                <strong>Order history</strong> — what you ordered,
                from which places, when, and for how much, so you can
                track orders and we can handle refunds and support.
              </li>
              <li>
                <strong>Messages</strong> — messages you send us
                about an order, a refund, or a problem, so we can
                help.
              </li>
            </ul>
          </div>

          <div>
            <h3>Payments</h3>
            <p>
              Card payments are processed by Stripe. OnIt Express
              never sees or stores your full card number.
            </p>
          </div>

          <div>
            <h3>How we share your information</h3>
            <p>
              We share the details needed to fulfill your order, and
              only those details:
            </p>
            <ul>
              <li>
                <strong>With the partner</strong> — your order, your
                name, and any order notes, so they can prepare it.
              </li>
              <li>
                <strong>With the courier</strong> — your name, your
                delivery address, your delivery instructions, and the
                order details, so they can pick it up and deliver it.
              </li>
              <li>
                <strong>With Stripe</strong> — payment details, to
                process your payment and pay partners and couriers.
              </li>
            </ul>
            <p>
              We do not sell your personal information to anyone.
              We will share information with law enforcement only if
              required by law.
            </p>
          </div>

          <div>
            <h3>How we protect your information</h3>
            <p>
              We use reasonable security measures to protect your
              information, including secure sign-in and encrypted
              connections. No system is perfect, and no method of
              transmission over the internet is completely secure, so
              we cannot guarantee absolute security.
            </p>
          </div>

          <div>
            <h3>Your choices</h3>
            <p>
              You can ask us for a copy of the personal information
              we hold about you, or ask us to delete it, by
              contacting us through the site. Deleting your account
              also removes your profile and order history from other
              users&apos; view as far as the system allows; completed
              order records are kept as required for payment and tax
              records.
            </p>
          </div>

          <div>
            <h3>Changes to this policy</h3>
            <p>
              If we change this policy in a way that affects how your
              information is used, we will update the date above and
              post the new version here.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
