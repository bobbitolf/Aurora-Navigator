import { sql, relations } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  jsonb,
  numeric,
  pgEnum,
  uniqueIndex,
  index,
  primaryKey,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/* ============================================================================
 * ENUMS
 * ========================================================================== */

export const userRoleEnum = pgEnum("user_role", [
  "customer",
  "vendor",
  "admin",
  "superadmin",
]);

export const vendorStatusEnum = pgEnum("vendor_status", [
  "pending",
  "review",
  "approved",
  "suspended",
  "rejected",
]);

// Marketplace vendor tier — controls onboarding path, sync behaviour and
// commission policy.  Surfaced to admins only; never exposed in the public
// (customer-facing) API.
export const vendorTierEnum = pgEnum("vendor_tier", [
  "self_service",
  "api_partner",
  "pickrv_owned",
]);

export const supplierAdapterTypeEnum = pgEnum("supplier_adapter_type", [
  "generic_feed",
  "cruise_america",
  "el_monte",
  "outdoorsy",
  "rvshare",
]);

export const supplierStatusEnum = pgEnum("supplier_status", [
  "active",
  "paused",
  "errored",
  "disabled",
]);

export const supplierJobStatusEnum = pgEnum("supplier_job_status", [
  "pending",
  "running",
  "succeeded",
  "failed",
]);

export const supplierJobKindEnum = pgEnum("supplier_job_kind", [
  "inventory",
  "availability",
  "booking_create",
  "booking_cancel",
]);

export const fleetContractStatusEnum = pgEnum("fleet_contract_status", [
  "negotiating",
  "active",
  "expired",
  "terminated",
]);

export const fleetAssetStatusEnum = pgEnum("fleet_asset_status", [
  "available",
  "rented",
  "maintenance",
  "out_of_service",
]);

export const kycStatusEnum = pgEnum("kyc_status", [
  "not_started",
  "in_progress",
  "submitted",
  "verified",
  "rejected",
]);

export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "active",
  "paused",
  "archived",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "pickup",
  "on_road",
  "return",
  "completed",
  "cancelled",
  "refunded",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "succeeded",
  "failed",
  "refunded",
  "disputed",
]);

export const payoutStatusEnum = pgEnum("payout_status", [
  "pending",
  "in_transit",
  "paid",
  "failed",
]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "draft",
  "issued",
  "paid",
  "void",
  "refunded",
]);

/* ============================================================================
 * USERS & AUTH
 * ========================================================================== */

export const users = pgTable(
  "users",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull().default("customer"),
    fullName: text("full_name"),
    avatarUrl: text("avatar_url"),
    phone: text("phone"),
    onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
    travelStyle: text("travel_style"),
    notificationsEnabled: boolean("notifications_enabled").notNull().default(true),
    useMetric: boolean("use_metric").notNull().default(false),
    emailVerifiedAt: timestamp("email_verified_at"),
    tosAcceptedVersion: varchar("tos_accepted_version", { length: 32 }),
    tosAcceptedAt: timestamp("tos_accepted_at"),
    privacyAcceptedVersion: varchar("privacy_accepted_version", { length: 32 }),
    privacyAcceptedAt: timestamp("privacy_accepted_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    emailIdx: uniqueIndex("users_email_idx").on(t.email),
    roleIdx: index("users_role_idx").on(t.role),
  }),
);

// Sessions table for connect-pg-simple
export const sessions = pgTable("sessions", {
  sid: varchar("sid").primaryKey(),
  sess: jsonb("sess").notNull(),
  expire: timestamp("expire", { precision: 6 }).notNull(),
});

/* ============================================================================
 * GEOGRAPHY (50 STATES)
 * ========================================================================== */

export const states = pgTable(
  "states",
  {
    code: varchar("code", { length: 2 }).primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    region: text("region").notNull(),
    accentColor: text("accent_color").notNull().default("#00E89D"),
    secondaryColor: text("secondary_color").notNull().default("#8B5CF6"),
    tagline: text("tagline"),
    heroImageUrl: text("hero_image_url"),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    listingsCount: integer("listings_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    slugIdx: uniqueIndex("states_slug_idx").on(t.slug),
  }),
);

/* ============================================================================
 * VEHICLE CATEGORIES
 * ========================================================================== */

export const vehicleCategories = pgTable(
  "vehicle_categories",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    iconName: text("icon_name").notNull(),
    accentColor: text("accent_color").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    // Optional per-category commission override (basis points). Resolution order
    // when computing platform fee on a booking:
    //   vendors.commissionBpsOverride
    //     -> vehicle_categories.commissionBpsOverride
    //       -> platform_settings.defaultCommissionBps
    commissionBpsOverride: integer("commission_bps_override"),
  },
  (t) => ({
    slugIdx: uniqueIndex("vehicle_categories_slug_idx").on(t.slug),
  }),
);

