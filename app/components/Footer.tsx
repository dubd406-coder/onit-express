import Link from "next/link";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer>
      <div className="wrap foot">
        <div>
          <Link className="brand" href="/">
            OnIt<span>Express</span><span className="tm">™</span>
          </Link>
          <p>Anything local, delivered.</p>
        </div>
        <div>
          <Link href="/browse">Browse</Link> ·{" "}
          <Link href="/partner/onboard">List your place</Link> ·{" "}
          <Link href="/courier">Become a courier</Link> ·{" "}
          <Link href="/orders">My orders</Link> ·{" "}
          <Link href="/terms">Terms of Service</Link> ·{" "}
          <Link href="/privacy">Privacy Policy</Link>
          <p>© {year} OnIt Express · A sister app to ONIT Market</p>
          <p>
            Partners get the full menu price. Couriers get the full
            delivery fee. The platform keeps a service fee.
          </p>
        </div>
      </div>
    </footer>
  );
}
