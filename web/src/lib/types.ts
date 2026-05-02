export type UserRole = "customer" | "vendor" | "admin" | "superadmin";

export interface PortalUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string | null;
  avatarUrl: string | null;
  phone: string | null;
  onboardingCompleted: boolean;
}

export type VendorStatus =
  | "pending"
  | "review"
  | "approved"
  | "suspended"
  | "rejected";

export type ListingStatus = "draft" | "active" | "paused" | "archived";

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "pickup"
  | "on_road"
  | "return"
  | "completed"
  | "cancelled"
  | "refunded";

export type PayoutStatus = "pending" | "in_transit" | "paid" | "failed";

export type KycStatus =
  | "not_started"
  | "in_progress"
  | "submitted"
  | "verified"
  | "rejected";

export type VendorTier = "self_service" | "api_partner" | "pickrv_owned";

export type SupplierAdapterType =
  | "generic_feed"
  | "cruise_america"
  | "el_monte"
  | "outdoorsy"
  | "rvshare";

export type SupplierStatus = "active" | "paused" | "errored" | "disabled";

export type SupplierJobStatus = "pending" | "running" | "succeeded" | "failed";

export type FleetContractStatus =
  | "negotiating"
  | "active"
  | "expired"
  | "terminated";

export type FleetAssetStatus =
  | "available"
  | "rented"
  | "maintenance"
  | "out_of_service";

export interface SupplierIntegration {
  id: string;
  externalSource: string;
  name: string;
  adapterType: SupplierAdapterType;
  status: SupplierStatus;
  vendorId: string | null;
  baseUrl: string | null;
  credentialsRef: string | null;
  config: Record<string, unknown>;
  inventorySyncIntervalSeconds: number;
  availabilitySyncIntervalSeconds: number;
  supportsRealTimeAvailability: boolean;
  supportsBookingPush: boolean;
  lastSyncStartedAt: string | null;
  lastSyncFinishedAt: string | null;
  lastSyncStatus: string | null;
  lastError: string | null;
  nextRunAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierSyncLogRow {
  id: string;
  supplierId: string;
  kind: "inventory" | "availability" | "booking_create" | "booking_cancel";
  startedAt: string;
  finishedAt: string | null;
  status: SupplierJobStatus;
  listingsSeen: number;
  listingsCreated: number;
  listingsUpdated: number;
  listingsSkipped: number;
  errorCount: number;
  errors: Array<{ externalId?: string; message: string }>;
}

export interface FleetContract {
  id: string;
  contractCode: string;
  supplierLegalName: string;
  description: string | null;
  vehicleCount: number;
  contractStart: string | null;
  contractEnd: string | null;
  documentUrl: string | null;
  termsSummary: string | null;
  status: FleetContractStatus;
  minDailyRateCents: number | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface FleetAsset {
  id: string;
  contractId: string;
  assetCode: string;
  vin: string | null;
  year: number | null;
  make: string | null;
  model: string | null;
  categoryId: string | null;
  currentStateCode: string | null;
  currentCity: string | null;
  homeBaseAddress: string | null;
  pricePerDayCents: number | null;
  photos: string[];
  status: FleetAssetStatus;
  listingId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface FleetStats {
  contracts: { total: number; active: number; negotiating: number };
  assets: { total: number; available: number; rented: number; maintenance: number };
}

export interface Vendor {
  id: string;
  userId: string;
  businessName: string;
  slug: string;
  legalName: string | null;
  description: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  stateCode: string | null;
  postalCode: string | null;
  status: VendorStatus;
  isSystemVendor: boolean;
  tier?: VendorTier;
  rating: string | null;
  reviewCount: number;
  listingsCount: number;
  createdAt: string;
}

export interface Listing {
  id: string;
  vendorId: string;
  stateCode: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string | null;
  pricePerDay: number;
  pricePerWeek: number | null;
  pricePerMonth: number | null;
  cleaningFee: number | null;
  securityDeposit: number | null;
  minRentalDays: number;
  maxRentalDays: number | null;
  pickupCity: string | null;
  status: ListingStatus;
  isFeatured: boolean;
  rating: string | null;
  reviewCount: number;
  bookingsCount: number;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface VendorStats {
  vendor: { id: string; status: VendorStatus; businessName: string };
  listings: { total: number; active: number; draft: number };
  bookings: {
    total: number;
    upcoming: number;
    inFlight: number;
    completed: number;
    cancelled: number;
    grossCents: number;
    payoutCents: number;
  };
  payouts: { paidCents: number; pendingCents: number };
  rating: { avg: number; count: number };
  kyc: {
    status: KycStatus;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    detailsSubmitted: boolean;
  } | null;
}

export interface AdminStats {
  users: { total: number; customers: number; vendors: number; admins: number };
  vendors: {
    total: number;
    pending: number;
    review: number;
    approved: number;
    suspended: number;
  };
  listings: { total: number; active: number; draft: number };
  bookings: {
    total: number;
    upcoming: number;
    completed: number;
    grossCents: number;
    platformFeeCents: number;
  };
}

export interface State {
  code: string;
  name: string;
  slug: string;
  region: string;
  accentColor: string;
}

export interface VehicleCategory {
  id: string;
  slug: string;
  name: string;
  iconName: string;
  accentColor: string;
}

export interface Booking {
  id: string;
  customerId: string;
  vendorId: string;
  listingId: string;
  status: BookingStatus;
  startDate: string;
  endDate: string;
  pickupLocation: string | null;
  dropoffLocation: string | null;
  daysCount: number;
  subtotal: number;
  cleaningFee?: number | null;
  securityDeposit?: number | null;
  serviceFee?: number | null;
  taxes?: number | null;
  totalPrice: number;
  platformFee: number;
  vendorPayout: number;
  confirmationCode: string | null;
  createdAt: string;
}

export interface AdminBookingRow extends Booking {
  customerEmail: string | null;
  customerName: string | null;
  vendorBusinessName: string | null;
  listingTitle: string | null;
}

export interface Payout {
  id: string;
  vendorId: string;
  bookingId: string | null;
  stripePayoutId: string | null;
  amount: number;
  currency: string;
  status: PayoutStatus;
  arrivalDate: string | null;
  failureReason: string | null;
  createdAt: string;
}

export interface AdminVendorRow {
  id: string;
  userId: string;
  businessName: string;
  slug: string;
  status: VendorStatus;
  stateCode: string | null;
  city: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  isSystemVendor: boolean;
  tier?: VendorTier;
  createdAt: string;
  kycStatus: KycStatus | null;
  chargesEnabled: boolean | null;
  payoutsEnabled: boolean | null;
  verifiedAt: string | null;
}

export interface AdminListingRow {
  id: string;
  title: string;
  slug: string;
  stateCode: string;
  categoryId: string;
  status: ListingStatus;
  isFeatured: boolean;
  pricePerDay: number;
  rating: string | null;
  bookingsCount: number;
  viewCount: number;
  createdAt: string;
  vendorId: string;
  vendorBusinessName: string | null;
  vendorStatus: VendorStatus | null;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string | null;
  actorRole: UserRole | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  metadata: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}