export const vehicleSubcategories = pgTable(
  "vehicle_subcategories",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    categoryId: varchar("category_id")
      .notNull()
      .references(() => vehicleCategories.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    iconName: text("icon_name"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => ({
    catSlugIdx: uniqueIndex("vehicle_subcat_cat_slug_idx").on(t.categoryId, t.slug),
  }),
);

/* ============================================================================
 * VENDORS
 * ========================================================================== */

export const vendors = pgTable(
  "vendors",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" })
      .unique(),
    businessName: text("business_name").notNull(),
    slug: text("slug").notNull().unique(),
    legalName: text("legal_name"),
    businessType: text("business_type"),
    description: text("description"),
    logoUrl: text("logo_url"),
    coverImageUrl: text("cover_image_url"),
    websiteUrl: text("website_url"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    city: text("city"),
    stateCode: varchar("state_code", { length: 2 }).references(() => states.code),
    postalCode: text("postal_code"),
    country: text("country").notNull().default("US"),
    status: vendorStatusEnum("status").notNull().default("pending"),
    rating: numeric("rating", { precision: 3, scale: 2 }).default("0"),
    reviewCount: integer("review_count").notNull().default(0),
    listingsCount: integer("listings_count").notNull().default(0),
    isSystemVendor: boolean("is_system_vendor").notNull().default(false),
    // Marketplace tier — admin-only metadata that drives onboarding path,
    // sync worker behaviour and commission policy. Customer-facing API
    // responses must never leak this column.
    //   self_service  — individual operator who signed up via /register
    //   api_partner   — inventory pulled via supplier adapter
    //   pickrv_owned  — vehicles operated by PickRV (commission 0%)
    tier: vendorTierEnum("tier").notNull().default("self_service"),
    // Optional per-vendor commission override (in basis points; 1500 = 15.00%).
    // Falls back to platform_settings.defaultCommissionBps when null.
    // For tier='pickrv_owned' the resolver short-circuits to 0 regardless.
    commissionBpsOverride: integer("commission_bps_override"),
    payoutSchedule: text("payout_schedule").notNull().default("weekly"),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    currentAgreementVersion: varchar("current_agreement_version", { length: 32 }),
    currentAgreementSignedAt: timestamp("current_agreement_signed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    userIdx: uniqueIndex("vendors_user_idx").on(t.userId),
    slugIdx: uniqueIndex("vendors_slug_idx").on(t.slug),
    stateIdx: index("vendors_state_idx").on(t.stateCode),
    tierIdx: index("vendors_tier_idx").on(t.tier),
  }),
);

export const vendorKyc = pgTable("vendor_kyc", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vendorId: varchar("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" })
    .unique(),
  status: kycStatusEnum("status").notNull().default("not_started"),
  stripeAccountId: text("stripe_account_id"),
  stripeOnboardingUrl: text("stripe_onboarding_url"),
  stripeChargesEnabled: boolean("stripe_charges_enabled").notNull().default(false),
  stripePayoutsEnabled: boolean("stripe_payouts_enabled").notNull().default(false),
  stripeDetailsSubmitted: boolean("stripe_details_submitted").notNull().default(false),
  einLast4: varchar("ein_last4", { length: 4 }),
  ssnLast4: varchar("ssn_last4", { length: 4 }),
  documentsSubmittedAt: timestamp("documents_submitted_at"),
  verifiedAt: timestamp("verified_at"),
  rejectionReason: text("rejection_reason"),
  metadata: jsonb("metadata"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ============================================================================
 * LISTINGS — money fields stored as INTEGER CENTS (USD)
 * ========================================================================== */

export const listings = pgTable(
  "listings",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: varchar("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    stateCode: varchar("state_code", { length: 2 })
      .notNull()
      .references(() => states.code),
    categoryId: varchar("category_id")
      .notNull()
      .references(() => vehicleCategories.id),
    subcategoryId: varchar("subcategory_id").references(() => vehicleSubcategories.id),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    year: integer("year"),
    make: text("make"),
    model: text("model"),
    length: text("length"),
    sleeps: integer("sleeps"),
    seats: integer("seats"),
    fuelType: text("fuel_type"),
    transmission: text("transmission"),
    // All money fields are integer cents (USD)
    pricePerDay: integer("price_per_day_cents").notNull(),
    pricePerWeek: integer("price_per_week_cents"),
    pricePerMonth: integer("price_per_month_cents"),
    securityDeposit: integer("security_deposit_cents"),
    cleaningFee: integer("cleaning_fee_cents"),
    mileageIncluded: integer("mileage_included"),
    extraMileRate: integer("extra_mile_rate_cents"),
    minRentalDays: integer("min_rental_days").notNull().default(1),
    maxRentalDays: integer("max_rental_days"),
    pickupCity: text("pickup_city"),
    pickupAddress: text("pickup_address"),
    pickupLatitude: numeric("pickup_latitude", { precision: 10, scale: 6 }),
    pickupLongitude: numeric("pickup_longitude", { precision: 10, scale: 6 }),
    amenities: jsonb("amenities").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    specs: jsonb("specs")
      .$type<Array<{ label: string; value: string; icon: string }>>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    iconName: text("icon_name"),
    accentColor: text("accent_color"),
    status: listingStatusEnum("status").notNull().default("draft"),
    isFeatured: boolean("is_featured").notNull().default(false),
    rating: numeric("rating", { precision: 3, scale: 2 }).default("0"),
    reviewCount: integer("review_count").notNull().default(0),
    bookingsCount: integer("bookings_count").notNull().default(0),
    viewCount: integer("view_count").notNull().default(0),
    // Multi-tier ingestion — denormalised from vendors.tier so search/listing
    // queries can filter without a JOIN. Kept in sync by the supplier worker
    // and admin-fleet routes.
    tier: vendorTierEnum("tier").notNull().default("self_service"),
    // Provenance for inventory imported from a supplier adapter. Both columns
    // are nullable for self-service / pickrv_owned listings; for api_partner
    // listings the (external_source, external_id) pair must be unique so we
    // never double-ingest the same upstream record.
    externalSource: text("external_source"),
    externalId: text("external_id"),
    // FK to the owning fleet asset (one-to-one with fleet_assets when set).
    // The unique index makes /publish idempotent under concurrency — two
    // concurrent publish requests for the same asset both attempt to insert
    // and exactly one wins; the other gets ON CONFLICT and updates the
    // existing row instead of producing a duplicate.
    fleetAssetId: varchar("fleet_asset_id").references(
      (): AnyPgColumn => fleetAssets.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    vendorIdx: index("listings_vendor_idx").on(t.vendorId),
    stateIdx: index("listings_state_idx").on(t.stateCode),
    categoryIdx: index("listings_category_idx").on(t.categoryId),
    statusIdx: index("listings_status_idx").on(t.status),
    slugIdx: uniqueIndex("listings_vendor_slug_idx").on(t.vendorId, t.slug),
    tierIdx: index("listings_tier_idx").on(t.tier),
    externalIdx: uniqueIndex("listings_external_source_id_idx").on(
      t.externalSource,
      t.externalId,
    ),
    fleetAssetIdx: uniqueIndex("listings_fleet_asset_id_idx").on(t.fleetAssetId),
  }),
);

export const listingMedia = pgTable(
  "listing_media",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    listingId: varchar("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    type: text("type").notNull().default("image"),
    sortOrder: integer("sort_order").notNull().default(0),
    isCover: boolean("is_cover").notNull().default(false),
    altText: text("alt_text"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    listingIdx: index("listing_media_listing_idx").on(t.listingId),
  }),
);

export const availability = pgTable(
  "availability",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    listingId: varchar("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    startDate: timestamp("start_date").notNull(),
    endDate: timestamp("end_date").notNull(),
    isBlocked: boolean("is_blocked").notNull().default(false),
    note: text("note"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    listingDateIdx: index("availability_listing_date_idx").on(
      t.listingId,
      t.startDate,
      t.endDate,
    ),
  }),
);

/* ============================================================================
 * BOOKINGS, PAYMENTS, PAYOUTS — all money fields are integer cents
 * ========================================================================== */

export const bookings = pgTable(
  "bookings",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    customerId: varchar("customer_id")
      .notNull()
      .references(() => users.id),
    vendorId: varchar("vendor_id")
      .notNull()
      .references(() => vendors.id),
    listingId: varchar("listing_id")
      .notNull()
      .references(() => listings.id),
    status: bookingStatusEnum("status").notNull().default("pending"),
    startDate: timestamp("start_date").notNull(),
    endDate: timestamp("end_date").notNull(),
    pickupLocation: text("pickup_location"),
    dropoffLocation: text("dropoff_location"),
    pricePerDay: integer("price_per_day_cents").notNull(),
    daysCount: integer("days_count").notNull(),
    subtotal: integer("subtotal_cents").notNull(),
    cleaningFee: integer("cleaning_fee_cents").notNull().default(0),
    securityDeposit: integer("security_deposit_cents").notNull().default(0),
    serviceFee: integer("service_fee_cents").notNull().default(0),
    taxes: integer("taxes_cents").notNull().default(0),
    totalPrice: integer("total_price_cents").notNull(),
    platformFee: integer("platform_fee_cents").notNull().default(0),
    vendorPayout: integer("vendor_payout_cents").notNull().default(0),
    route: text("route"),
    notes: text("notes"),
    cancelledAt: timestamp("cancelled_at"),
    cancellationReason: text("cancellation_reason"),
    confirmationCode: varchar("confirmation_code", { length: 16 }).unique(),
    // Free-form metadata used for upstream-supplier integration:
    //   - externalConfirmationId: id returned by adapter.createBooking
    //   - externalUrl: customer-visible deep link from supplier
    //   - lastSyncedAt: ISO timestamp of last successful supplier sync
    // Never returned to public API consumers (admin/vendor portals only).
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    customerIdx: index("bookings_customer_idx").on(t.customerId),
    vendorIdx: index("bookings_vendor_idx").on(t.vendorId),
    listingIdx: index("bookings_listing_idx").on(t.listingId),
    statusIdx: index("bookings_status_idx").on(t.status),
    dateIdx: index("bookings_date_idx").on(t.startDate, t.endDate),
  }),
);

export const payments = pgTable(
  "payments",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    bookingId: varchar("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    stripeChargeId: text("stripe_charge_id"),
    amount: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    paymentMethod: text("payment_method"),
    last4: varchar("last4", { length: 4 }),
    receiptUrl: text("receipt_url"),
    failureReason: text("failure_reason"),
    refundedAmount: integer("refunded_amount_cents").notNull().default(0),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    bookingIdx: index("payments_booking_idx").on(t.bookingId),
    statusIdx: index("payments_status_idx").on(t.status),
  }),
);

