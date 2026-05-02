// Shared types & helpers for the PickRV shop (equipment + merch).
// Money fields are integer cents.

import { Ionicons } from "@expo/vector-icons";

export type ProductStoreCategory =
  | "camping"
  | "marine"
  | "snow"
  | "hiking"
  | "fishing"
  | "auto"
  | "general";

export type ProductSaleType = "rent" | "buy" | "both";

export type MerchProductType = "tshirt" | "hoodie" | "mug" | "sticker" | "hat" | "tote" | "poster";

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface ShopProduct {
  id: string;
  vendorId: string | null;
  storeCategory: ProductStoreCategory;
  saleType: ProductSaleType;
  title: string;
  slug: string;
  description?: string | null;
  brand?: string | null;
  pricePerDay: number | null;
  price: number | null;
  deposit: number | null;
  shippingCost: number | null;
  stock: number;
  coverUrl: string | null;
  images?: string[] | null;
  specs?: Array<{ label: string; value: string; icon?: string }> | null;
  rating?: string | number | null;
  reviewCount?: number;
  isFeatured: boolean;
  iconName?: string;
  accentColor?: string;
  vendorName?: string | null;
  vendorSlug?: string | null;
}

export interface MerchDesign {
  id: string;
  stateCode: string | null;
  title: string;
  slug: string;
  theme: string;
  description?: string | null;
  imageUrl: string;
  backImageUrl?: string | null;
  palette?: string[] | null;
  tags?: string[] | null;
  sortOrder?: number;
  stateName?: string | null;
  stateAccentColor?: string | null;
}

export interface MerchVariant {
  id: string;
  designId: string;
  productType: MerchProductType;
  color: string;
  sizes: string[];
  price: number;
  shippingCost: number;
  mockupUrl: string;
  isActive: boolean;
}

export interface OrderItemRow {
  id: string;
  orderId: string;
  itemType: "equipment" | "merch";
  productId: string | null;
  merchProductId: string | null;
  designId: string | null;
  title: string;
  variantLabel: string | null;
  size: string | null;
  color: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  rentalDays: number | null;
}

export interface OrderRow {
  id: string;
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  status: OrderStatus;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  currency: string;
  paidAt?: string | null;
  fulfillmentStatus?: string | null;
  createdAt: string;
}

export const STORE_CATEGORIES: Array<{
  slug: ProductStoreCategory;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = [
  { slug: "camping", label: "Camping", icon: "bonfire-outline", color: "#FBBF24" },
  { slug: "hiking", label: "Hiking", icon: "trail-sign-outline", color: "#10B981" },
  { slug: "marine", label: "Marine", icon: "boat-outline", color: "#38BDF8" },
  { slug: "fishing", label: "Fishing", icon: "fish-outline", color: "#0EA5E9" },
  { slug: "snow", label: "Snow", icon: "snow-outline", color: "#A5F3FC" },
  { slug: "auto", label: "Auto", icon: "car-outline", color: "#EF4444" },
  { slug: "general", label: "Tech & More", icon: "musical-notes-outline", color: "#8B5CF6" },
];

export const MERCH_TYPE_LABELS: Record<MerchProductType, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  tshirt: { label: "T-Shirt", icon: "shirt-outline" },
  hoodie: { label: "Hoodie", icon: "shirt-outline" },
  mug: { label: "Mug", icon: "cafe-outline" },
  sticker: { label: "Sticker", icon: "pricetag-outline" },
  hat: { label: "Hat", icon: "ribbon-outline" },
  tote: { label: "Tote", icon: "bag-outline" },
  poster: { label: "Poster", icon: "image-outline" },
};

export const ORDER_STATUS_TONE: Record<OrderStatus, { label: string; color: string }> = {
  pending: { label: "Pending payment", color: "#FBBF24" },
  paid: { label: "Paid", color: "#10B981" },
  processing: { label: "Processing", color: "#38BDF8" },
  shipped: { label: "Shipped", color: "#00E89D" },
  delivered: { label: "Delivered", color: "#00B87E" },
  cancelled: { label: "Cancelled", color: "#94A3B8" },
  refunded: { label: "Refunded", color: "#EF4444" },
};

export function formatCents(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function formatCentsExact(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}
