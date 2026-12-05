/** OnIt Express shared types. Money is always integer cents. */

export type UserRole = "customer" | "partner" | "courier" | "admin";

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  role: UserRole;
  phone: string | null;
  /** Stripe Connect account id; null until onboarding starts. */
  stripe_account_id?: string | null;
  /** True once Stripe reports the Connect account can receive transfers. */
  stripe_onboarding_complete?: boolean;
  created_at: string;
  updated_at: string;
}

export type PartnerCategory =
  | "restaurants"
  | "groceries"
  | "household"
  | "hardware"
  | "auto-parts";

export const PARTNER_CATEGORIES: {
  slug: PartnerCategory;
  name: string;
  emoji: string;
  image: string;
  description: string;
}[] = [
  { slug: "restaurants", name: "Restaurants", emoji: "🍽️", image: "/images/cat-restaurants.jpg", description: "Local restaurants that don't deliver — we bring the food to you." },
  { slug: "groceries", name: "Groceries", emoji: "🛒", image: "/images/cat-groceries.jpg", description: "Groceries and everyday food from local stores." },
  { slug: "household", name: "Household", emoji: "🏠", image: "/images/cat-household.jpg", description: "Household goods and everyday essentials." },
  { slug: "hardware", name: "Hardware & Tools", emoji: "🔧", image: "/images/cat-hardware.jpg", description: "Tools, hardware, and building supplies." },
  { slug: "auto-parts", name: "Auto Parts", emoji: "🚗", image: "/images/cat-auto-parts.jpg", description: "Car parts and auto supplies." },
];

export function categoryName(slug: string): string {
  return PARTNER_CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

/** Photo for a category — used for place art and category cards. */
export function categoryImage(slug: string): string {
  return (
    PARTNER_CATEGORIES.find((c) => c.slug === slug)?.image ??
    "/images/cat-groceries.jpg"
  );
}

export interface Partner {
  id: string;
  owner_id: string;
  name: string;
  category: string;
  description: string | null;
  address: string | null;
  city: string | null;
  hours: string | null;
  delivery_radius_miles: number | null;
  is_active: boolean;
  /** Owner attests this place does NOT offer its own delivery. */
  no_own_delivery: boolean;
  stripe_account_id: string | null;
  stripe_onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
  menu_items?: MenuItem[];
  owner?: Profile | null;
}

export interface MenuItem {
  id: string;
  partner_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  category: string | null;
  is_available: boolean;
  created_at: string;
  updated_at: string;
  partner?: Partner | null;
}

/** One delivery leg = one place in an order. A multi-place order
    splits into one leg per place, each with its own delivery fee.
    A future multi-stop option can group legs under one courier;
    Phase 1 keeps legs independent (one courier per leg). */
export type LegStatus = "pending" | "assigned" | "picked_up" | "delivered";

export const LEG_STATUS_LABELS: Record<LegStatus, string> = {
  pending: "Waiting for a courier",
  assigned: "Courier assigned",
  picked_up: "Picked up",
  delivered: "Delivered",
};

export interface DeliveryLeg {
  id: string;
  order_id: string;
  partner_id: string;
  courier_id: string | null;
  status: LegStatus;
  fee_cents: number;
  picked_up_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
  partner?: Partner | null;
  courier?: Profile | null;
}

export type OrderStatus =
  | "pending" // created, awaiting payment
  | "placed" // paid, waiting for the partner to accept
  | "accepted"
  | "preparing"
  | "ready" // ready for courier pickup
  | "picked_up"
  | "delivered"
  | "cancelled";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Payment pending",
  placed: "Placed — waiting for the place to accept",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready for pickup",
  picked_up: "Picked up — on its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** The ordered steps of a successful order, for timelines. */
export const ORDER_FLOW: OrderStatus[] = [
  "placed",
  "accepted",
  "preparing",
  "ready",
  "picked_up",
  "delivered",
];

export interface DeliveryAddress {
  name?: string | null;
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
}

export interface Order {
  id: string;
  customer_id: string;
  status: OrderStatus;
  /** Menu prices only (before markup and delivery fees). */
  subtotal_cents: number;
  /** Platform markup (MARKUP_PERCENT of subtotal). */
  markup_cents: number;
  /** Sum of the per-leg delivery fees. */
  delivery_fees_cents: number;
  /** subtotal + markup + delivery fees. */
  total_cents: number;
  currency: string;
  delivery_address: DeliveryAddress | null;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_receipt_url: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  delivery_legs?: DeliveryLeg[];
  customer?: Profile | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  partner_id: string;
  menu_item_id: string | null;
  /** Snapshot at order time — the menu price/name can change later. */
  name: string;
  price_cents: number;
  quantity: number;
  created_at: string;
  partner?: Partner | null;
}

export type PayoutRole = "partner" | "courier";
export type PayoutStatus = "owed" | "paid" | "failed";

export const PAYOUT_STATUS_LABELS: Record<PayoutStatus, string> = {
  owed: "Owed",
  paid: "Paid",
  failed: "Failed — retry",
};

export interface Payout {
  id: string;
  recipient_id: string;
  role: PayoutRole;
  order_id: string | null;
  leg_id: string | null;
  /** Partner: menu-price subtotal for their leg. Courier: the leg's delivery fee. */
  amount_cents: number;
  currency: string;
  status: PayoutStatus;
  stripe_payout_id: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  recipient?: Profile | null;
  order?: Order | null;
  leg?: DeliveryLeg | null;
}

/** One line in the client-side cart (localStorage). */
export interface CartLine {
  menu_item_id: string;
  partner_id: string;
  partner_name: string;
  name: string;
  price_cents: number;
  quantity: number;
}