export const payouts = pgTable(
  "payouts",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: varchar("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    bookingId: varchar("booking_id").references(() => bookings.id),
    stripeTransferId: text("stripe_transfer_id"),
    stripePayoutId: text("stripe_payout_id"),
    amount: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    status: payoutStatusEnum("status").notNull().default("pending"),
    arrivalDate: timestamp("arrival_date"),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    vendorIdx: index("payouts_vendor_idx").on(t.vendorId),
    statusIdx: index("payouts_status_idx").on(t.status),
  }),
);

/* ============================================================================
 * INVOICES — printable receipts attached to bookings
 * ========================================================================== */

export const invoices = pgTable(
  "invoices",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    bookingId: varchar("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" })
      .unique(),
    customerId: varchar("customer_id")
      .notNull()
      .references(() => users.id),
    vendorId: varchar("vendor_id")
      .notNull()
      .references(() => vendors.id),
    invoiceNumber: varchar("invoice_number", { length: 32 }).notNull().unique(),
    status: invoiceStatusEnum("status").notNull().default("draft"),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    subtotal: integer("subtotal_cents").notNull(),
    taxes: integer("taxes_cents").notNull().default(0),
    fees: integer("fees_cents").notNull().default(0),
    total: integer("total_cents").notNull(),
    lineItems: jsonb("line_items")
      .$type<Array<{ label: string; quantity: number; unitCents: number; totalCents: number }>>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    pdfUrl: text("pdf_url"),
    issuedAt: timestamp("issued_at"),
    dueAt: timestamp("due_at"),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    customerIdx: index("invoices_customer_idx").on(t.customerId),
    vendorIdx: index("invoices_vendor_idx").on(t.vendorId),
    statusIdx: index("invoices_status_idx").on(t.status),
  }),
);

/* ============================================================================
 * EMAIL TEMPLATES — versioned transactional email templates
 * ========================================================================== */

export const emailTemplates = pgTable(
  "email_templates",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    slug: varchar("slug", { length: 64 }).notNull().unique(),
    name: text("name").notNull(),
    subject: text("subject").notNull(),
    bodyHtml: text("body_html").notNull(),
    bodyText: text("body_text"),
    variables: jsonb("variables").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    locale: varchar("locale", { length: 8 }).notNull().default("en-US"),
    version: integer("version").notNull().default(1),
    isActive: boolean("is_active").notNull().default(true),
    updatedBy: varchar("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    slugIdx: uniqueIndex("email_templates_slug_idx").on(t.slug),
  }),
);

/* ============================================================================
 * REVIEWS, MESSAGES, FAVORITES
 * ========================================================================== */

export const reviews = pgTable(
  "reviews",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    bookingId: varchar("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" })
      .unique(),
    listingId: varchar("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    vendorId: varchar("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    customerId: varchar("customer_id")
      .notNull()
      .references(() => users.id),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body"),
    vendorReply: text("vendor_reply"),
    vendorRepliedAt: timestamp("vendor_replied_at"),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    listingIdx: index("reviews_listing_idx").on(t.listingId),
    vendorIdx: index("reviews_vendor_idx").on(t.vendorId),
    customerIdx: index("reviews_customer_idx").on(t.customerId),
  }),
);

export const messages = pgTable(
  "messages",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    bookingId: varchar("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
    fromUserId: varchar("from_user_id")
      .notNull()
      .references(() => users.id),
    toUserId: varchar("to_user_id")
      .notNull()
      .references(() => users.id),
    body: text("body").notNull(),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    bookingIdx: index("messages_booking_idx").on(t.bookingId),
    toUserIdx: index("messages_to_user_idx").on(t.toUserId),
  }),
);

