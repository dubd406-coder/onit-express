import type { Metadata, Viewport } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SetupNotice from "@/components/SetupNotice";
import { CartProvider } from "@/components/CartProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "OnIt Express | Anything local, delivered.",
  description:
    "OnIt Express — order from local restaurants and stores that don't offer their own delivery, and get it delivered by a local courier.",
};

export const viewport: Viewport = {
  themeColor: "#111827",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="topbar">
          <strong>OnIt EXPRESS</strong> — Anything local, delivered.
        </div>
        <SetupNotice />
        <CartProvider>
          <Header />
          <main>{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
