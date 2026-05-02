// Shared types & helpers for the PickRV marketplace UI.
// Money fields are integer cents.

export type CategorySlug =
  | "rv"
  | "motor"
  | "boat"
  | "jet_ski"
  | "snowmobile"
  | "jeep"
  | "equipment"
  | "trailer";

export interface MarketplaceListing {
  id: string;
  vendorId: string;
  stateCode: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string | null;
  year: number | null;
  make: string | null;
  model: string | null;
  length: string | null;
  sleeps: number | null;
  seats: number | null;
  fuelType: string | null;
  transmission: string | null;
  pricePerDay: number;
  cleaningFee: number;
  securityDeposit: number;
  pickupCity: string | null;
  amenities: string[] | null;
  specs: Array<{ label: string; value: string; icon: string }> | null;
  iconName: string;
  accentColor: string;
  status: string;
  isFeatured: boolean;
  rating: string | number | null;
  reviewCount: number;
  viewCount?: number;
  createdAt: string;
  // Joined fields
  coverUrl?: string | null;
  vendorName?: string | null;
  stateName?: string | null;
  stateAccentColor?: string | null;
  categorySlug?: CategorySlug | null;
  categoryName?: string | null;
}

export interface ListingMedia {
  id: string;
  listingId: string;
  url: string;
  type: string;
  sortOrder: number;
  isCover: boolean;
}

export interface ListingDetailResponse {
  listing: MarketplaceListing;
  media: ListingMedia[];
  vendor: {
    id: string | null;
    name: string | null;
    slug: string | null;
    rating: string | null;
    reviewCount: number | null;
    logoUrl: string | null;
    city: string | null;
  } | null;
  state: { code: string; name: string; accentColor: string | null } | null;
  category: {
    slug: CategorySlug;
    name: string;
    accentColor: string | null;
    iconName: string | null;
  } | null;
  reviews: ReviewItem[];
}

export interface ReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  vendorReply: string | null;
  createdAt: string;
  customerId?: string;
  customerName: string | null;
  customerAvatar: string | null;
}

export interface FavoriteListing extends MarketplaceListing {}

export interface MessageThread {
  otherUserId: string;
  otherUserName: string | null;
  otherUserAvatar: string | null;
  lastBody: string;
  lastAt: string;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  fromUserId: string;
  toUserId: string;
  bookingId: string | null;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface FeaturedState {
  code: string;
  name: string;
  slug: string;
  region: string;
  accentColor: string | null;
  secondaryColor: string | null;
  tagline: string | null;
  heroImageUrl: string | null;
  listingsCount: number;
}

export interface CategoryRow {
  id: string;
  slug: CategorySlug;
  name: string;
  iconName: string | null;
  accentColor: string | null;
  sortOrder: number;
  isActive: boolean;
}

/* ------------------------------ Helpers ----------------------------------- */

export function formatCents(cents: number | null | undefined): string {
  if (cents == null) return "—";
  const dollars = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(dollars);
}

export function formatCentsExact(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export const CATEGORY_TAGLINES: Record<CategorySlug, string> = {
  rv: "Rolling homes for the open road",
  motor: "Premium cars and pickups",
  boat: "Get on the water this weekend",
  jet_ski: "Thrills, throttle, sun",
  snowmobile: "Powder days await",
  jeep: "Off-road, off-grid, off-script",
  equipment: "Pro tools by the day",
  trailer: "Haul anything, anywhere",
};

export const CATEGORY_ICONS: Record<CategorySlug, string> = {
  rv: "rv-truck-outline" as any,
  motor: "car-sport-outline",
  boat: "boat-outline",
  jet_ski: "water-outline",
  snowmobile: "snow-outline",
  jeep: "car-sport-outline",
  equipment: "construct-outline",
  trailer: "cube-outline",
};

export function categoryAccent(slug: string | null | undefined): string {
  const accents: Record<string, string> = {
    rv: "#00E89D",
    motor: "#EF4444",
    boat: "#38BDF8",
    jet_ski: "#06B6D4",
    snowmobile: "#A5F3FC",
    jeep: "#F97316",
    equipment: "#FBBF24",
    trailer: "#8B5CF6",
  };
  return (slug && accents[slug]) || "#00E89D";
}

export function diffDays(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.round(ms / (24 * 60 * 60 * 1000)));
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function parseIso(s: string | null | undefined): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