export const favorites = pgTable(
  "favorites",
  {
    userId: varchar("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    listingId: varchar("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.listingId] }),
  }),
);

/* ============================================================================
 * AUDIT LOG
 * ========================================================================== */

export const auditLog = pgTable(
  "audit_log",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    actorUserId: varchar("actor_user_id").references(() => users.id),
    actorRole: userRoleEnum("actor_role"),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    metadata: jsonb("metadata"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    actorIdx: index("audit_log_actor_idx").on(t.actorUserId),
    entityIdx: index("audit_log_entity_idx").on(t.entityType, t.entityId),
    createdIdx: index("audit_log_created_idx").on(t.createdAt),
  }),
);

/* ============================================================================
 * PLATFORM SETTINGS — singleton row, commission/fee policy
 * ========================================================================== */

export const platformSettings = pgTable("platform_settings", {
  id: varchar("id").primaryKey().default("default"),
  // Commission & fees in basis points (1 bp = 0.01%; 1500 = 15%)
  defaultCommissionBps: integer("default_commission_bps").notNull().default(1500),
  defaultServiceFeeBps: integer("default_service_fee_bps").notNull().default(1200),
  payoutSchedule: text("payout_schedule").notNull().default("weekly"),
  currentTosVersion: varchar("current_tos_version", { length: 32 }).notNull().default("2026-05-01"),
  currentPrivacyVersion: varchar("current_privacy_version", { length: 32 }).notNull().default("2026-05-01"),
  currentVendorAgreementVersion: varchar("current_vendor_agreement_version", { length: 32 }).notNull().default("2026-05-01"),
  // List of legal-doc slugs every vendor must have signed at the current
  // platform-settings version before they can finish onboarding or receive a
  // payment. Resolved against `vendor_agreements`. Defaults seed in seed.ts.
  requiredVendorLegalDocs: jsonb("required_vendor_legal_docs")
    .$type<string[]>()
    .notNull()
    .default(sql`'["vendor-agreement","terms-of-service","privacy-policy","refund-policy","insurance-disclaimer","acceptable-use"]'::jsonb`),
  supportEmail: text("support_email").notNull().default("support@pickrv.com"),
  legalEmail: text("legal_email").notNull().default("legal@pickrv.com"),
  brandUrl: text("brand_url").notNull().default("https://pickrv.com"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ============================================================================
 * VENDOR AGREEMENTS — signed legal documents (TOS, Vendor Agreement, etc.)
 * ========================================================================== */

export const vendorAgreements = pgTable(
  "vendor_agreements",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: varchar("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    signedByUserId: varchar("signed_by_user_id")
      .notNull()
      .references(() => users.id),
    documentSlug: varchar("document_slug", { length: 64 }).notNull(),
    documentVersion: varchar("document_version", { length: 32 }).notNull(),
    signedAt: timestamp("signed_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
  },
  (t) => ({
    vendorIdx: index("vendor_agreements_vendor_idx").on(t.vendorId),
    uniq: uniqueIndex("vendor_agreements_vendor_doc_version_idx").on(
      t.vendorId,
      t.documentSlug,
      t.documentVersion,
    ),
  }),
);

/* ============================================================================
 * WEBHOOK EVENTS — Stripe webhook idempotency log
 * ========================================================================== */

export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: varchar("id", { length: 128 }).primaryKey(), // Stripe event.id
    source: varchar("source", { length: 32 }).notNull().default("stripe"),
    type: text("type").notNull(),
    payload: jsonb("payload"),
    receivedAt: timestamp("received_at").notNull().defaultNow(),
    processedAt: timestamp("processed_at"),
    status: varchar("status", { length: 32 }).notNull().default("received"),
    errorMessage: text("error_message"),
    attemptCount: integer("attempt_count").notNull().default(0),
  },
  (t) => ({
    typeIdx: index("webhook_events_type_idx").on(t.type),
    statusIdx: index("webhook_events_status_idx").on(t.status),
    receivedIdx: index("webhook_events_received_idx").on(t.receivedAt),
  }),
);

/* ============================================================================
 * REFUNDS — full + partial refunds tied to payments
 * ========================================================================== */

export const refunds = pgTable(
  "refunds",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    paymentId: varchar("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    bookingId: varchar("booking_id")
      .notNull()
      .references(() => bookings.id),
    stripeRefundId: text("stripe_refund_id").unique(),
    amount: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    status: varchar("status", { length: 32 }).notNull().default("pending"),
    reason: text("reason"),
    initiatedByUserId: varchar("initiated_by_user_id").references(() => users.id),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
  },
  (t) => ({
    paymentIdx: index("refunds_payment_idx").on(t.paymentId),
    bookingIdx: index("refunds_booking_idx").on(t.bookingId),
    statusIdx: index("refunds_status_idx").on(t.status),
  }),
);

/* ============================================================================
 * DISPUTES — chargebacks
 * ========================================================================== */

export const disputes = pgTable(
  "disputes",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    paymentId: varchar("payment_id").references(() => payments.id),
    bookingId: varchar("booking_id").references(() => bookings.id),
    vendorId: varchar("vendor_id").references(() => vendors.id),
    stripeDisputeId: text("stripe_dispute_id").notNull().unique(),
    amount: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    reason: text("reason"),
    status: varchar("status", { length: 32 }).notNull().default("warning_needs_response"),
    evidenceDueBy: timestamp("evidence_due_by"),
    evidenceSubmittedAt: timestamp("evidence_submitted_at"),
    resolvedAt: timestamp("resolved_at"),
    outcome: text("outcome"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    vendorIdx: index("disputes_vendor_idx").on(t.vendorId),
    statusIdx: index("disputes_status_idx").on(t.status),
    bookingIdx: index("disputes_booking_idx").on(t.bookingId),
  }),
);

/* ============================================================================
 * SUPPLIER INTEGRATIONS — third-party fleet APIs (api_partner tier)
 *
 * Each row represents one configured upstream supplier (e.g. Cruise America
 * regional partnership). Credentials NEVER live here — `credentialsRef` is a
 * pointer to a Replit secret name resolved at request time. Adapter calls
 * are idempotent on (externalSource, externalId) so retries don't double-book.
 * ========================================================================== */

export const supplierIntegrations = pgTable(
  "supplier_integrations",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    // Stable machine-readable key for the supplier — also used as
    // `listings.external_source` for inventory imported via this integration.
    externalSource: varchar("external_source", { length: 64 }).notNull().unique(),
    name: text("name").notNull(),
    adapterType: supplierAdapterTypeEnum("adapter_type").notNull(),
    status: supplierStatusEnum("status").notNull().default("paused"),
    // Vendor record that owns the imported listings (one platform vendor row
    // per supplier so reviews/payouts/etc. are properly grouped).
    vendorId: varchar("vendor_id").references(() => vendors.id, {
      onDelete: "set null",
    }),
    baseUrl: text("base_url"),
    // Name of the Replit secret that holds the credentials blob (JSON or
    // bearer token). NEVER store credentials inline — admins set the secret
    // value via Replit's secrets UI; the worker resolves it at request time.
    credentialsRef: text("credentials_ref"),
    // Adapter-specific non-secret config (mappings, supported regions, etc.)
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    inventorySyncIntervalSeconds: integer("inventory_sync_interval_seconds")
      .notNull()
      .default(3600), // hourly inventory by default
    availabilitySyncIntervalSeconds: integer("availability_sync_interval_seconds")
      .notNull()
      .default(300), // 5-minute availability by default
    supportsRealTimeAvailability: boolean("supports_real_time_availability")
      .notNull()
      .default(false),
    supportsBookingPush: boolean("supports_booking_push").notNull().default(false),
    lastSyncStartedAt: timestamp("last_sync_started_at"),
    lastSyncFinishedAt: timestamp("last_sync_finished_at"),
    lastSyncStatus: text("last_sync_status"),
    lastError: text("last_error"),
    nextRunAt: timestamp("next_run_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    sourceIdx: uniqueIndex("supplier_integrations_source_idx").on(t.externalSource),
    statusIdx: index("supplier_integrations_status_idx").on(t.status),
    nextRunIdx: index("supplier_integrations_next_run_idx").on(t.nextRunAt),
  }),
);

