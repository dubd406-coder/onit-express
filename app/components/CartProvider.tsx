"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { priceOrder, type OrderTotals } from "@/lib/pricing";
import type { CartLine } from "@/lib/types";

const STORAGE_KEY = "onit-express-cart";

interface CartContextValue {
  lines: CartLine[];
  totals: OrderTotals;
  count: number;
  addLine: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  setQuantity: (menuItemId: string, quantity: number) => void;
  removeLine: (menuItemId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartLine[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (l) =>
        l &&
        typeof l.menu_item_id === "string" &&
        typeof l.partner_id === "string" &&
        typeof l.name === "string" &&
        Number.isFinite(l.price_cents) &&
        Number.isFinite(l.quantity)
    );
  } catch {
    return [];
  }
}

/**
 * Client-side cart, persisted in localStorage.
 * Multi-place by design: at checkout the cart splits into one
 * delivery leg per place, each with its own delivery fee
 * (see lib/pricing.ts).
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLines(loadCart());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Storage full/blocked — the cart still works in memory.
    }
  }, [lines, loaded]);

  const value = useMemo<CartContextValue>(() => {
    const totals = priceOrder(lines);
    return {
      lines,
      totals,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      addLine: (line, quantity = 1) => {
        setLines((prev) => {
          const existing = prev.find(
            (l) => l.menu_item_id === line.menu_item_id
          );
          if (existing) {
            return prev.map((l) =>
              l.menu_item_id === line.menu_item_id
                ? { ...l, quantity: l.quantity + quantity }
                : l
            );
          }
          return [...prev, { ...line, quantity }];
        });
      },
      setQuantity: (menuItemId, quantity) => {
        setLines((prev) =>
          quantity <= 0
            ? prev.filter((l) => l.menu_item_id !== menuItemId)
            : prev.map((l) =>
                l.menu_item_id === menuItemId ? { ...l, quantity } : l
              )
        );
      },
      removeLine: (menuItemId) => {
        setLines((prev) =>
          prev.filter((l) => l.menu_item_id !== menuItemId)
        );
      },
      clear: () => setLines([]),
    };
  }, [lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
