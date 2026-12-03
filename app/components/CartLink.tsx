"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";

/** Cart link with the live item count (header). */
export default function CartLink() {
  const { count } = useCart();
  return (
    <Link className="btn ghost small" href="/cart">
      🛒 Cart{count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