export const supplierInventorySyncLog = pgTable(
  "supplier_inventory_sync_log",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    supplierId: varchar("supplier_id")
      .notNull()
      .references(() => supplierIntegrations.id, { onDelete: "cascade" }),
    kind: supplierJobKindEnum("kind").notNull().default("inventory"),
    startedAt: timestamp("started_at").notNull().defaultNow(),
    finishedAt: timestamp("finished_at"),
    status: supplierJobStatusEnum("status").notNull().default("running"),
    listingsSeen: integer("listings_seen").notNull().default(0),
    listingsCreated: integer("listings_created").notNull().default(0),
    listingsUpdated: integer("listings_updated").notNull().default(0),
    listingsSkipped: integer("listings_skipped").notNull().default(0),
    errorCount: integer("error_count").notNull().default(0),
    errors: jsonb("errors").$type<Array<{ externalId?: string; message: string }>>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    triggeredByUserId: varchar("triggered_by_user_id").references(() => users.id),
  },
  (t) => ({
    supplierIdx: index("supplier_sync_log_supplier_idx").on(t.supplierId),
    startedIdx: index("supplier_sync_log_started_idx").on(t.startedAt),
  }),
);

export const supplierSyncJobs = pgTable(
  "supplier_sync_jobs",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    supplierId: varchar("supplier_id")
      .notNull()
      .references(() => supplierIntegrations.id, { onDelete: "cascade" }),
    kind: supplierJobKindEnum("kind").notNull(),
    // Optional pointer for booking_create / booking_cancel jobs.
    bookingId: varchar("booking_id").references(() => bookings.id, {
      onDelete: "set null",
    }),
    status: supplierJobStatusEnum("status").notNull().default("pending"),
    runAfter: timestamp("run_after").notNull().defaultNow(),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    lastError: text("last_error"),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    // Idempotency key for adapter calls — replay-safe.
    idempotencyKey: varchar("idempotency_key", { length: 128 }),
    lockedAt: timestamp("locked_at"),
    lockedBy: varchar("locked_by", { length: 64 }),
    finishedAt: timestamp("finished_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    supplierIdx: index("supplier_sync_jobs_supplier_idx").on(t.supplierId),
    statusIdx: index("supplier_sync_jobs_status_idx").on(t.status),
    runAfterIdx: index("supplier_sync_jobs_run_after_idx").on(t.runAfter),
    idemIdx: uniqueIndex("supplier_sync_jobs_idem_idx").on(t.idempotencyKey),
  }),
);

/* ============================================================================
 * FLEET OPERATIONS — PickRV-owned vehicles (pickrv_owned tier)
 *
 * Contracts back the legal/financial agreement to operate vehicles; assets
 * are individual units. Every active asset is mirrored as a `listings` row
 * via a system vendor (one per region) so the marketplace presents owned
 * inventory through the same surface as third-party listings.
 * ========================================================================== */

export const fleetContracts = pgTable(
  "fleet_contracts",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    contractCode: varchar("contract_code", { length: 64 }).notNull().unique(),
    supplierLegalName: text("supplier_legal_name").notNull(),
    description: text("description"),
    vehicleCount: integer("vehicle_count").notNull().default(0),
    contractStart: timestamp("contract_start"),
    contractEnd: timestamp("contract_end"),
    documentUrl: text("document_url"),
    termsSummary: text("terms_summary"),
    status: fleetContractStatusEnum("status").notNull().default("negotiating"),
    // Optional override of the per-day rate floor (cents) — admins use this
    // to enforce minimum pricing across all assets under a contract.
    minDailyRateCents: integer("min_daily_rate_cents"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    createdByUserId: varchar("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("fleet_contracts_status_idx").on(t.status),
  }),
);

export const fleetAssets = pgTable(
  "fleet_assets",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    contractId: varchar("contract_id")
      .notNull()
      .references(() => fleetContracts.id, { onDelete: "restrict" }),
    // Sequential / VIN-style identifier for ops. Unique platform-wide.
    assetCode: varchar("asset_code", { length: 64 }).notNull().unique(),
    vin: varchar("vin", { length: 32 }),
    year: integer("year"),
    make: text("make"),
    model: text("model"),
    categoryId: varchar("category_id").references(() => vehicleCategories.id),
    currentStateCode: varchar("current_state_code", { length: 2 }).references(
      () => states.code,
    ),
    currentCity: text("current_city"),
    homeBaseAddress: text("home_base_address"),
    pricePerDayCents: integer("price_per_day_cents"),
    photos: jsonb("photos").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    status: fleetAssetStatusEnum("status").notNull().default("available"),
    // The marketplace listing row that mirrors this asset (created by the
    // admin-fleet route after the asset is published).
    listingId: varchar("listing_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    contractIdx: index("fleet_assets_contract_idx").on(t.contractId),
    stateIdx: index("fleet_assets_state_idx").on(t.currentStateCode),
    statusIdx: index("fleet_assets_status_idx").on(t.status),
    codeIdx: uniqueIndex("fleet_assets_code_idx").on(t.assetCode),
  }),
);

