import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | OnIt Express",
  description:
    "The terms for ordering with OnIt Express — pricing, payment, refunds, and who does what.",
};

export default function TermsPage() {
  return (
    <section className="section white">
      <div className="wrap">
        <div className="intro">
          <div className="eyebrow">Legal</div>
          <h2>Terms of Service</h2>
          <p className="muted">Last updated: December 2, 2026</p>
        </div>

        <div style={{ maxWidth: 720, display: "grid", gap: 24 }}>
          <div>
            <h3>What OnIt Express is</h3>
            <p>
              OnIt Express is a marketplace for ordering from local
              restaurants and stores that don&apos;t offer their own
              delivery. You place an order through the app, a local
              partner makes or gathers the items, and a local courier
              brings them to your door. One order can cover several
              places — each place becomes its own delivery leg, with
              its own courier.
            </p>
          </div>

          <div>
            <h3>How pricing works</h3>
            <p>
              Every item costs the partner&apos;s menu price plus a
              service fee. On top of that, there is a delivery fee
              for each delivery leg — one leg per place in your
              order. You set the delivery fee for each leg at
              checkout (from $10); a courier can take it at the
              amount you offered or bid lower to win the delivery,
              and if a lower bid wins, the difference comes back to
              you. The partner keeps the full menu price. The total
              shown at checkout is the total you pay — Montana has
              no sales tax, so no sales tax is added.
            </p>
          </div>

          <div>
            <h3>Ordering and payment</h3>
            <p>
              When you check out, you pay OnIt Express by card. Card
              payments are processed by Stripe. OnIt Express then
              pays the partner the menu price and the courier the
              delivery fee. You do not pay the restaurant, store, or
              courier directly. Your order is placed once your
              payment succeeds, and the partner is notified right
              away.
            </p>
          </div>

          <div>
            <h3>Cancellations and refunds</h3>
            <p>
              You can cancel an order for a full refund while the
              partner has not yet started preparing it — contact us
              through the site as soon as you can. Once preparation
              has started, a cancellation may only be partly
              refundable. If an order cannot be fulfilled at all, for
              example because a place is closed or out of an item, we
              refund you in full. Refunds go back to the payment
              method you used, and can take a few business days to
              show up depending on your bank.
            </p>
          </div>

          <div>
            <h3>Allergies and dietary information</h3>
            <p>
              Allergen and ingredient information comes from the
              partner, not from OnIt Express. Menus can change, and
              kitchens handle many ingredients, so we cannot
              guarantee that any item is free of a particular
              allergen. If you have an allergy or a dietary
              restriction, check directly with the partner before you
              order, and use the order notes to flag it. OnIt Express
              is not responsible for allergen information provided by
              a partner.
            </p>
          </div>

          <div>
            <h3>Late, missing, or wrong orders</h3>
            <p>
              Delivery times are estimates — traffic, weather, and
              how busy a place is can all add time. If your order is
              late, missing items, or wrong, contact us through the
              site and tell us what happened. We will make it right
              where we can, including a refund for items that never
              arrived or were wrong. If a courier cannot reach you at
              the delivery address, they will try to contact you, and
              the order may be returned — in that case a refund is
              not guaranteed.
            </p>
          </div>

          <div>
            <h3>Who does what</h3>
            <p>
              The partner makes or gathers your items and hands them
              to the courier. The courier picks them up and delivers
              them to you. OnIt Express is the marketplace that takes
              your order and your payment — it is not the restaurant
              or the store, it does not make the food or goods, and
              it is not responsible for the quality or safety of what
              a partner prepares. That is the partner&apos;s
              responsibility.
            </p>
          </div>

          <div>
            <h3>Accounts</h3>
            <p>
              You are responsible for your account and for keeping
              your sign-in details safe, and for giving accurate
              information such as your name and delivery address.
              You must not use the service to order anything
              unlawful, to misuse refunds, or to abuse partners or
              couriers. We may suspend or close accounts that break
              these terms.
            </p>
          </div>

          <div>
            <h3>Changes to these terms</h3>
            <p>
              We may update these terms as the service grows. When
              we do, we will update the date above. Continuing to use
              OnIt Express after a change means you accept the
              updated terms.
            </p>
          </div>

          <div>
            <h3>Governing law</h3>
            <p>
              These terms are governed by the laws of the State of
              Montana, where OnIt Express is based.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