/**
 * Fleet pricing rules — admins author rules that resolve to an effective
 * `pricePerDayCents` for fleet_assets. Scope is (state | category | season)
 * with all three independently optional. When multiple rules match an asset
 * the highest `priority` wins; ties break by most-recent updatedAt.
 *
 * Rules apply via POST /api/admin/fleet/pricing-rules/apply which iterates
 * fleet_assets and writes the resolved price into pricePerDayCents. We
 * apply on demand rather than on every read so the asset's price is
 * stable and indexable.
 */
export const fleetPricingRules = pgTable(
  "fleet_pricing_rules",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    name: text("name").notNull(),
    stateCode: varchar("state_code", { length: 2 }).references(
      () => states.code,
    ),
    categoryId: varchar("category_id").references(() => vehicleCategories.id),
    seasonStart: timestamp("season_start"),
    seasonEnd: timestamp("season_end"),
    // Exactly one of these is non-null (validated at the API layer).
    absolutePriceCents: integer("absolute_price_cents"),
    multiplierBps: integer("multiplier_bps"),
    priority: integer("priority").notNull().default(100),
    status: text("status").notNull().default("active"),
    createdByUserId: varchar("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("fleet_pricing_rules_status_idx").on(t.status),
    priorityIdx: index("fleet_pricing_rules_priority_idx").on(t.priority),
  }),
);

/* ============================================================================
 * RELATIONS
 * ========================================================================== */

export const usersRelations = relations(users, ({ one, many }) => ({
  vendor: one(vendors, { fields: [users.id], references: [vendors.userId] }),
  bookings: many(bookings),
  reviews: many(reviews),
  favorites: many(favorites),
  invoices: many(invoices),
}));

export const vendorsRelations = relations(vendors, ({ one, many }) => ({
  user: one(users, { fields: [vendors.userId], references: [users.id] }),
  state: one(states, { fields: [vendors.stateCode], references: [states.code] }),
  kyc: one(vendorKyc, { fields: [vendors.id], references: [vendorKyc.vendorId] }),
  listings: many(listings),
  bookings: many(bookings),
  payouts: many(payouts),
  reviews: many(reviews),
  invoices: many(invoices),
}));

export const listingsRelations = relations(listings, ({ one, many }) => ({
  vendor: one(vendors, { fields: [listings.vendorId], references: [vendors.id] }),
  state: one(states, { fields: [listings.stateCode], references: [states.code] }),
  category: one(vehicleCategories, {
    fields: [listings.categoryId],
    references: [vehicleCategories.id],
  }),
  subcategory: one(vehicleSubcategories, {
    fields: [listings.subcategoryId],
    references: [vehicleSubcategories.id],
  }),
  media: many(listingMedia),
  availability: many(availability),
  bookings: many(bookings),
  reviews: many(reviews),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  customer: one(users, { fields: [bookings.customerId], references: [users.id] }),
  vendor: one(vendors, { fields: [bookings.vendorId], references: [vendors.id] }),
  listing: one(listings, { fields: [bookings.listingId], references: [listings.id] }),
  payments: many(payments),
  review: one(reviews, { fields: [bookings.id], references: [reviews.bookingId] }),
  invoice: one(invoices, { fields: [bookings.id], references: [invoices.bookingId] }),
}));

export const supplierIntegrationsRelations = relations(
  supplierIntegrations,
  ({ one, many }) => ({
    vendor: one(vendors, {
      fields: [supplierIntegrations.vendorId],
      references: [vendors.id],
    }),
    syncLogs: many(supplierInventorySyncLog),
    jobs: many(supplierSyncJobs),
  }),
);

export const supplierInventorySyncLogRelations = relations(
  supplierInventorySyncLog,
  ({ one }) => ({
    supplier: one(supplierIntegrations, {
      fields: [supplierInventorySyncLog.supplierId],
      references: [supplierIntegrations.id],
    }),
  }),
);

export const supplierSyncJobsRelations = relations(
  supplierSyncJobs,
  ({ one }) => ({
    supplier: one(supplierIntegrations, {
      fields: [supplierSyncJobs.supplierId],
      references: [supplierIntegrations.id],
    }),
    booking: one(bookings, {
      fields: [supplierSyncJobs.bookingId],
      references: [bookings.id],
    }),
  }),
);

export const fleetContractsRelations = relations(fleetContracts, ({ many }) => ({
  assets: many(fleetAssets),
}));

export const fleetAssetsRelations = relations(fleetAssets, ({ one }) => ({
  contract: one(fleetContracts, {
    fields: [fleetAssets.contractId],
    references: [fleetContracts.id],
  }),
  state: one(states, {
    fields: [fleetAssets.currentStateCode],
    references: [states.code],
  }),
  category: one(vehicleCategories, {
    fields: [fleetAssets.categoryId],
    references: [vehicleCategories.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  booking: one(bookings, { fields: [invoices.bookingId], references: [bookings.id] }),
  customer: one(users, { fields: [invoices.customerId], references: [users.id] }),
  vendor: one(vendors, { fields: [invoices.vendorId], references: [vendors.id] }),
}));

/* ============================================================================
 * ZOD SCHEMAS
 * ========================================================================== */

export const insertUserSchema = createInsertSchema(users, {
  email: (s) => s.email().toLowerCase(),
}).pick({
  email: true,
  passwordHash: true,
  fullName: true,
  role: true,
});

export const registerUserSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(100),
  fullName: z.string().min(1).max(120).optional(),
  businessName: z.string().min(1).max(120).optional(),
  role: z.enum(["customer", "vendor"]).optional().default("customer"),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});

export const insertVendorSchema = createInsertSchema(vendors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  rating: true,
  reviewCount: true,
  listingsCount: true,
});

export const insertListingSchema = createInsertSchema(listings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  rating: true,
  reviewCount: true,
  bookingsCount: true,
  viewCount: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  confirmationCode: true,
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmailTemplateSchema = createInsertSchema(emailTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStateSchema = createInsertSchema(states);
export const insertCategorySchema = createInsertSchema(vehicleCategories);
export const insertSubcategorySchema = createInsertSchema(vehicleSubcategories);

export const insertSupplierIntegrationSchema = createInsertSchema(
  supplierIntegrations,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastSyncStartedAt: true,
  lastSyncFinishedAt: true,
  lastSyncStatus: true,
  lastError: true,
  nextRunAt: true,
});

export const insertFleetContractSchema = createInsertSchema(fleetContracts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFleetAssetSchema = createInsertSchema(fleetAssets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  listingId: true,
});

/* ============================================================================
 * SHOP — Equipment Store + Per-State Print-on-Demand Merch
 * ==========================================================================
 * Money fields are integer cents.
 *  - products       : equipment for rent and/or buy (PickRV-owned + vendor)
 *  - merchDesigns   : artwork records (per-state or global)
 *  - merchProducts  : design × product type × color (sellable POD SKUs)
 *  - orders         : customer orders (mixed cart of products + merch)
 *  - orderItems     : line items in an order
 * ========================================================================== */

export const productStoreCategoryEnum = pgEnum("product_store_category", [
  "camping",
  "marine",
  "snow",
  "hiking",
  "fishing",
  "auto",
  "general",
]);

export const productSaleTypeEnum = pgEnum("product_sale_type", [
  "rent",
  "buy",
  "both",
]);

export const merchProductTypeEnum = pgEnum("merch_product_type", [
  "tshirt",
  "hoodie",
  "mug",
  "sticker",
  "hat",
  "tote",
  "poster",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);

export const orderItemTypeEnum = pgEnum("order_item_type", [
  "equipment",
  "merch",
]);

export const products = pgTable(
  "products",
  {
    id: text("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: text("vendor_id").references(() => vendors.id, { onDelete: "set null" }),
    storeCategory: productStoreCategoryEnum("store_category").notNull().default("general"),
    saleType: productSaleTypeEnum("sale_type").notNull().default("buy"),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    brand: text("brand"),
    sku: text("sku"),
    pricePerDay: integer("price_per_day_cents"),
    price: integer("price_cents"),
    deposit: integer("deposit_cents").default(0),
    shippingCost: integer("shipping_cost_cents").default(0),
    stock: integer("stock").notNull().default(0),
    weightOz: integer("weight_oz"),
    dimensions: jsonb("dimensions").$type<{ length?: number; width?: number; height?: number; unit?: string }>(),
    coverUrl: text("cover_url"),
    images: jsonb("images").$type<string[]>().default(sql`'[]'::jsonb`),
    specs: jsonb("specs").$type<Array<{ label: string; value: string; icon?: string }>>().default(sql`'[]'::jsonb`),
    rating: numeric("rating", { precision: 3, scale: 2 }).default("0"),
    reviewCount: integer("review_count").notNull().default(0),
    isFeatured: boolean("is_featured").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    iconName: text("icon_name").default("cube-outline"),
    accentColor: text("accent_color").default("#FBBF24"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    catIdx: index("products_category_idx").on(t.storeCategory),
    vendorIdx: index("products_vendor_idx").on(t.vendorId),
    activeIdx: index("products_active_idx").on(t.isActive),
  }),
);

export const merchDesigns = pgTable(
  "merch_designs",
  {
    id: text("id").primaryKey().default(sql`gen_random_uuid()`),
    stateCode: varchar("state_code", { length: 2 }).references(() => states.code, { onDelete: "set null" }),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    theme: text("theme").notNull(),
    description: text("description"),
    imageUrl: text("image_url").notNull(),
    backImageUrl: text("back_image_url"),
    palette: jsonb("palette").$type<string[]>().default(sql`'[]'::jsonb`),
    tags: jsonb("tags").$type<string[]>().default(sql`'[]'::jsonb`),
    isPlaceholder: boolean("is_placeholder").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    stateIdx: index("merch_designs_state_idx").on(t.stateCode),
    activeIdx: index("merch_designs_active_idx").on(t.isActive),
  }),
);

export const merchProducts = pgTable(
  "merch_products",
  {
    id: text("id").primaryKey().default(sql`gen_random_uuid()`),
    designId: text("design_id").notNull().references(() => merchDesigns.id, { onDelete: "cascade" }),
    productType: merchProductTypeEnum("product_type").notNull(),
    color: text("color").notNull().default("white"),
    sizes: jsonb("sizes").$type<string[]>().default(sql`'[]'::jsonb`),
    price: integer("price_cents").notNull(),
    shippingCost: integer("shipping_cost_cents").notNull().default(599),
    mockupUrl: text("mockup_url").notNull(),
    printfulVariantId: text("printful_variant_id"),
    sku: text("sku"),
    stock: integer("stock"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    designIdx: index("merch_products_design_idx").on(t.designId),
    typeIdx: index("merch_products_type_idx").on(t.productType),
  }),
);

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey().default(sql`gen_random_uuid()`),
    orderNumber: text("order_number").notNull().unique(),
    customerId: text("customer_id").references(() => users.id, { onDelete: "set null" }),
    customerEmail: text("customer_email").notNull(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone"),
    status: orderStatusEnum("status").notNull().default("pending"),
    subtotal: integer("subtotal_cents").notNull(),
    shipping: integer("shipping_cents").notNull().default(0),
    tax: integer("tax_cents").notNull().default(0),
    total: integer("total_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    shippingAddress: jsonb("shipping_address").$type<{
      line1: string;
      line2?: string;
      city: string;
      state: string;
      postalCode: string;
      country: string;
    }>(),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    stripeClientSecret: text("stripe_client_secret"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    fulfillmentStatus: text("fulfillment_status").default("none"),
    fulfillmentRefs: jsonb("fulfillment_refs").$type<{ printfulOrderId?: string; trackingNumber?: string; trackingUrl?: string; carrier?: string }>(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    customerIdx: index("orders_customer_idx").on(t.customerId),
    statusIdx: index("orders_status_idx").on(t.status),
    paymentIntentIdx: uniqueIndex("orders_payment_intent_idx").on(t.stripePaymentIntentId),
  }),
);

export const orderItems = pgTable(
  "order_items",
  {
    id: text("id").primaryKey().default(sql`gen_random_uuid()`),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    itemType: orderItemTypeEnum("item_type").notNull(),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    merchProductId: text("merch_product_id").references(() => merchProducts.id, { onDelete: "set null" }),
    designId: text("design_id").references(() => merchDesigns.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    variantLabel: text("variant_label"),
    size: text("size"),
    color: text("color"),
    imageUrl: text("image_url"),
    unitPrice: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull().default(1),
    lineTotal: integer("line_total_cents").notNull(),
    rentalDays: integer("rental_days"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    orderIdx: index("order_items_order_idx").on(t.orderId),
  }),
);

export const productsRelations = relations(products, ({ one }) => ({
  vendor: one(vendors, { fields: [products.vendorId], references: [vendors.id] }),
}));

export const merchDesignsRelations = relations(merchDesigns, ({ one, many }) => ({
  state: one(states, { fields: [merchDesigns.stateCode], references: [states.code] }),
  products: many(merchProducts),
}));

export const merchProductsRelations = relations(merchProducts, ({ one }) => ({
  design: one(merchDesigns, { fields: [merchProducts.designId], references: [merchDesigns.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(users, { fields: [orders.customerId], references: [users.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
  merchProduct: one(merchProducts, { fields: [orderItems.merchProductId], references: [merchProducts.id] }),
  design: one(merchDesigns, { fields: [orderItems.designId], references: [merchDesigns.id] }),
}));

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  rating: true,
  reviewCount: true,
});

export const insertMerchDesignSchema = createInsertSchema(merchDesigns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMerchProductSchema = createInsertSchema(merchProducts).omit({
  id: true,
  createdAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  orderNumber: true,
  status: true,
  paidAt: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
  createdAt: true,
});

export const cartItemSchema = z.discriminatedUnion("itemType", [
  z.object({
    itemType: z.literal("equipment"),
    productId: z.string().min(1),
    quantity: z.number().int().min(1).max(99),
    rentalDays: z.number().int().min(1).max(365).optional(),
  }),
  z.object({
    itemType: z.literal("merch"),
    merchProductId: z.string().min(1),
    quantity: z.number().int().min(1).max(99),
    size: z.string().min(1).max(20),
  }),
]);

export const checkoutSchema = z.object({
  customerEmail: z.string().email(),
  customerName: z.string().min(1).max(120),
  customerPhone: z.string().max(40).optional(),
  shippingAddress: z.object({
    line1: z.string().min(1).max(200),
    line2: z.string().max(200).optional(),
    city: z.string().min(1).max(100),
    state: z.string().min(2).max(2),
    postalCode: z.string().min(3).max(20),
    country: z.string().length(2).default("US"),
  }),
  items: z.array(cartItemSchema).min(1).max(50),
  notes: z.string().max(500).optional(),
});

export type CartItemInput = z.infer<typeof cartItemSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;

/* ============================================================================
 * TYPES
 * ========================================================================== */

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type RegisterUserInput = z.infer<typeof registerUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export type State = typeof states.$inferSelect;
export type InsertState = typeof states.$inferInsert;

export type VehicleCategory = typeof vehicleCategories.$inferSelect;
export type VehicleSubcategory = typeof vehicleSubcategories.$inferSelect;

export type Vendor = typeof vendors.$inferSelect;
export type InsertVendor = typeof vendors.$inferInsert;
export type VendorKyc = typeof vendorKyc.$inferSelect;

export type Listing = typeof listings.$inferSelect;
export type InsertListing = typeof listings.$inferInsert;
export type ListingMedia = typeof listingMedia.$inferSelect;

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = typeof bookings.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type Payout = typeof payouts.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;
export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type InsertEmailTemplate = typeof emailTemplates.$inferInsert;

export type PlatformSettings = typeof platformSettings.$inferSelect;
export type VendorAgreement = typeof vendorAgreements.$inferSelect;
export type InsertVendorAgreement = typeof vendorAgreements.$inferInsert;
export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type InsertWebhookEvent = typeof webhookEvents.$inferInsert;
export type Refund = typeof refunds.$inferSelect;
export type InsertRefund = typeof refunds.$inferInsert;
export type Dispute = typeof disputes.$inferSelect;
export type InsertDispute = typeof disputes.$inferInsert;

export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];
export type ListingStatus = (typeof listingStatusEnum.enumValues)[number];
export type InvoiceStatus = (typeof invoiceStatusEnum.enumValues)[number];
export type KycStatus = (typeof kycStatusEnum.enumValues)[number];
export type VendorStatus = (typeof vendorStatusEnum.enumValues)[number];
export type VendorTier = (typeof vendorTierEnum.enumValues)[number];
export type PaymentStatus = (typeof paymentStatusEnum.enumValues)[number];
export type PayoutStatus = (typeof payoutStatusEnum.enumValues)[number];

export type SupplierAdapterType = (typeof supplierAdapterTypeEnum.enumValues)[number];
export type SupplierStatus = (typeof supplierStatusEnum.enumValues)[number];
export type SupplierJobStatus = (typeof supplierJobStatusEnum.enumValues)[number];
export type SupplierJobKind = (typeof supplierJobKindEnum.enumValues)[number];
export type FleetContractStatus = (typeof fleetContractStatusEnum.enumValues)[number];
export type FleetAssetStatus = (typeof fleetAssetStatusEnum.enumValues)[number];

export type SupplierIntegration = typeof supplierIntegrations.$inferSelect;
export type InsertSupplierIntegration = typeof supplierIntegrations.$inferInsert;
export type SupplierInventorySyncLog = typeof supplierInventorySyncLog.$inferSelect;
export type SupplierSyncJob = typeof supplierSyncJobs.$inferSelect;
export type InsertSupplierSyncJob = typeof supplierSyncJobs.$inferInsert;
export type FleetContract = typeof fleetContracts.$inferSelect;
export type InsertFleetContract = typeof fleetContracts.$inferInsert;
export type FleetAsset = typeof fleetAssets.$inferSelect;
export type InsertFleetAsset = typeof fleetAssets.$inferInsert;

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;
export type MerchDesign = typeof merchDesigns.$inferSelect;
export type InsertMerchDesign = typeof merchDesigns.$inferInsert;
export type MerchProduct = typeof merchProducts.$inferSelect;
export type InsertMerchProduct = typeof merchProducts.$inferInsert;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;
export type ProductStoreCategory = (typeof productStoreCategoryEnum.enumValues)[number];
export type ProductSaleType = (typeof productSaleTypeEnum.enumValues)[number];
export type MerchProductType = (typeof merchProductTypeEnum.enumValues)[number];
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type OrderItemType = (typeof orderItemTypeEnum.enumValues)[number];

export type PublicUser = Omit<User, "passwordHash">;
