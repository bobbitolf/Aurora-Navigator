var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/index.ts
import express from "express";

// server/routes.ts
import { createServer } from "node:http";
import { z as z3 } from "zod";
import { eq as eq10, and as and5, desc as desc4, sql as dsql4 } from "drizzle-orm";

// server/db.ts
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  auditLog: () => auditLog,
  availability: () => availability,
  bookingStatusEnum: () => bookingStatusEnum,
  bookings: () => bookings,
  bookingsRelations: () => bookingsRelations,
  disputes: () => disputes,
  emailTemplates: () => emailTemplates,
  favorites: () => favorites,
  insertBookingSchema: () => insertBookingSchema,
  insertCategorySchema: () => insertCategorySchema,
  insertEmailTemplateSchema: () => insertEmailTemplateSchema,
  insertInvoiceSchema: () => insertInvoiceSchema,
  insertListingSchema: () => insertListingSchema,
  insertStateSchema: () => insertStateSchema,
  insertSubcategorySchema: () => insertSubcategorySchema,
  insertUserSchema: () => insertUserSchema,
  insertVendorSchema: () => insertVendorSchema,
  invoiceStatusEnum: () => invoiceStatusEnum,
  invoices: () => invoices,
  invoicesRelations: () => invoicesRelations,
  kycStatusEnum: () => kycStatusEnum,
  listingMedia: () => listingMedia,
  listingStatusEnum: () => listingStatusEnum,
  listings: () => listings,
  listingsRelations: () => listingsRelations,
  loginSchema: () => loginSchema,
  messages: () => messages,
  paymentStatusEnum: () => paymentStatusEnum,
  payments: () => payments,
  payoutStatusEnum: () => payoutStatusEnum,
  payouts: () => payouts,
  platformSettings: () => platformSettings,
  refunds: () => refunds,
  registerUserSchema: () => registerUserSchema,
  reviews: () => reviews,
  sessions: () => sessions,
  states: () => states,
  userRoleEnum: () => userRoleEnum,
  users: () => users,
  usersRelations: () => usersRelations,
  vehicleCategories: () => vehicleCategories,
  vehicleSubcategories: () => vehicleSubcategories,
  vendorAgreements: () => vendorAgreements,
  vendorKyc: () => vendorKyc,
  vendorStatusEnum: () => vendorStatusEnum,
  vendors: () => vendors,
  vendorsRelations: () => vendorsRelations,
  webhookEvents: () => webhookEvents
});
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
  primaryKey
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
var userRoleEnum = pgEnum("user_role", [
  "customer",
  "vendor",
  "admin",
  "superadmin"
]);
var vendorStatusEnum = pgEnum("vendor_status", [
  "pending",
  "review",
  "approved",
  "suspended",
  "rejected"
]);
var kycStatusEnum = pgEnum("kyc_status", [
  "not_started",
  "in_progress",
  "submitted",
  "verified",
  "rejected"
]);
var listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "active",
  "paused",
  "archived"
]);
var bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "pickup",
  "on_road",
  "return",
  "completed",
  "cancelled",
  "refunded"
]);
var paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "succeeded",
  "failed",
  "refunded",
  "disputed"
]);
var payoutStatusEnum = pgEnum("payout_status", [
  "pending",
  "in_transit",
  "paid",
  "failed"
]);
var invoiceStatusEnum = pgEnum("invoice_status", [
  "draft",
  "issued",
  "paid",
  "void",
  "refunded"
]);
var users = pgTable(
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
    updatedAt: timestamp("updated_at").notNull().defaultNow()
  },
  (t) => ({
    emailIdx: uniqueIndex("users_email_idx").on(t.email),
    roleIdx: index("users_role_idx").on(t.role)
  })
);
var sessions = pgTable("sessions", {
  sid: varchar("sid").primaryKey(),
  sess: jsonb("sess").notNull(),
  expire: timestamp("expire", { precision: 6 }).notNull()
});
var states = pgTable(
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
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    slugIdx: uniqueIndex("states_slug_idx").on(t.slug)
  })
);
var vehicleCategories = pgTable(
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
    commissionBpsOverride: integer("commission_bps_override")
  },
  (t) => ({
    slugIdx: uniqueIndex("vehicle_categories_slug_idx").on(t.slug)
  })
);
var vehicleSubcategories = pgTable(
  "vehicle_subcategories",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    categoryId: varchar("category_id").notNull().references(() => vehicleCategories.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    iconName: text("icon_name"),
    sortOrder: integer("sort_order").notNull().default(0)
  },
  (t) => ({
    catSlugIdx: uniqueIndex("vehicle_subcat_cat_slug_idx").on(t.categoryId, t.slug)
  })
);
var vendors = pgTable(
  "vendors",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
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
    // Optional per-vendor commission override (in basis points; 1500 = 15.00%).
    // Falls back to platform_settings.defaultCommissionBps when null.
    commissionBpsOverride: integer("commission_bps_override"),
    payoutSchedule: text("payout_schedule").notNull().default("weekly"),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    currentAgreementVersion: varchar("current_agreement_version", { length: 32 }),
    currentAgreementSignedAt: timestamp("current_agreement_signed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow()
  },
  (t) => ({
    userIdx: uniqueIndex("vendors_user_idx").on(t.userId),
    slugIdx: uniqueIndex("vendors_slug_idx").on(t.slug),
    stateIdx: index("vendors_state_idx").on(t.stateCode)
  })
);
var vendorKyc = pgTable("vendor_kyc", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vendorId: varchar("vendor_id").notNull().references(() => vendors.id, { onDelete: "cascade" }).unique(),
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
  updatedAt: timestamp("updated_at").notNull().defaultNow()
});
var listings = pgTable(
  "listings",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: varchar("vendor_id").notNull().references(() => vendors.id, { onDelete: "cascade" }),
    stateCode: varchar("state_code", { length: 2 }).notNull().references(() => states.code),
    categoryId: varchar("category_id").notNull().references(() => vehicleCategories.id),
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
    amenities: jsonb("amenities").$type().notNull().default(sql`'[]'::jsonb`),
    specs: jsonb("specs").$type().notNull().default(sql`'[]'::jsonb`),
    iconName: text("icon_name"),
    accentColor: text("accent_color"),
    status: listingStatusEnum("status").notNull().default("draft"),
    isFeatured: boolean("is_featured").notNull().default(false),
    rating: numeric("rating", { precision: 3, scale: 2 }).default("0"),
    reviewCount: integer("review_count").notNull().default(0),
    bookingsCount: integer("bookings_count").notNull().default(0),
    viewCount: integer("view_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow()
  },
  (t) => ({
    vendorIdx: index("listings_vendor_idx").on(t.vendorId),
    stateIdx: index("listings_state_idx").on(t.stateCode),
    categoryIdx: index("listings_category_idx").on(t.categoryId),
    statusIdx: index("listings_status_idx").on(t.status),
    slugIdx: uniqueIndex("listings_vendor_slug_idx").on(t.vendorId, t.slug)
  })
);
var listingMedia = pgTable(
  "listing_media",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    listingId: varchar("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    type: text("type").notNull().default("image"),
    sortOrder: integer("sort_order").notNull().default(0),
    isCover: boolean("is_cover").notNull().default(false),
    altText: text("alt_text"),
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    listingIdx: index("listing_media_listing_idx").on(t.listingId)
  })
);
var availability = pgTable(
  "availability",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    listingId: varchar("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    startDate: timestamp("start_date").notNull(),
    endDate: timestamp("end_date").notNull(),
    isBlocked: boolean("is_blocked").notNull().default(false),
    note: text("note"),
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    listingDateIdx: index("availability_listing_date_idx").on(
      t.listingId,
      t.startDate,
      t.endDate
    )
  })
);
var bookings = pgTable(
  "bookings",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    customerId: varchar("customer_id").notNull().references(() => users.id),
    vendorId: varchar("vendor_id").notNull().references(() => vendors.id),
    listingId: varchar("listing_id").notNull().references(() => listings.id),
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
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow()
  },
  (t) => ({
    customerIdx: index("bookings_customer_idx").on(t.customerId),
    vendorIdx: index("bookings_vendor_idx").on(t.vendorId),
    listingIdx: index("bookings_listing_idx").on(t.listingId),
    statusIdx: index("bookings_status_idx").on(t.status),
    dateIdx: index("bookings_date_idx").on(t.startDate, t.endDate)
  })
);
var payments = pgTable(
  "payments",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    bookingId: varchar("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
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
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    bookingIdx: index("payments_booking_idx").on(t.bookingId),
    statusIdx: index("payments_status_idx").on(t.status)
  })
);
var payouts = pgTable(
  "payouts",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: varchar("vendor_id").notNull().references(() => vendors.id, { onDelete: "cascade" }),
    bookingId: varchar("booking_id").references(() => bookings.id),
    stripeTransferId: text("stripe_transfer_id"),
    stripePayoutId: text("stripe_payout_id"),
    amount: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    status: payoutStatusEnum("status").notNull().default("pending"),
    arrivalDate: timestamp("arrival_date"),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    vendorIdx: index("payouts_vendor_idx").on(t.vendorId),
    statusIdx: index("payouts_status_idx").on(t.status)
  })
);
var invoices = pgTable(
  "invoices",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    bookingId: varchar("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }).unique(),
    customerId: varchar("customer_id").notNull().references(() => users.id),
    vendorId: varchar("vendor_id").notNull().references(() => vendors.id),
    invoiceNumber: varchar("invoice_number", { length: 32 }).notNull().unique(),
    status: invoiceStatusEnum("status").notNull().default("draft"),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    subtotal: integer("subtotal_cents").notNull(),
    taxes: integer("taxes_cents").notNull().default(0),
    fees: integer("fees_cents").notNull().default(0),
    total: integer("total_cents").notNull(),
    lineItems: jsonb("line_items").$type().notNull().default(sql`'[]'::jsonb`),
    pdfUrl: text("pdf_url"),
    issuedAt: timestamp("issued_at"),
    dueAt: timestamp("due_at"),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow()
  },
  (t) => ({
    customerIdx: index("invoices_customer_idx").on(t.customerId),
    vendorIdx: index("invoices_vendor_idx").on(t.vendorId),
    statusIdx: index("invoices_status_idx").on(t.status)
  })
);
var emailTemplates = pgTable(
  "email_templates",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    slug: varchar("slug", { length: 64 }).notNull().unique(),
    name: text("name").notNull(),
    subject: text("subject").notNull(),
    bodyHtml: text("body_html").notNull(),
    bodyText: text("body_text"),
    variables: jsonb("variables").$type().notNull().default(sql`'[]'::jsonb`),
    locale: varchar("locale", { length: 8 }).notNull().default("en-US"),
    version: integer("version").notNull().default(1),
    isActive: boolean("is_active").notNull().default(true),
    updatedBy: varchar("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow()
  },
  (t) => ({
    slugIdx: uniqueIndex("email_templates_slug_idx").on(t.slug)
  })
);
var reviews = pgTable(
  "reviews",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    bookingId: varchar("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }).unique(),
    listingId: varchar("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    vendorId: varchar("vendor_id").notNull().references(() => vendors.id, { onDelete: "cascade" }),
    customerId: varchar("customer_id").notNull().references(() => users.id),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body"),
    vendorReply: text("vendor_reply"),
    vendorRepliedAt: timestamp("vendor_replied_at"),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    listingIdx: index("reviews_listing_idx").on(t.listingId),
    vendorIdx: index("reviews_vendor_idx").on(t.vendorId),
    customerIdx: index("reviews_customer_idx").on(t.customerId)
  })
);
var messages = pgTable(
  "messages",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    bookingId: varchar("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
    fromUserId: varchar("from_user_id").notNull().references(() => users.id),
    toUserId: varchar("to_user_id").notNull().references(() => users.id),
    body: text("body").notNull(),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    bookingIdx: index("messages_booking_idx").on(t.bookingId),
    toUserIdx: index("messages_to_user_idx").on(t.toUserId)
  })
);
var favorites = pgTable(
  "favorites",
  {
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    listingId: varchar("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.listingId] })
  })
);
var auditLog = pgTable(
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
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    actorIdx: index("audit_log_actor_idx").on(t.actorUserId),
    entityIdx: index("audit_log_entity_idx").on(t.entityType, t.entityId),
    createdIdx: index("audit_log_created_idx").on(t.createdAt)
  })
);
var platformSettings = pgTable("platform_settings", {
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
  requiredVendorLegalDocs: jsonb("required_vendor_legal_docs").$type().notNull().default(sql`'["vendor-agreement","terms-of-service","privacy-policy","refund-policy","insurance-disclaimer","acceptable-use"]'::jsonb`),
  supportEmail: text("support_email").notNull().default("support@pickrv.com"),
  legalEmail: text("legal_email").notNull().default("legal@pickrv.com"),
  brandUrl: text("brand_url").notNull().default("https://pickrv.com"),
  updatedAt: timestamp("updated_at").notNull().defaultNow()
});
var vendorAgreements = pgTable(
  "vendor_agreements",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: varchar("vendor_id").notNull().references(() => vendors.id, { onDelete: "cascade" }),
    signedByUserId: varchar("signed_by_user_id").notNull().references(() => users.id),
    documentSlug: varchar("document_slug", { length: 64 }).notNull(),
    documentVersion: varchar("document_version", { length: 32 }).notNull(),
    signedAt: timestamp("signed_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent")
  },
  (t) => ({
    vendorIdx: index("vendor_agreements_vendor_idx").on(t.vendorId),
    uniq: uniqueIndex("vendor_agreements_vendor_doc_version_idx").on(
      t.vendorId,
      t.documentSlug,
      t.documentVersion
    )
  })
);
var webhookEvents = pgTable(
  "webhook_events",
  {
    id: varchar("id", { length: 128 }).primaryKey(),
    // Stripe event.id
    source: varchar("source", { length: 32 }).notNull().default("stripe"),
    type: text("type").notNull(),
    payload: jsonb("payload"),
    receivedAt: timestamp("received_at").notNull().defaultNow(),
    processedAt: timestamp("processed_at"),
    status: varchar("status", { length: 32 }).notNull().default("received"),
    errorMessage: text("error_message"),
    attemptCount: integer("attempt_count").notNull().default(0)
  },
  (t) => ({
    typeIdx: index("webhook_events_type_idx").on(t.type),
    statusIdx: index("webhook_events_status_idx").on(t.status),
    receivedIdx: index("webhook_events_received_idx").on(t.receivedAt)
  })
);
var refunds = pgTable(
  "refunds",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    paymentId: varchar("payment_id").notNull().references(() => payments.id, { onDelete: "cascade" }),
    bookingId: varchar("booking_id").notNull().references(() => bookings.id),
    stripeRefundId: text("stripe_refund_id").unique(),
    amount: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    status: varchar("status", { length: 32 }).notNull().default("pending"),
    reason: text("reason"),
    initiatedByUserId: varchar("initiated_by_user_id").references(() => users.id),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at")
  },
  (t) => ({
    paymentIdx: index("refunds_payment_idx").on(t.paymentId),
    bookingIdx: index("refunds_booking_idx").on(t.bookingId),
    statusIdx: index("refunds_status_idx").on(t.status)
  })
);
var disputes = pgTable(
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
    createdAt: timestamp("created_at").notNull().defaultNow()
  },
  (t) => ({
    vendorIdx: index("disputes_vendor_idx").on(t.vendorId),
    statusIdx: index("disputes_status_idx").on(t.status),
    bookingIdx: index("disputes_booking_idx").on(t.bookingId)
  })
);
var usersRelations = relations(users, ({ one, many }) => ({
  vendor: one(vendors, { fields: [users.id], references: [vendors.userId] }),
  bookings: many(bookings),
  reviews: many(reviews),
  favorites: many(favorites),
  invoices: many(invoices)
}));
var vendorsRelations = relations(vendors, ({ one, many }) => ({
  user: one(users, { fields: [vendors.userId], references: [users.id] }),
  state: one(states, { fields: [vendors.stateCode], references: [states.code] }),
  kyc: one(vendorKyc, { fields: [vendors.id], references: [vendorKyc.vendorId] }),
  listings: many(listings),
  bookings: many(bookings),
  payouts: many(payouts),
  reviews: many(reviews),
  invoices: many(invoices)
}));
var listingsRelations = relations(listings, ({ one, many }) => ({
  vendor: one(vendors, { fields: [listings.vendorId], references: [vendors.id] }),
  state: one(states, { fields: [listings.stateCode], references: [states.code] }),
  category: one(vehicleCategories, {
    fields: [listings.categoryId],
    references: [vehicleCategories.id]
  }),
  subcategory: one(vehicleSubcategories, {
    fields: [listings.subcategoryId],
    references: [vehicleSubcategories.id]
  }),
  media: many(listingMedia),
  availability: many(availability),
  bookings: many(bookings),
  reviews: many(reviews)
}));
var bookingsRelations = relations(bookings, ({ one, many }) => ({
  customer: one(users, { fields: [bookings.customerId], references: [users.id] }),
  vendor: one(vendors, { fields: [bookings.vendorId], references: [vendors.id] }),
  listing: one(listings, { fields: [bookings.listingId], references: [listings.id] }),
  payments: many(payments),
  review: one(reviews, { fields: [bookings.id], references: [reviews.bookingId] }),
  invoice: one(invoices, { fields: [bookings.id], references: [invoices.bookingId] })
}));
var invoicesRelations = relations(invoices, ({ one }) => ({
  booking: one(bookings, { fields: [invoices.bookingId], references: [bookings.id] }),
  customer: one(users, { fields: [invoices.customerId], references: [users.id] }),
  vendor: one(vendors, { fields: [invoices.vendorId], references: [vendors.id] })
}));
var insertUserSchema = createInsertSchema(users, {
  email: (s) => s.email().toLowerCase()
}).pick({
  email: true,
  passwordHash: true,
  fullName: true,
  role: true
});
var registerUserSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(100),
  fullName: z.string().min(1).max(120).optional(),
  role: z.enum(["customer", "vendor"]).optional().default("customer")
});
var loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1)
});
var insertVendorSchema = createInsertSchema(vendors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  rating: true,
  reviewCount: true,
  listingsCount: true
});
var insertListingSchema = createInsertSchema(listings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  rating: true,
  reviewCount: true,
  bookingsCount: true,
  viewCount: true
});
var insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  confirmationCode: true
});
var insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
var insertEmailTemplateSchema = createInsertSchema(emailTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
var insertStateSchema = createInsertSchema(states);
var insertCategorySchema = createInsertSchema(vehicleCategories);
var insertSubcategorySchema = createInsertSchema(vehicleSubcategories);

// server/db.ts
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}
var pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 3e4
});
var db = drizzle(pool, { schema: schema_exports });

// server/storage.ts
import { eq, and, desc, sql as dsql } from "drizzle-orm";
var DbStorage = class {
  // ----- Users -----
  async getUserById(id) {
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0];
  }
  async getUserByEmail(email) {
    const rows = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    return rows[0];
  }
  async createUser(input) {
    const [row] = await db.insert(users).values({ ...input, email: input.email.toLowerCase() }).returning();
    return row;
  }
  async updateUser(id, patch) {
    const [row] = await db.update(users).set({ ...patch, updatedAt: /* @__PURE__ */ new Date() }).where(eq(users.id, id)).returning();
    return row;
  }
  // ----- States -----
  async listStates() {
    return db.select().from(states).where(eq(states.isActive, true)).orderBy(states.name);
  }
  async getStateByCode(code) {
    const rows = await db.select().from(states).where(eq(states.code, code.toUpperCase())).limit(1);
    return rows[0];
  }
  // ----- Categories -----
  async listCategories() {
    return db.select().from(vehicleCategories).where(eq(vehicleCategories.isActive, true)).orderBy(vehicleCategories.sortOrder);
  }
  // ----- Vendors -----
  async getVendorByUserId(userId) {
    const rows = await db.select().from(vendors).where(eq(vendors.userId, userId)).limit(1);
    return rows[0];
  }
  async getVendorById(id) {
    const rows = await db.select().from(vendors).where(eq(vendors.id, id)).limit(1);
    return rows[0];
  }
  async createVendor(input) {
    const [row] = await db.insert(vendors).values(input).returning();
    return row;
  }
  // ----- Listings -----
  async listListings(opts = {}) {
    const conds = [eq(listings.status, "active")];
    if (opts.stateCode) conds.push(eq(listings.stateCode, opts.stateCode.toUpperCase()));
    if (opts.vendorId) conds.push(eq(listings.vendorId, opts.vendorId));
    if (opts.categorySlug) {
      const [cat] = await db.select({ id: vehicleCategories.id }).from(vehicleCategories).where(eq(vehicleCategories.slug, opts.categorySlug)).limit(1);
      if (!cat) {
        return [];
      }
      conds.push(eq(listings.categoryId, cat.id));
    }
    return db.select().from(listings).where(and(...conds)).orderBy(desc(listings.isFeatured), desc(listings.createdAt)).limit(opts.limit ?? 100);
  }
  async getListingById(id) {
    const rows = await db.select().from(listings).where(eq(listings.id, id)).limit(1);
    return rows[0];
  }
  // ----- Counts (for stats) -----
  async getStateListingCount(code) {
    const rows = await db.select({ c: dsql`count(*)::int` }).from(listings).where(and(eq(listings.stateCode, code), eq(listings.status, "active")));
    return rows[0]?.c ?? 0;
  }
};
var storage = new DbStorage();
function publicUser(u) {
  const { passwordHash: _omit, ...rest } = u;
  return rest;
}

// server/auth.ts
import bcrypt from "bcryptjs";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
var SALT_ROUNDS = 10;
async function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}
async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}
var PgStore = connectPgSimple(session);
function buildSessionMiddleware() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set");
  }
  const isProd = process.env.NODE_ENV === "production";
  return session({
    store: new PgStore({
      pool,
      tableName: "sessions",
      createTableIfMissing: false
    }),
    name: "pickrv.sid",
    secret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 1e3 * 60 * 60 * 24 * 30
      // 30 days
    }
  });
}
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (!req.session.role || !roles.includes(req.session.role)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    next();
  };
}

// server/routes/stripe-connect.ts
import { eq as eq3 } from "drizzle-orm";

// server/services/marketplace.ts
import { and as and2, eq as eq2, inArray } from "drizzle-orm";
var FALLBACK_COMMISSION_BPS = 1500;
var FALLBACK_REQUIRED_DOCS = [
  "vendor-agreement",
  "terms-of-service",
  "privacy-policy",
  "refund-policy",
  "insurance-disclaimer",
  "acceptable-use"
];
async function getPlatformSettings() {
  const [s] = await db.select().from(platformSettings).limit(1);
  return s;
}
async function resolveCommissionBps(opts) {
  if (typeof opts.vendor.commissionBpsOverride === "number") {
    return opts.vendor.commissionBpsOverride;
  }
  if (opts.categoryId) {
    const [cat] = await db.select({ commissionBpsOverride: vehicleCategories.commissionBpsOverride }).from(vehicleCategories).where(eq2(vehicleCategories.id, opts.categoryId)).limit(1);
    if (cat && typeof cat.commissionBpsOverride === "number") {
      return cat.commissionBpsOverride;
    }
  }
  const settings = opts.settings ?? await getPlatformSettings();
  return settings?.defaultCommissionBps ?? FALLBACK_COMMISSION_BPS;
}
async function checkVendorLegalCompliance(vendorId, settings) {
  const s = settings ?? await getPlatformSettings();
  const required = (s?.requiredVendorLegalDocs ?? FALLBACK_REQUIRED_DOCS).map(
    (slug) => ({
      slug,
      requiredVersion: requiredVersionForSlug(slug, s)
    })
  );
  const slugs = required.map((r) => r.slug);
  const signed = await db.select({
    slug: vendorAgreements.documentSlug,
    version: vendorAgreements.documentVersion
  }).from(vendorAgreements).where(
    and2(
      eq2(vendorAgreements.vendorId, vendorId),
      inArray(vendorAgreements.documentSlug, slugs)
    )
  );
  const signedMap = /* @__PURE__ */ new Map();
  for (const row of signed) {
    if (!signedMap.has(row.slug)) signedMap.set(row.slug, /* @__PURE__ */ new Set());
    signedMap.get(row.slug).add(row.version);
  }
  const missing = required.filter(
    (r) => !signedMap.get(r.slug)?.has(r.requiredVersion)
  );
  if (missing.length === 0) return { ok: true };
  return {
    ok: false,
    missing,
    message: "Vendor must accept the current versions of: " + missing.map((m) => `${m.slug} (v${m.requiredVersion})`).join(", ")
  };
}
function requiredVersionForSlug(slug, s) {
  switch (slug) {
    case "vendor-agreement":
      return s?.currentVendorAgreementVersion ?? "2026-05-01";
    case "terms-of-service":
      return s?.currentTosVersion ?? "2026-05-01";
    case "privacy-policy":
      return s?.currentPrivacyVersion ?? "2026-05-01";
    default:
      return s?.currentVendorAgreementVersion ?? "2026-05-01";
  }
}

// server/services/stripe.ts
import Stripe from "stripe";
var cachedClient = null;
var cachedAt = 0;
var CACHE_TTL_MS = 1e3 * 60 * 30;
function getReplitToken() {
  if (process.env.REPL_IDENTITY) return "repl " + process.env.REPL_IDENTITY;
  if (process.env.WEB_REPL_RENEWAL) return "depl " + process.env.WEB_REPL_RENEWAL;
  return null;
}
async function fetchReplitConnection() {
  const host = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const token = getReplitToken();
  if (!host || !token) return null;
  try {
    const url = `https://${host}/api/v2/connection?include_secrets=true&connector_names=stripe`;
    const resp = await fetch(url, {
      headers: { Accept: "application/json", X_REPLIT_TOKEN: token }
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.items?.[0] ?? null;
  } catch (err) {
    console.warn("[stripe] failed to fetch Replit connection:", err.message);
    return null;
  }
}
async function fetchStripeSecretKey() {
  if (process.env.STRIPE_SECRET_KEY) return process.env.STRIPE_SECRET_KEY;
  const conn = await fetchReplitConnection();
  if (!conn?.settings) return null;
  const s = conn.settings;
  return s.api_key || s.secret_key || s.STRIPE_SECRET_KEY || null;
}
async function getStripeWebhookSecret() {
  if (process.env.STRIPE_WEBHOOK_SECRET) return process.env.STRIPE_WEBHOOK_SECRET;
  const conn = await fetchReplitConnection();
  if (!conn?.settings) return null;
  const s = conn.settings;
  return s.webhook_secret || s.STRIPE_WEBHOOK_SECRET || null;
}
async function getStripePublishableKey() {
  if (process.env.STRIPE_PUBLISHABLE_KEY) return process.env.STRIPE_PUBLISHABLE_KEY;
  const conn = await fetchReplitConnection();
  if (!conn?.settings) return null;
  const s = conn.settings;
  return s.publishable_key || s.STRIPE_PUBLISHABLE_KEY || null;
}
async function getStripeClient() {
  if (cachedClient && Date.now() - cachedAt < CACHE_TTL_MS) return cachedClient;
  const secret = await fetchStripeSecretKey();
  if (!secret) return null;
  cachedClient = new Stripe(secret, {
    // Pin a stable, well-supported API version. Update intentionally.
    // Cast through `any` because the Stripe SDK's API-version literal type
    // changes between minor releases — we don't want a type-only mismatch
    // to block builds when bumping the SDK.
    apiVersion: "2024-12-18.acacia",
    typescript: true,
    appInfo: { name: "PickRV Marketplace", version: "1.0.0", url: "https://pickrv.com" }
  });
  cachedAt = Date.now();
  return cachedClient;
}
async function isStripeConfigured() {
  return await getStripeClient() !== null;
}
function getPublicBaseUrl() {
  if (process.env.PUBLIC_APP_URL) return process.env.PUBLIC_APP_URL;
  const domains = process.env.REPLIT_DOMAINS?.split(",").map((d) => d.trim()).filter(Boolean);
  if (domains && domains[0]) return `https://${domains[0]}`;
  if (process.env.REPLIT_DEV_DOMAIN) return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  return "http://localhost:5000";
}

// server/routes/stripe-connect.ts
function handleError(res, err) {
  const e = err;
  console.error("[stripe-connect] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}
function registerStripeConnectRoutes(app2) {
  app2.get("/api/stripe/config", async (_req, res) => {
    const configured = await isStripeConfigured();
    const publishableKey = configured ? await getStripePublishableKey() : null;
    res.json({
      configured,
      publishableKey: publishableKey ?? null
    });
  });
  app2.get(
    "/api/vendors/me/stripe/status",
    requireRole("vendor", "admin", "superadmin"),
    async (req, res) => {
      try {
        const [vendor] = await db.select().from(vendors).where(eq3(vendors.userId, req.session.userId)).limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });
        const [kyc] = await db.select().from(vendorKyc).where(eq3(vendorKyc.vendorId, vendor.id)).limit(1);
        res.json({
          vendorId: vendor.id,
          kyc: kyc ?? {
            status: "not_started",
            stripeAccountId: null,
            stripeChargesEnabled: false,
            stripePayoutsEnabled: false,
            stripeDetailsSubmitted: false
          }
        });
      } catch (err) {
        handleError(res, err);
      }
    }
  );
  app2.post(
    "/api/vendors/me/stripe/onboarding-link",
    requireRole("vendor", "admin", "superadmin"),
    async (req, res) => {
      try {
        const stripe = await getStripeClient();
        if (!stripe) {
          return res.status(503).json({
            message: "Stripe is not configured. Connect the Stripe integration in Replit or set STRIPE_SECRET_KEY."
          });
        }
        const [vendor] = await db.select().from(vendors).where(eq3(vendors.userId, req.session.userId)).limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });
        const compliance = await checkVendorLegalCompliance(vendor.id);
        if (!compliance.ok) {
          return res.status(412).json({
            message: compliance.message,
            missing: compliance.missing,
            signEndpoint: "/api/vendors/me/agreements"
          });
        }
        const [existingKyc] = await db.select().from(vendorKyc).where(eq3(vendorKyc.vendorId, vendor.id)).limit(1);
        let accountId = existingKyc?.stripeAccountId ?? null;
        if (!accountId) {
          const account = await stripe.accounts.create({
            type: "express",
            country: "US",
            email: vendor.contactEmail ?? void 0,
            business_type: vendor.businessType === "individual" ? "individual" : "company",
            capabilities: {
              card_payments: { requested: true },
              transfers: { requested: true }
            },
            metadata: {
              vendor_id: vendor.id,
              user_id: req.session.userId,
              business_name: vendor.businessName
            }
          });
          accountId = account.id;
          if (existingKyc) {
            await db.update(vendorKyc).set({
              stripeAccountId: accountId,
              status: "in_progress",
              updatedAt: /* @__PURE__ */ new Date()
            }).where(eq3(vendorKyc.id, existingKyc.id));
          } else {
            await db.insert(vendorKyc).values({
              vendorId: vendor.id,
              stripeAccountId: accountId,
              status: "in_progress"
            });
          }
        }
        const baseUrl = getPublicBaseUrl();
        const link = await stripe.accountLinks.create({
          account: accountId,
          refresh_url: `${baseUrl}/api/vendors/me/stripe/onboarding-link/refresh`,
          return_url: `${baseUrl}/api/vendors/me/stripe/onboarding/complete`,
          type: "account_onboarding"
        });
        await db.update(vendorKyc).set({ stripeOnboardingUrl: link.url, updatedAt: /* @__PURE__ */ new Date() }).where(eq3(vendorKyc.vendorId, vendor.id));
        res.json({ url: link.url, expiresAt: link.expires_at });
      } catch (err) {
        handleError(res, err);
      }
    }
  );
  app2.get("/api/vendors/me/stripe/onboarding-link/refresh", async (_req, res) => {
    res.redirect("pickrv://stripe/onboarding-refresh");
  });
  app2.get(
    "/api/vendors/me/stripe/onboarding/complete",
    async (req, res) => {
      try {
        if (!req.session.userId) {
          return res.redirect("pickrv://stripe/onboarding-complete?status=unauth");
        }
        const stripe = await getStripeClient();
        if (!stripe) {
          return res.redirect("pickrv://stripe/onboarding-complete?status=stripe_unconfigured");
        }
        const [vendor] = await db.select().from(vendors).where(eq3(vendors.userId, req.session.userId)).limit(1);
        if (!vendor) {
          return res.redirect("pickrv://stripe/onboarding-complete?status=no_vendor");
        }
        const [kyc] = await db.select().from(vendorKyc).where(eq3(vendorKyc.vendorId, vendor.id)).limit(1);
        if (kyc?.stripeAccountId) {
          try {
            const acc = await stripe.accounts.retrieve(kyc.stripeAccountId);
            await db.update(vendorKyc).set({
              stripeChargesEnabled: !!acc.charges_enabled,
              stripePayoutsEnabled: !!acc.payouts_enabled,
              stripeDetailsSubmitted: !!acc.details_submitted,
              status: acc.charges_enabled && acc.payouts_enabled ? "verified" : "submitted",
              verifiedAt: acc.charges_enabled && acc.payouts_enabled ? /* @__PURE__ */ new Date() : kyc.verifiedAt,
              updatedAt: /* @__PURE__ */ new Date()
            }).where(eq3(vendorKyc.id, kyc.id));
          } catch (err) {
            console.warn("[stripe-connect] account retrieve failed:", err.message);
          }
        }
        res.redirect("pickrv://stripe/onboarding-complete?status=ok");
      } catch (err) {
        handleError(res, err);
      }
    }
  );
  app2.post(
    "/api/vendors/me/stripe/dashboard-link",
    requireRole("vendor", "admin", "superadmin"),
    async (req, res) => {
      try {
        const stripe = await getStripeClient();
        if (!stripe) return res.status(503).json({ message: "Stripe not configured" });
        const [vendor] = await db.select().from(vendors).where(eq3(vendors.userId, req.session.userId)).limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });
        const [kyc] = await db.select().from(vendorKyc).where(eq3(vendorKyc.vendorId, vendor.id)).limit(1);
        if (!kyc?.stripeAccountId) {
          return res.status(400).json({ message: "Vendor has not completed Stripe onboarding" });
        }
        const link = await stripe.accounts.createLoginLink(kyc.stripeAccountId);
        res.json({ url: link.url });
      } catch (err) {
        handleError(res, err);
      }
    }
  );
}

// server/routes/payments.ts
import { eq as eq4 } from "drizzle-orm";
var TERMINAL_PAYMENT_STATUSES = /* @__PURE__ */ new Set(["succeeded", "refunded", "disputed"]);
var TERMINAL_BOOKING_STATUSES = /* @__PURE__ */ new Set([
  "completed",
  "cancelled",
  "refunded",
  "pickup",
  "on_road",
  "return"
]);
function handleError2(res, err) {
  const e = err;
  console.error("[payments] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}
function registerPaymentRoutes(app2) {
  app2.post(
    "/api/bookings/:id/payment-intent",
    requireAuth,
    async (req, res) => {
      try {
        const stripe = await getStripeClient();
        if (!stripe) {
          return res.status(503).json({
            message: "Stripe is not configured. Connect Stripe in Replit Integrations."
          });
        }
        const id = String(req.params.id);
        const [booking] = await db.select().from(bookings).where(eq4(bookings.id, id)).limit(1);
        if (!booking) return res.status(404).json({ message: "Booking not found" });
        const isOwner = booking.customerId === req.session.userId;
        const isAdmin = req.session.role === "admin" || req.session.role === "superadmin";
        if (!isOwner && !isAdmin) {
          return res.status(403).json({ message: "Forbidden" });
        }
        if (TERMINAL_BOOKING_STATUSES.has(booking.status)) {
          return res.status(409).json({
            message: `Booking status '${booking.status}' is not payable (already in a terminal or in-trip state).`
          });
        }
        if (booking.status !== "pending" && booking.status !== "confirmed") {
          return res.status(400).json({
            message: `Booking status '${booking.status}' is not payable`
          });
        }
        const [existingPayment] = await db.select().from(payments).where(eq4(payments.bookingId, booking.id)).limit(1);
        if (existingPayment && TERMINAL_PAYMENT_STATUSES.has(existingPayment.status)) {
          return res.status(409).json({
            message: `Booking already has a ${existingPayment.status} payment; refusing to create a new PaymentIntent.`,
            paymentStatus: existingPayment.status
          });
        }
        const [vendor] = await db.select().from(vendors).where(eq4(vendors.id, booking.vendorId)).limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor not found" });
        const [kyc] = await db.select().from(vendorKyc).where(eq4(vendorKyc.vendorId, vendor.id)).limit(1);
        if (!kyc?.stripeAccountId || !kyc.stripeChargesEnabled) {
          return res.status(409).json({
            message: "Vendor has not completed Stripe Connect onboarding. Payments cannot be split until KYC is verified.",
            kycStatus: kyc?.status ?? "not_started"
          });
        }
        const settings = await getPlatformSettings();
        const compliance = await checkVendorLegalCompliance(vendor.id, settings);
        if (!compliance.ok) {
          return res.status(412).json({
            message: compliance.message,
            missing: compliance.missing
          });
        }
        const [listingRow] = await db.select({ categoryId: listings.categoryId }).from(listings).where(eq4(listings.id, booking.listingId)).limit(1);
        const commissionBps = await resolveCommissionBps({
          vendor,
          categoryId: listingRow?.categoryId,
          settings
        });
        const platformFee = Math.round(booking.subtotal * commissionBps / 1e4) + booking.serviceFee;
        if (existingPayment?.stripePaymentIntentId) {
          try {
            const pi = await stripe.paymentIntents.retrieve(
              existingPayment.stripePaymentIntentId
            );
            if (pi.status === "succeeded") {
              return res.status(409).json({
                message: "PaymentIntent already succeeded on Stripe; refusing to recreate.",
                paymentIntentId: pi.id
              });
            }
            if (pi.status !== "canceled") {
              return res.json({
                clientSecret: pi.client_secret,
                paymentIntentId: pi.id,
                publishableKey: await getStripePublishableKey(),
                amount: pi.amount,
                applicationFeeAmount: pi.application_fee_amount
              });
            }
          } catch (err) {
            console.warn("[payments] failed to retrieve existing PI; creating new", err);
          }
        }
        const intent = await stripe.paymentIntents.create(
          {
            amount: booking.totalPrice,
            currency: vendor.currency.toLowerCase(),
            automatic_payment_methods: { enabled: true },
            application_fee_amount: platformFee,
            transfer_data: { destination: kyc.stripeAccountId },
            on_behalf_of: kyc.stripeAccountId,
            metadata: {
              booking_id: booking.id,
              customer_id: booking.customerId,
              vendor_id: booking.vendorId,
              listing_id: booking.listingId,
              confirmation_code: booking.confirmationCode ?? ""
            },
            description: `PickRV booking ${booking.confirmationCode ?? booking.id.slice(0, 8)}`
          },
          { idempotencyKey: `booking-pi-${booking.id}` }
        );
        if (existingPayment) {
          await db.update(payments).set({
            stripePaymentIntentId: intent.id,
            amount: booking.totalPrice,
            currency: vendor.currency,
            status: "pending"
          }).where(eq4(payments.id, existingPayment.id));
        } else {
          await db.insert(payments).values({
            bookingId: booking.id,
            stripePaymentIntentId: intent.id,
            amount: booking.totalPrice,
            currency: vendor.currency,
            status: "pending"
          });
        }
        await db.update(bookings).set({
          platformFee,
          vendorPayout: booking.totalPrice - platformFee,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq4(bookings.id, booking.id));
        res.json({
          clientSecret: intent.client_secret,
          paymentIntentId: intent.id,
          publishableKey: await getStripePublishableKey(),
          amount: intent.amount,
          applicationFeeAmount: platformFee,
          stripeAccountId: kyc.stripeAccountId
        });
      } catch (err) {
        handleError2(res, err);
      }
    }
  );
}

// server/routes/stripe-webhook.ts
import { and as and3, eq as eq6, sql as dsql2 } from "drizzle-orm";

// server/services/email.ts
import Handlebars from "handlebars";
import { eq as eq5 } from "drizzle-orm";
var ConsoleProvider = class {
  name = "console";
  async send(opts) {
    const preview = (opts.text ?? opts.html).replace(/<[^>]+>/g, " ").slice(0, 240);
    console.log(
      `[email/console] from=${opts.from} to=${opts.to} subject="${opts.subject}" preview="${preview}"`
    );
    return { id: `console-${Date.now()}` };
  }
};
var SendGridProvider = class {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }
  name = "sendgrid";
  async send(opts) {
    const personalizations = { to: [{ email: opts.to }] };
    if (opts.cc) personalizations.cc = [{ email: opts.cc }];
    if (opts.bcc) personalizations.bcc = [{ email: opts.bcc }];
    const body = {
      personalizations: [personalizations],
      from: { email: opts.from, name: "PickRV" },
      subject: opts.subject,
      reply_to: opts.replyTo ? { email: opts.replyTo } : void 0,
      content: [
        { type: "text/plain", value: opts.text ?? opts.html.replace(/<[^>]+>/g, " ") },
        { type: "text/html", value: opts.html }
      ]
    };
    const resp = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (!resp.ok) {
      const text2 = await resp.text();
      throw new Error(`SendGrid ${resp.status}: ${text2.slice(0, 200)}`);
    }
    return { id: resp.headers.get("x-message-id") ?? void 0 };
  }
};
var ResendProvider = class {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }
  name = "resend";
  async send(opts) {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: opts.from,
        to: [opts.to],
        cc: opts.cc ? [opts.cc] : void 0,
        bcc: opts.bcc ? [opts.bcc] : void 0,
        reply_to: opts.replyTo,
        subject: opts.subject,
        html: opts.html,
        text: opts.text
      })
    });
    if (!resp.ok) {
      const text2 = await resp.text();
      throw new Error(`Resend ${resp.status}: ${text2.slice(0, 200)}`);
    }
    const json = await resp.json();
    return { id: json.id };
  }
};
var cachedProvider = null;
async function getProvider() {
  if (cachedProvider) return cachedProvider;
  if (process.env.SENDGRID_API_KEY) {
    cachedProvider = new SendGridProvider(process.env.SENDGRID_API_KEY);
  } else if (process.env.RESEND_API_KEY) {
    cachedProvider = new ResendProvider(process.env.RESEND_API_KEY);
  } else {
    cachedProvider = new ConsoleProvider();
  }
  return cachedProvider;
}
async function sendEmail(input) {
  const [tmpl] = await db.select().from(emailTemplates).where(eq5(emailTemplates.slug, input.templateSlug)).limit(1);
  if (!tmpl || !tmpl.isActive) {
    console.warn(`[email] template missing or inactive: ${input.templateSlug}`);
    return { ok: false, provider: "none", skipped: true, error: `Template not found: ${input.templateSlug}` };
  }
  let subject;
  let html;
  let text2;
  try {
    subject = Handlebars.compile(tmpl.subject, { noEscape: false })(input.data);
    html = Handlebars.compile(tmpl.bodyHtml, { noEscape: true })(input.data);
    text2 = tmpl.bodyText ? Handlebars.compile(tmpl.bodyText, { noEscape: true })(input.data) : void 0;
  } catch (err) {
    return { ok: false, provider: "none", error: `Template render failed: ${err.message}` };
  }
  const provider = await getProvider();
  const from = process.env.EMAIL_FROM || "PickRV <noreply@pickrv.com>";
  try {
    const result = await provider.send({
      to: input.to,
      subject,
      html,
      text: text2,
      from,
      cc: input.cc,
      bcc: input.bcc,
      replyTo: input.replyTo
    });
    return { ok: true, provider: provider.name, messageId: result.id };
  } catch (err) {
    console.error(`[email/${provider.name}] send failed:`, err.message);
    return { ok: false, provider: provider.name, error: err.message };
  }
}

// server/routes/stripe-webhook.ts
async function processEvent(event) {
  try {
    switch (event.type) {
      // ---------- Connect onboarding ----------
      case "account.updated": {
        const acc = event.data.object;
        const vendorId = acc.metadata?.vendor_id;
        if (!vendorId) break;
        const charges = !!acc.charges_enabled;
        const payoutsEnabled = !!acc.payouts_enabled;
        const submitted = !!acc.details_submitted;
        const status = charges && payoutsEnabled ? "verified" : submitted ? "submitted" : "in_progress";
        const [prevKyc] = await db.select().from(vendorKyc).where(eq6(vendorKyc.vendorId, vendorId)).limit(1);
        await db.update(vendorKyc).set({
          stripeChargesEnabled: charges,
          stripePayoutsEnabled: payoutsEnabled,
          stripeDetailsSubmitted: submitted,
          status,
          verifiedAt: charges && payoutsEnabled ? /* @__PURE__ */ new Date() : void 0,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq6(vendorKyc.vendorId, vendorId));
        const stripeRequirements = acc.requirements?.currently_due ?? [];
        if (!charges && stripeRequirements.length > 0 && (prevKyc?.status === "in_progress" || prevKyc?.status === "submitted") && status !== "verified") {
          const vendorRow = await storage.getVendorById(vendorId);
          if (vendorRow?.contactEmail) {
            const firstName = vendorRow.businessName.split(/\s/)[0];
            await sendEmail({
              to: vendorRow.contactEmail,
              templateSlug: "vendor_kyc_required",
              data: {
                firstName,
                onboardingUrl: prevKyc?.stripeOnboardingUrl ?? ""
              }
            });
          }
        }
        break;
      }
      // ---------- Payment success ----------
      case "payment_intent.succeeded": {
        const pi = event.data.object;
        const bookingId = pi.metadata?.booking_id;
        if (!bookingId) break;
        await db.update(payments).set({
          status: "succeeded",
          stripeChargeId: typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge?.id ?? null,
          paidAt: /* @__PURE__ */ new Date()
        }).where(eq6(payments.stripePaymentIntentId, pi.id));
        await db.update(bookings).set({ status: "confirmed", updatedAt: /* @__PURE__ */ new Date() }).where(and3(eq6(bookings.id, bookingId), eq6(bookings.status, "pending")));
        await issueInvoiceForBooking(bookingId);
        const [booking] = await db.select().from(bookings).where(eq6(bookings.id, bookingId)).limit(1);
        if (booking) {
          const customer = await storage.getUserById(booking.customerId);
          const vendor = await storage.getVendorById(booking.vendorId);
          if (customer?.email) {
            const firstName = (customer.fullName ?? customer.email).split(/[\s@]/)[0];
            await sendEmail({
              to: customer.email,
              templateSlug: "booking_confirmed",
              data: {
                firstName,
                customerName: customer.fullName ?? customer.email,
                vendorName: vendor?.businessName ?? "the vendor",
                confirmationCode: booking.confirmationCode ?? booking.id.slice(0, 8),
                startDate: booking.startDate.toISOString().split("T")[0],
                endDate: booking.endDate.toISOString().split("T")[0],
                totalUsd: (booking.totalPrice / 100).toFixed(2)
              }
            });
          }
        }
        break;
      }
      case "payment_intent.payment_failed": {
        const pi = event.data.object;
        await db.update(payments).set({
          status: "failed",
          failureReason: pi.last_payment_error?.message ?? "Payment failed"
        }).where(eq6(payments.stripePaymentIntentId, pi.id));
        break;
      }
      // ---------- Payouts ----------
      case "payout.paid":
      case "payout.failed": {
        const payout = event.data.object;
        const connectedAccount = event.account;
        if (!connectedAccount) break;
        const [vendor] = await db.select().from(vendors).innerJoin(vendorKyc, eq6(vendorKyc.vendorId, vendors.id)).where(eq6(vendorKyc.stripeAccountId, connectedAccount)).limit(1);
        if (!vendor) break;
        const vendorRow = vendor.vendors;
        const [existing] = await db.select().from(payouts).where(eq6(payouts.stripePayoutId, payout.id)).limit(1);
        const status = event.type === "payout.paid" ? "paid" : "failed";
        const arrivalDate = payout.arrival_date ? new Date(payout.arrival_date * 1e3) : null;
        if (existing) {
          await db.update(payouts).set({
            status,
            arrivalDate,
            failureReason: payout.failure_message ?? null
          }).where(eq6(payouts.id, existing.id));
        } else {
          await db.insert(payouts).values({
            vendorId: vendorRow.id,
            stripePayoutId: payout.id,
            amount: payout.amount,
            currency: payout.currency.toUpperCase(),
            status,
            arrivalDate,
            failureReason: payout.failure_message ?? null
          });
        }
        if (vendorRow.contactEmail) {
          const firstName = vendorRow.businessName.split(/\s/)[0];
          const amountFormatted = `$${(payout.amount / 100).toFixed(2)}`;
          if (status === "paid") {
            await sendEmail({
              to: vendorRow.contactEmail,
              templateSlug: "vendor_payout_sent",
              data: {
                firstName,
                amountFormatted,
                arrivalDate: arrivalDate ? arrivalDate.toISOString().split("T")[0] : "soon"
              }
            });
          } else {
            await sendEmail({
              to: vendorRow.contactEmail,
              templateSlug: "vendor_payout_failed",
              data: {
                firstName,
                amountFormatted,
                failureReason: payout.failure_message ?? "Unknown reason"
              }
            });
          }
        }
        break;
      }
      // ---------- Refunds ----------
      case "charge.refunded": {
        const charge = event.data.object;
        const piId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
        if (!piId) break;
        const [payment] = await db.select().from(payments).where(eq6(payments.stripePaymentIntentId, piId)).limit(1);
        if (!payment) break;
        const refundedTotal = charge.amount_refunded;
        await db.update(payments).set({
          refundedAmount: refundedTotal,
          status: refundedTotal >= payment.amount ? "refunded" : payment.status
        }).where(eq6(payments.id, payment.id));
        const refundList = charge.refunds?.data ?? [];
        for (const r of refundList) {
          const [exists] = await db.select().from(refunds).where(eq6(refunds.stripeRefundId, r.id)).limit(1);
          if (exists) continue;
          await db.insert(refunds).values({
            paymentId: payment.id,
            bookingId: payment.bookingId,
            stripeRefundId: r.id,
            amount: r.amount,
            currency: r.currency.toUpperCase(),
            status: r.status ?? "succeeded",
            reason: r.reason ?? null,
            completedAt: r.status === "succeeded" ? /* @__PURE__ */ new Date() : null
          });
        }
        if (refundedTotal >= payment.amount) {
          await db.update(bookings).set({ status: "refunded", updatedAt: /* @__PURE__ */ new Date() }).where(eq6(bookings.id, payment.bookingId));
        }
        const [refundedBooking] = await db.select().from(bookings).where(eq6(bookings.id, payment.bookingId)).limit(1);
        if (refundedBooking) {
          const customer = await storage.getUserById(refundedBooking.customerId);
          if (customer?.email) {
            const firstName = (customer.fullName ?? customer.email).split(/[\s@]/)[0];
            await sendEmail({
              to: customer.email,
              templateSlug: "refund_issued",
              data: {
                firstName,
                amountFormatted: `$${(refundedTotal / 100).toFixed(2)}`,
                confirmationCode: refundedBooking.confirmationCode ?? refundedBooking.id.slice(0, 8)
              }
            });
          }
        }
        break;
      }
      // ---------- Disputes / chargebacks ----------
      case "charge.dispute.created":
      case "charge.dispute.updated":
      case "charge.dispute.closed": {
        const dispute = event.data.object;
        const piId = typeof dispute.payment_intent === "string" ? dispute.payment_intent : dispute.payment_intent?.id;
        let bookingId = null;
        let vendorId = null;
        let paymentId = null;
        if (piId) {
          const [payment] = await db.select().from(payments).where(eq6(payments.stripePaymentIntentId, piId)).limit(1);
          if (payment) {
            paymentId = payment.id;
            bookingId = payment.bookingId;
            const [b] = await db.select({ vendorId: bookings.vendorId }).from(bookings).where(eq6(bookings.id, payment.bookingId)).limit(1);
            vendorId = b?.vendorId ?? null;
          }
        }
        const [existing] = await db.select().from(disputes).where(eq6(disputes.stripeDisputeId, dispute.id)).limit(1);
        const evidenceDueBy = dispute.evidence_details?.due_by ? new Date(dispute.evidence_details.due_by * 1e3) : null;
        if (existing) {
          await db.update(disputes).set({
            status: dispute.status,
            outcome: dispute.status === "lost" || dispute.status === "won" ? dispute.status : null,
            resolvedAt: event.type === "charge.dispute.closed" ? /* @__PURE__ */ new Date() : existing.resolvedAt,
            evidenceDueBy
          }).where(eq6(disputes.id, existing.id));
        } else {
          await db.insert(disputes).values({
            paymentId,
            bookingId,
            vendorId,
            stripeDisputeId: dispute.id,
            amount: dispute.amount,
            currency: dispute.currency.toUpperCase(),
            reason: dispute.reason,
            status: dispute.status,
            evidenceDueBy
          });
          if (paymentId) {
            await db.update(payments).set({ status: "disputed" }).where(eq6(payments.id, paymentId));
          }
          if (event.type === "charge.dispute.created" && vendorId) {
            const vendorRow = await storage.getVendorById(vendorId);
            if (vendorRow?.contactEmail) {
              const firstName = vendorRow.businessName.split(/\s/)[0];
              const [bk] = bookingId ? await db.select().from(bookings).where(eq6(bookings.id, bookingId)).limit(1) : [void 0];
              await sendEmail({
                to: vendorRow.contactEmail,
                templateSlug: "dispute_opened",
                data: {
                  firstName,
                  confirmationCode: bk?.confirmationCode ?? bookingId?.slice(0, 8) ?? "\u2014",
                  amountFormatted: `$${(dispute.amount / 100).toFixed(2)}`,
                  reason: dispute.reason,
                  evidenceDueBy: evidenceDueBy ? evidenceDueBy.toISOString().split("T")[0] : "as soon as possible"
                }
              });
            }
          }
        }
        break;
      }
      default:
        break;
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
async function issueInvoiceForBooking(bookingId) {
  const [existing] = await db.select().from(invoices).where(eq6(invoices.bookingId, bookingId)).limit(1);
  if (existing) return;
  const [booking] = await db.select().from(bookings).where(eq6(bookings.id, bookingId)).limit(1);
  if (!booking) return;
  const number = `PR-INV-${Date.now().toString(36).toUpperCase()}`;
  const lineItems = [
    {
      label: `Rental \u2014 ${booking.daysCount} day(s)`,
      quantity: booking.daysCount,
      unitCents: booking.pricePerDay,
      totalCents: booking.subtotal
    }
  ];
  if (booking.cleaningFee > 0) {
    lineItems.push({
      label: "Cleaning fee",
      quantity: 1,
      unitCents: booking.cleaningFee,
      totalCents: booking.cleaningFee
    });
  }
  if (booking.serviceFee > 0) {
    lineItems.push({
      label: "PickRV service fee",
      quantity: 1,
      unitCents: booking.serviceFee,
      totalCents: booking.serviceFee
    });
  }
  await db.insert(invoices).values({
    bookingId: booking.id,
    customerId: booking.customerId,
    vendorId: booking.vendorId,
    invoiceNumber: number,
    status: "paid",
    subtotal: booking.subtotal,
    taxes: booking.taxes,
    fees: booking.serviceFee + booking.cleaningFee,
    total: booking.totalPrice,
    lineItems,
    issuedAt: /* @__PURE__ */ new Date(),
    paidAt: /* @__PURE__ */ new Date()
  });
}
function registerStripeWebhookRoutes(app2) {
  app2.post("/api/stripe/webhook", async (req, res) => {
    const stripe = await getStripeClient();
    if (!stripe) {
      return res.status(503).json({ message: "Stripe not configured" });
    }
    const secret = await getStripeWebhookSecret();
    if (!secret) {
      console.error("[stripe-webhook] missing STRIPE_WEBHOOK_SECRET");
      return res.status(500).json({ message: "Webhook secret not configured" });
    }
    const sig = req.headers["stripe-signature"];
    if (!sig || Array.isArray(sig)) {
      return res.status(400).json({ message: "Missing stripe-signature header" });
    }
    const raw = req.rawBody;
    if (!raw || !Buffer.isBuffer(raw)) {
      return res.status(400).json({ message: "Missing raw body" });
    }
    let event;
    try {
      event = stripe.webhooks.constructEvent(raw, sig, secret);
    } catch (err) {
      console.warn("[stripe-webhook] signature verification failed:", err.message);
      return res.status(400).json({ message: `Webhook Error: ${err.message}` });
    }
    const [existing] = await db.select().from(webhookEvents).where(eq6(webhookEvents.id, event.id)).limit(1);
    if (existing?.status === "processed") {
      return res.json({ received: true, idempotent: true });
    }
    if (!existing) {
      await db.insert(webhookEvents).values({
        id: event.id,
        source: "stripe",
        type: event.type,
        payload: event,
        status: "received",
        attemptCount: 1
      }).onConflictDoNothing({ target: webhookEvents.id });
    } else {
      await db.update(webhookEvents).set({ attemptCount: dsql2`${webhookEvents.attemptCount} + 1` }).where(eq6(webhookEvents.id, event.id));
    }
    const result = await processEvent(event);
    await db.update(webhookEvents).set({
      status: result.ok ? "processed" : "failed",
      errorMessage: result.error ?? null,
      processedAt: /* @__PURE__ */ new Date()
    }).where(eq6(webhookEvents.id, event.id));
    if (!result.ok) {
      console.error(`[stripe-webhook] ${event.type} ${event.id} failed:`, result.error);
      return res.status(500).json({ received: false, error: result.error });
    }
    res.json({ received: true });
  });
}

// server/routes/legal.ts
import { z as z2 } from "zod";
import { eq as eq7, desc as desc2 } from "drizzle-orm";

// server/services/legal.ts
import * as fs from "fs";
import * as path from "path";
var LEGAL_DIR = path.resolve(process.cwd(), "shared/legal");
var META_RE = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/;
function parseDoc(slug, raw) {
  const m = raw.match(META_RE);
  if (!m) {
    return { slug, title: slug, version: "1", effectiveDate: "", body: raw };
  }
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i <= 0) continue;
    const key = line.slice(0, i).trim();
    const val = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    meta[key] = val;
  }
  return {
    slug,
    title: meta.title ?? slug,
    version: meta.version ?? "1",
    effectiveDate: meta.effectiveDate ?? "",
    summary: meta.summary,
    body: m[2].trim()
  };
}
function listLegalDocs() {
  if (!fs.existsSync(LEGAL_DIR)) return [];
  return fs.readdirSync(LEGAL_DIR).filter((f) => f.endsWith(".md")).map((f) => {
    const slug = f.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(LEGAL_DIR, f), "utf-8");
    const { body: _omit, ...rest } = parseDoc(slug, raw);
    return rest;
  }).sort((a, b) => a.slug.localeCompare(b.slug));
}
function getLegalDoc(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const filePath = path.join(LEGAL_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  return parseDoc(slug, raw);
}

// server/routes/legal.ts
function handleError3(res, err) {
  if (err instanceof z2.ZodError) {
    return res.status(400).json({ message: "Validation failed", errors: err.errors });
  }
  const e = err;
  console.error("[legal] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}
function registerLegalRoutes(app2) {
  app2.get("/api/legal", async (_req, res) => {
    const docs = listLegalDocs();
    res.json({ documents: docs });
  });
  app2.get("/api/legal/:slug", async (req, res) => {
    const doc = getLegalDoc(String(req.params.slug));
    if (!doc) return res.status(404).json({ message: "Document not found" });
    res.json({ document: doc });
  });
  app2.get("/api/legal-versions/current", async (_req, res) => {
    const [settings] = await db.select().from(platformSettings).limit(1);
    res.json({
      tos: settings?.currentTosVersion ?? "2026-05-01",
      privacy: settings?.currentPrivacyVersion ?? "2026-05-01",
      vendorAgreement: settings?.currentVendorAgreementVersion ?? "2026-05-01"
    });
  });
  const acceptUserSchema = z2.object({
    tosVersion: z2.string().optional(),
    privacyVersion: z2.string().optional()
  });
  app2.post(
    "/api/users/me/accept-terms",
    requireAuth,
    async (req, res) => {
      try {
        const input = acceptUserSchema.parse(req.body);
        const patch = { updatedAt: /* @__PURE__ */ new Date() };
        if (input.tosVersion) {
          patch.tosAcceptedVersion = input.tosVersion;
          patch.tosAcceptedAt = /* @__PURE__ */ new Date();
        }
        if (input.privacyVersion) {
          patch.privacyAcceptedVersion = input.privacyVersion;
          patch.privacyAcceptedAt = /* @__PURE__ */ new Date();
        }
        await db.update(users).set(patch).where(eq7(users.id, req.session.userId));
        res.json({ ok: true });
      } catch (err) {
        handleError3(res, err);
      }
    }
  );
  const signSchema = z2.object({
    documentSlug: z2.string().min(1).max(64),
    documentVersion: z2.string().min(1).max(32)
  });
  app2.post(
    "/api/vendors/me/agreements",
    requireRole("vendor", "admin", "superadmin"),
    async (req, res) => {
      try {
        const input = signSchema.parse(req.body);
        const doc = getLegalDoc(input.documentSlug);
        if (!doc) {
          return res.status(404).json({ message: "Document not found" });
        }
        if (doc.version !== input.documentVersion) {
          return res.status(400).json({
            message: `Document version mismatch \u2014 current is ${doc.version}`
          });
        }
        const [vendor] = await db.select().from(vendors).where(eq7(vendors.userId, req.session.userId)).limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });
        const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() || req.socket.remoteAddress || null;
        const ua = req.headers["user-agent"]?.toString().slice(0, 500) ?? null;
        const [signed] = await db.insert(vendorAgreements).values({
          vendorId: vendor.id,
          signedByUserId: req.session.userId,
          documentSlug: input.documentSlug,
          documentVersion: input.documentVersion,
          ipAddress: ip,
          userAgent: ua
        }).onConflictDoNothing({
          target: [
            vendorAgreements.vendorId,
            vendorAgreements.documentSlug,
            vendorAgreements.documentVersion
          ]
        }).returning();
        if (input.documentSlug === "vendor-agreement") {
          await db.update(vendors).set({
            currentAgreementVersion: input.documentVersion,
            currentAgreementSignedAt: /* @__PURE__ */ new Date(),
            updatedAt: /* @__PURE__ */ new Date()
          }).where(eq7(vendors.id, vendor.id));
        }
        res.status(201).json({ agreement: signed ?? null, alreadySigned: !signed });
      } catch (err) {
        handleError3(res, err);
      }
    }
  );
  app2.get(
    "/api/vendors/me/agreements",
    requireRole("vendor", "admin", "superadmin"),
    async (req, res) => {
      try {
        const [vendor] = await db.select().from(vendors).where(eq7(vendors.userId, req.session.userId)).limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });
        const rows = await db.select().from(vendorAgreements).where(eq7(vendorAgreements.vendorId, vendor.id)).orderBy(desc2(vendorAgreements.signedAt));
        res.json({ agreements: rows });
      } catch (err) {
        handleError3(res, err);
      }
    }
  );
}

// server/routes/compliance.ts
import { desc as desc3, eq as eq8, sql as dsql3 } from "drizzle-orm";
function handleError4(res, err) {
  const e = err;
  console.error("[compliance] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}
function registerComplianceRoutes(app2) {
  app2.get(
    "/api/admin/compliance/vendors",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rows = await db.select({
          vendorId: vendors.id,
          businessName: vendors.businessName,
          status: vendors.status,
          stateCode: vendors.stateCode,
          kycStatus: vendorKyc.status,
          stripeAccountId: vendorKyc.stripeAccountId,
          chargesEnabled: vendorKyc.stripeChargesEnabled,
          payoutsEnabled: vendorKyc.stripePayoutsEnabled,
          detailsSubmitted: vendorKyc.stripeDetailsSubmitted,
          verifiedAt: vendorKyc.verifiedAt,
          currentAgreementVersion: vendors.currentAgreementVersion,
          currentAgreementSignedAt: vendors.currentAgreementSignedAt
        }).from(vendors).leftJoin(vendorKyc, eq8(vendorKyc.vendorId, vendors.id)).orderBy(desc3(vendors.createdAt)).limit(500);
        res.json({ vendors: rows });
      } catch (err) {
        handleError4(res, err);
      }
    }
  );
  app2.get(
    "/api/admin/compliance/disputes",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rows = await db.select().from(disputes).orderBy(desc3(disputes.createdAt)).limit(200);
        res.json({ disputes: rows });
      } catch (err) {
        handleError4(res, err);
      }
    }
  );
  app2.get(
    "/api/admin/compliance/payouts",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rows = await db.select().from(payouts).orderBy(desc3(payouts.createdAt)).limit(200);
        res.json({ payouts: rows });
      } catch (err) {
        handleError4(res, err);
      }
    }
  );
  app2.get(
    "/api/admin/compliance/refunds",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rows = await db.select().from(refunds).orderBy(desc3(refunds.createdAt)).limit(200);
        res.json({ refunds: rows });
      } catch (err) {
        handleError4(res, err);
      }
    }
  );
  app2.get(
    "/api/admin/compliance/webhook-events",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rows = await db.select({
          id: webhookEvents.id,
          type: webhookEvents.type,
          status: webhookEvents.status,
          errorMessage: webhookEvents.errorMessage,
          attemptCount: webhookEvents.attemptCount,
          receivedAt: webhookEvents.receivedAt,
          processedAt: webhookEvents.processedAt
        }).from(webhookEvents).orderBy(desc3(webhookEvents.receivedAt)).limit(200);
        res.json({ events: rows });
      } catch (err) {
        handleError4(res, err);
      }
    }
  );
  app2.get(
    "/api/admin/compliance/agreements",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rows = await db.select().from(vendorAgreements).orderBy(desc3(vendorAgreements.signedAt)).limit(500);
        res.json({ agreements: rows });
      } catch (err) {
        handleError4(res, err);
      }
    }
  );
  app2.get(
    "/api/admin/compliance/summary",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const [vendorsByKyc] = await db.select({
          total: dsql3`count(*)::int`,
          verified: dsql3`count(*) filter (where ${vendorKyc.status} = 'verified')::int`,
          inProgress: dsql3`count(*) filter (where ${vendorKyc.status} in ('in_progress','submitted'))::int`,
          notStarted: dsql3`count(*) filter (where ${vendorKyc.status} = 'not_started' or ${vendorKyc.status} is null)::int`
        }).from(vendors).leftJoin(vendorKyc, eq8(vendorKyc.vendorId, vendors.id));
        const [openDisputes] = await db.select({ c: dsql3`count(*)::int` }).from(disputes).where(dsql3`${disputes.status} not in ('won','lost','warning_closed')`);
        const [failedWebhooks] = await db.select({ c: dsql3`count(*)::int` }).from(webhookEvents).where(eq8(webhookEvents.status, "failed"));
        res.json({
          vendors: vendorsByKyc ?? { total: 0, verified: 0, inProgress: 0, notStarted: 0 },
          openDisputes: openDisputes?.c ?? 0,
          failedWebhooks: failedWebhooks?.c ?? 0
        });
      } catch (err) {
        handleError4(res, err);
      }
    }
  );
}

// server/routes/invoices.ts
import { eq as eq9 } from "drizzle-orm";

// server/services/invoice.ts
import PDFDocument from "pdfkit";
var BRAND_GREEN = "#00E89D";
var BRAND_PURPLE = "#8B5CF6";
var TEXT_DARK = "#0F172A";
var TEXT_MUTED = "#64748B";
function fmtUsd(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}
function fmtDate(d) {
  if (!d) return "\u2014";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().split("T")[0];
}
async function generateInvoicePDF(ctx) {
  return new Promise((resolve3, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: `PickRV Invoice ${ctx.invoice.invoiceNumber}` } });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve3(Buffer.concat(chunks)));
      doc.on("error", reject);
      doc.fillColor(BRAND_GREEN).fontSize(28).text("PickRV", 50, 50, { continued: false });
      doc.fillColor(TEXT_MUTED).fontSize(10).text("PickRV.com \u2014 Multi-vendor rental marketplace", 50, 80);
      doc.fillColor(TEXT_DARK).fontSize(20).text(`Invoice`, 0, 50, { align: "right", width: 545 });
      doc.fillColor(TEXT_MUTED).fontSize(10).text(ctx.invoice.invoiceNumber, 0, 75, { align: "right", width: 545 }).text(`Issued: ${fmtDate(ctx.invoice.issuedAt ?? ctx.invoice.createdAt)}`, 0, 90, {
        align: "right",
        width: 545
      }).text(`Status: ${ctx.invoice.status.toUpperCase()}`, 0, 105, {
        align: "right",
        width: 545
      });
      doc.moveTo(50, 135).lineTo(545, 135).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
      let y = 155;
      doc.fillColor(TEXT_DARK).fontSize(11).text("Billed to", 50, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.customer?.fullName ?? ctx.customer?.email ?? "Customer", 50, y + 16);
      doc.text(ctx.customer?.email ?? "", 50, y + 30);
      doc.fillColor(TEXT_DARK).fontSize(11).text("Vendor", 320, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.vendor?.businessName ?? "\u2014", 320, y + 16);
      if (ctx.vendor?.contactEmail) doc.text(ctx.vendor.contactEmail, 320, y + 30);
      if (ctx.vendor?.city) doc.text(`${ctx.vendor.city}, ${ctx.vendor.stateCode ?? ""}`, 320, y + 44);
      y = 235;
      if (ctx.booking) {
        doc.fillColor(TEXT_DARK).fontSize(11).text("Booking", 50, y);
        doc.fontSize(10).fillColor(TEXT_MUTED);
        doc.text(`Confirmation: ${ctx.booking.confirmationCode ?? ctx.booking.id.slice(0, 8)}`, 50, y + 16);
        doc.text(
          `Dates: ${fmtDate(ctx.booking.startDate)} \u2192 ${fmtDate(ctx.booking.endDate)} (${ctx.booking.daysCount} days)`,
          50,
          y + 30
        );
        if (ctx.booking.pickupLocation) {
          doc.text(`Pickup: ${ctx.booking.pickupLocation}`, 50, y + 44);
        }
        y += 80;
      } else {
        y += 20;
      }
      doc.moveTo(50, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 10;
      doc.fillColor(TEXT_MUTED).fontSize(9);
      doc.text("DESCRIPTION", 50, y);
      doc.text("QTY", 340, y, { width: 40, align: "right" });
      doc.text("UNIT", 390, y, { width: 70, align: "right" });
      doc.text("TOTAL", 470, y, { width: 75, align: "right" });
      y += 18;
      doc.moveTo(50, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 8;
      const items = ctx.invoice.lineItems ?? [];
      doc.fillColor(TEXT_DARK).fontSize(10);
      for (const item of items) {
        doc.text(item.label, 50, y, { width: 280 });
        doc.text(String(item.quantity), 340, y, { width: 40, align: "right" });
        doc.text(fmtUsd(item.unitCents), 390, y, { width: 70, align: "right" });
        doc.text(fmtUsd(item.totalCents), 470, y, { width: 75, align: "right" });
        y += 20;
      }
      if (items.length === 0) {
        doc.fillColor(TEXT_MUTED).text("No line items.", 50, y);
        y += 20;
      }
      y += 10;
      doc.moveTo(340, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 8;
      doc.fillColor(TEXT_MUTED).fontSize(10);
      doc.text("Subtotal", 340, y, { width: 130, align: "right" });
      doc.fillColor(TEXT_DARK).text(fmtUsd(ctx.invoice.subtotal), 470, y, { width: 75, align: "right" });
      y += 16;
      doc.fillColor(TEXT_MUTED).text("Service fees", 340, y, { width: 130, align: "right" });
      doc.fillColor(TEXT_DARK).text(fmtUsd(ctx.invoice.fees), 470, y, { width: 75, align: "right" });
      y += 16;
      doc.fillColor(TEXT_MUTED).text("Taxes", 340, y, { width: 130, align: "right" });
      doc.fillColor(TEXT_DARK).text(fmtUsd(ctx.invoice.taxes), 470, y, { width: 75, align: "right" });
      y += 18;
      doc.moveTo(340, y).lineTo(545, y).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
      y += 8;
      doc.fillColor(TEXT_DARK).fontSize(13).text("TOTAL", 340, y, { width: 130, align: "right" });
      doc.fillColor(BRAND_GREEN).fontSize(15).text(fmtUsd(ctx.invoice.total), 470, y, { width: 75, align: "right" });
      const footerY = 760;
      doc.fontSize(8).fillColor(TEXT_MUTED);
      doc.text(
        "PickRV.com is a marketplace platform that facilitates rental transactions between independent vendors and customers. PickRV is not a party to the rental agreement and does not own, operate, or insure listed vehicles. Rentals are subject to the vendor's terms and the PickRV Terms of Service. Refunds and cancellations follow the PickRV Refund & Cancellation Policy.",
        50,
        footerY,
        { width: 495, align: "center" }
      );
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
async function generateCommissionStatementPDF(ctx) {
  return new Promise((resolve3, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        info: { Title: `PickRV Commission Statement ${ctx.statementNumber}` }
      });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve3(Buffer.concat(chunks)));
      doc.on("error", reject);
      doc.fillColor(BRAND_GREEN).fontSize(28).text("PickRV", 50, 50);
      doc.fillColor(TEXT_MUTED).fontSize(10).text("Vendor commission statement", 50, 80);
      doc.fillColor(TEXT_DARK).fontSize(20).text("Statement", 0, 50, { align: "right", width: 545 });
      doc.fillColor(TEXT_MUTED).fontSize(10).text(ctx.statementNumber, 0, 75, { align: "right", width: 545 }).text(`Issued: ${fmtDate(ctx.issuedAt)}`, 0, 90, { align: "right", width: 545 });
      doc.moveTo(50, 135).lineTo(545, 135).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
      let y = 155;
      doc.fillColor(TEXT_DARK).fontSize(11).text("Vendor", 50, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.vendor.businessName, 50, y + 16);
      if (ctx.vendor.contactEmail) doc.text(ctx.vendor.contactEmail, 50, y + 30);
      if (ctx.vendor.city)
        doc.text(`${ctx.vendor.city}, ${ctx.vendor.stateCode ?? ""}`, 50, y + 44);
      doc.fillColor(TEXT_DARK).fontSize(11).text("Booking", 320, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(
        `Confirmation: ${ctx.booking.confirmationCode ?? ctx.booking.id.slice(0, 8)}`,
        320,
        y + 16
      );
      doc.text(
        `Dates: ${fmtDate(ctx.booking.startDate)} \u2192 ${fmtDate(ctx.booking.endDate)}`,
        320,
        y + 30
      );
      if (ctx.customer)
        doc.text(`Customer: ${ctx.customer.fullName ?? ctx.customer.email}`, 320, y + 44);
      y = 240;
      doc.moveTo(50, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 12;
      doc.fillColor(TEXT_MUTED).fontSize(9);
      doc.text("BREAKDOWN", 50, y);
      doc.text("AMOUNT", 470, y, { width: 75, align: "right" });
      y += 18;
      const commissionPortion = Math.max(0, ctx.platformFeeCents - ctx.serviceFeeCents);
      const rows = [
        { label: "Gross customer charge", cents: ctx.grossCents },
        {
          label: `PickRV platform commission (${(ctx.commissionBps / 100).toFixed(2)}% of subtotal)`,
          cents: -commissionPortion
        },
        { label: "PickRV customer service fee (retained)", cents: -ctx.serviceFeeCents },
        { label: "Net payout to vendor", cents: ctx.netPayoutCents, emphasize: true }
      ];
      for (const r of rows) {
        if (r.emphasize) {
          doc.moveTo(50, y).lineTo(545, y).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
          y += 6;
          doc.fillColor(TEXT_DARK).fontSize(13).text(r.label, 50, y);
          doc.fillColor(BRAND_GREEN).fontSize(15).text(fmtUsd(r.cents), 470, y, {
            width: 75,
            align: "right"
          });
          y += 24;
        } else {
          doc.fillColor(TEXT_DARK).fontSize(10).text(r.label, 50, y, { width: 380 });
          const negative = r.cents < 0;
          doc.fillColor(negative ? "#B91C1C" : TEXT_DARK).text((negative ? "-" : "") + fmtUsd(Math.abs(r.cents)), 470, y, {
            width: 75,
            align: "right"
          });
          y += 18;
        }
      }
      const footerY = 760;
      doc.fontSize(8).fillColor(TEXT_MUTED);
      doc.text(
        "This statement reflects the marketplace transaction processed through Stripe Connect. Payout timing follows your Stripe payout schedule and may be delayed by chargebacks, holds, or refunds. PickRV will issue an annual IRS Form 1099-K through Stripe based on gross receipts before commission. See the PickRV Vendor Agreement for full terms.",
        50,
        footerY,
        { width: 495, align: "center" }
      );
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
async function generateRefundCreditNotePDF(ctx) {
  return new Promise((resolve3, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        info: { Title: `PickRV Credit Note ${ctx.refund.id.slice(0, 8)}` }
      });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve3(Buffer.concat(chunks)));
      doc.on("error", reject);
      doc.fillColor(BRAND_GREEN).fontSize(28).text("PickRV", 50, 50);
      doc.fillColor(TEXT_MUTED).fontSize(10).text("PickRV.com \u2014 Credit note", 50, 80);
      doc.fillColor(TEXT_DARK).fontSize(20).text("Credit Note", 0, 50, { align: "right", width: 545 });
      doc.fillColor(TEXT_MUTED).fontSize(10).text(`CN-${ctx.refund.id.slice(0, 8).toUpperCase()}`, 0, 75, {
        align: "right",
        width: 545
      }).text(
        `Issued: ${fmtDate(ctx.refund.completedAt ?? ctx.refund.createdAt)}`,
        0,
        90,
        { align: "right", width: 545 }
      );
      if (ctx.invoiceNumber) {
        doc.text(`Original invoice: ${ctx.invoiceNumber}`, 0, 105, {
          align: "right",
          width: 545
        });
      }
      doc.moveTo(50, 135).lineTo(545, 135).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
      let y = 155;
      doc.fillColor(TEXT_DARK).fontSize(11).text("Refunded to", 50, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.customer?.fullName ?? ctx.customer?.email ?? "Customer", 50, y + 16);
      doc.text(ctx.customer?.email ?? "", 50, y + 30);
      doc.fillColor(TEXT_DARK).fontSize(11).text("Vendor", 320, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.vendor?.businessName ?? "\u2014", 320, y + 16);
      y = 235;
      if (ctx.booking) {
        doc.fillColor(TEXT_DARK).fontSize(11).text("Booking", 50, y);
        doc.fontSize(10).fillColor(TEXT_MUTED);
        doc.text(
          `Confirmation: ${ctx.booking.confirmationCode ?? ctx.booking.id.slice(0, 8)}`,
          50,
          y + 16
        );
        doc.text(
          `Dates: ${fmtDate(ctx.booking.startDate)} \u2192 ${fmtDate(ctx.booking.endDate)}`,
          50,
          y + 30
        );
        y += 60;
      }
      doc.moveTo(50, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 12;
      doc.fillColor(TEXT_MUTED).fontSize(9);
      doc.text("DESCRIPTION", 50, y);
      doc.text("AMOUNT", 470, y, { width: 75, align: "right" });
      y += 18;
      doc.fillColor(TEXT_DARK).fontSize(10).text(`Refund \u2014 ${ctx.reasonText}`, 50, y, {
        width: 380
      });
      doc.fillColor("#B91C1C").text("-" + fmtUsd(ctx.refund.amount), 470, y, {
        width: 75,
        align: "right"
      });
      y += 24;
      doc.moveTo(340, y).lineTo(545, y).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
      y += 8;
      doc.fillColor(TEXT_DARK).fontSize(13).text("CREDITED", 340, y, {
        width: 130,
        align: "right"
      });
      doc.fillColor(BRAND_GREEN).fontSize(15).text(fmtUsd(ctx.refund.amount), 470, y, {
        width: 75,
        align: "right"
      });
      const footerY = 760;
      doc.fontSize(8).fillColor(TEXT_MUTED);
      doc.text(
        "Funds were returned to the original payment method through Stripe and typically appear within 5\u201310 business days. This credit note is issued for accounting purposes and references the original invoice. Refunds and cancellations follow the PickRV Refund & Cancellation Policy.",
        50,
        footerY,
        { width: 495, align: "center" }
      );
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

// server/routes/invoices.ts
function handleError5(res, err) {
  const e = err;
  console.error("[invoices] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}
async function loadInvoiceWithAccess(invoiceId, userId, role) {
  const [invoice] = await db.select().from(invoices).where(eq9(invoices.id, invoiceId)).limit(1);
  if (!invoice) return { ok: false, error: { status: 404, message: "Invoice not found" } };
  const isAdmin = role === "admin" || role === "superadmin";
  const isCustomer = invoice.customerId === userId;
  let isVendor = false;
  if (role === "vendor") {
    const [v] = await db.select().from(vendors).where(eq9(vendors.userId, userId)).limit(1);
    isVendor = !!v && v.id === invoice.vendorId;
  }
  if (!isAdmin && !isCustomer && !isVendor) {
    return { ok: false, error: { status: 403, message: "Forbidden" } };
  }
  return { ok: true, invoice };
}
function registerInvoiceRoutes(app2) {
  app2.get("/api/invoices/mine", requireAuth, async (req, res) => {
    try {
      const rows = await db.select().from(invoices).where(eq9(invoices.customerId, req.session.userId)).limit(100);
      res.json({ invoices: rows });
    } catch (err) {
      handleError5(res, err);
    }
  });
  app2.get("/api/invoices/:id", requireAuth, async (req, res) => {
    try {
      const result = await loadInvoiceWithAccess(
        String(req.params.id),
        req.session.userId,
        req.session.role
      );
      if (!result.ok) {
        return res.status(result.error.status).json({ message: result.error.message });
      }
      res.json({ invoice: result.invoice });
    } catch (err) {
      handleError5(res, err);
    }
  });
  app2.get("/api/invoices/:id/pdf", requireAuth, async (req, res) => {
    try {
      const result = await loadInvoiceWithAccess(
        String(req.params.id),
        req.session.userId,
        req.session.role
      );
      if (!result.ok) {
        return res.status(result.error.status).json({ message: result.error.message });
      }
      const invoice = result.invoice;
      const [booking] = await db.select().from(bookings).where(eq9(bookings.id, invoice.bookingId)).limit(1);
      const vendor = await storage.getVendorById(invoice.vendorId);
      const customer = await storage.getUserById(invoice.customerId);
      const pdf = await generateInvoicePDF({
        invoice,
        booking: booking ?? null,
        vendor: vendor ?? null,
        customer: customer ?? null
      });
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${invoice.invoiceNumber}.pdf"`
      );
      res.send(pdf);
    } catch (err) {
      handleError5(res, err);
    }
  });
  app2.get(
    "/api/bookings/:id/commission-statement.pdf",
    requireAuth,
    async (req, res) => {
      try {
        const bookingId = String(req.params.id);
        const [booking] = await db.select().from(bookings).where(eq9(bookings.id, bookingId)).limit(1);
        if (!booking) return res.status(404).json({ message: "Booking not found" });
        const isAdmin = req.session.role === "admin" || req.session.role === "superadmin";
        let vendorRow;
        if (req.session.role === "vendor") {
          const [v] = await db.select().from(vendors).where(eq9(vendors.userId, req.session.userId)).limit(1);
          vendorRow = v;
        }
        const isVendorOwner = !!vendorRow && vendorRow.id === booking.vendorId;
        if (!isAdmin && !isVendorOwner) {
          return res.status(403).json({ message: "Forbidden" });
        }
        const [vendorFull] = await db.select().from(vendors).where(eq9(vendors.id, booking.vendorId)).limit(1);
        if (!vendorFull) return res.status(404).json({ message: "Vendor not found" });
        const [listingRow] = await db.select({ categoryId: listings.categoryId }).from(listings).where(eq9(listings.id, booking.listingId)).limit(1);
        const settings = await getPlatformSettings();
        const commissionBps = await resolveCommissionBps({
          vendor: vendorFull,
          categoryId: listingRow?.categoryId,
          settings
        });
        const customer = await storage.getUserById(booking.customerId);
        const statementNumber = `PR-CS-${booking.id.slice(0, 8).toUpperCase()}`;
        const pdf = await generateCommissionStatementPDF({
          booking,
          vendor: vendorFull,
          customer: customer ?? null,
          grossCents: booking.totalPrice,
          platformFeeCents: booking.platformFee,
          serviceFeeCents: booking.serviceFee,
          commissionBps,
          netPayoutCents: booking.vendorPayout,
          statementNumber,
          issuedAt: /* @__PURE__ */ new Date()
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `inline; filename="${statementNumber}.pdf"`
        );
        res.send(pdf);
      } catch (err) {
        handleError5(res, err);
      }
    }
  );
  app2.get(
    "/api/refunds/:id/credit-note.pdf",
    requireAuth,
    async (req, res) => {
      try {
        const refundId = String(req.params.id);
        const [refund] = await db.select().from(refunds).where(eq9(refunds.id, refundId)).limit(1);
        if (!refund) return res.status(404).json({ message: "Refund not found" });
        const [booking] = refund.bookingId ? await db.select().from(bookings).where(eq9(bookings.id, refund.bookingId)).limit(1) : [void 0];
        const isAdmin = req.session.role === "admin" || req.session.role === "superadmin";
        const isCustomer = !!booking && booking.customerId === req.session.userId;
        let isVendorOwner = false;
        if (booking && req.session.role === "vendor") {
          const [v] = await db.select().from(vendors).where(eq9(vendors.userId, req.session.userId)).limit(1);
          isVendorOwner = !!v && v.id === booking.vendorId;
        }
        if (!isAdmin && !isCustomer && !isVendorOwner) {
          return res.status(403).json({ message: "Forbidden" });
        }
        const vendor = booking ? await storage.getVendorById(booking.vendorId) : null;
        const customer = booking ? await storage.getUserById(booking.customerId) : null;
        const [invoice] = booking ? await db.select().from(invoices).where(eq9(invoices.bookingId, booking.id)).limit(1) : [void 0];
        const pdf = await generateRefundCreditNotePDF({
          refund,
          booking: booking ?? null,
          vendor: vendor ?? null,
          customer: customer ?? null,
          invoiceNumber: invoice?.invoiceNumber ?? null,
          reasonText: refund.reason ?? "Customer refund"
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `inline; filename="CN-${refund.id.slice(0, 8).toUpperCase()}.pdf"`
        );
        res.send(pdf);
      } catch (err) {
        handleError5(res, err);
      }
    }
  );
  app2.get(
    "/api/bookings/:id/invoice",
    requireAuth,
    async (req, res) => {
      try {
        const [invoice] = await db.select().from(invoices).where(eq9(invoices.bookingId, String(req.params.id))).limit(1);
        if (!invoice) return res.status(404).json({ message: "Invoice not yet issued" });
        const result = await loadInvoiceWithAccess(
          invoice.id,
          req.session.userId,
          req.session.role
        );
        if (!result.ok) {
          return res.status(result.error.status).json({ message: result.error.message });
        }
        res.json({ invoice: result.invoice });
      } catch (err) {
        handleError5(res, err);
      }
    }
  );
}

// server/routes.ts
var updateProfileSchema = z3.object({
  fullName: z3.string().min(1).max(120).optional(),
  avatarUrl: z3.string().url().optional().or(z3.literal("")),
  phone: z3.string().max(40).optional(),
  travelStyle: z3.string().max(40).nullable().optional(),
  notificationsEnabled: z3.boolean().optional(),
  useMetric: z3.boolean().optional(),
  onboardingCompleted: z3.boolean().optional()
});
function handleError6(res, err) {
  if (err instanceof z3.ZodError) {
    return res.status(400).json({ message: "Validation failed", errors: err.errors });
  }
  const e = err;
  console.error("[api error]", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}
async function registerRoutes(app2) {
  app2.use(buildSessionMiddleware());
  app2.post("/api/auth/register", async (req, res) => {
    try {
      const input = registerUserSchema.parse(req.body);
      const existing = await storage.getUserByEmail(input.email);
      if (existing) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }
      const passwordHash = await hashPassword(input.password);
      const role = input.role === "vendor" ? "vendor" : "customer";
      const user = await storage.createUser({
        email: input.email,
        passwordHash,
        fullName: input.fullName ?? null,
        role
      });
      if (role === "vendor") {
        await db.insert(vendors).values({
          userId: user.id,
          businessName: input.fullName ?? input.email.split("@")[0],
          slug: `vendor-${user.id.slice(0, 8)}`,
          contactEmail: input.email
        });
      }
      req.session.regenerate((regenErr) => {
        if (regenErr) return handleError6(res, regenErr);
        req.session.userId = user.id;
        req.session.role = user.role;
        req.session.save((saveErr) => {
          if (saveErr) return handleError6(res, saveErr);
          res.status(201).json({ user: publicUser(user) });
        });
      });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.post("/api/auth/login", async (req, res) => {
    try {
      const input = loginSchema.parse(req.body);
      const user = await storage.getUserByEmail(input.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      const ok = await verifyPassword(input.password, user.passwordHash);
      if (!ok) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      req.session.regenerate((regenErr) => {
        if (regenErr) return handleError6(res, regenErr);
        req.session.userId = user.id;
        req.session.role = user.role;
        req.session.save((saveErr) => {
          if (saveErr) return handleError6(res, saveErr);
          res.json({ user: publicUser(user) });
        });
      });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("[logout error]", err);
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.clearCookie("pickrv.sid");
      res.json({ ok: true });
    });
  });
  app2.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    const user = await storage.getUserById(req.session.userId);
    if (!user) {
      req.session.destroy(() => {
      });
      return res.status(401).json({ message: "User not found" });
    }
    res.json({ user: publicUser(user) });
  });
  app2.patch("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const input = updateProfileSchema.parse(req.body);
      const updated = await storage.updateUser(req.session.userId, input);
      if (!updated) return res.status(404).json({ message: "User not found" });
      res.json({ user: publicUser(updated) });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.get("/api/states", async (_req, res) => {
    try {
      const list = await storage.listStates();
      res.json({ states: list });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.get("/api/states/:code", async (req, res) => {
    try {
      const state = await storage.getStateByCode(String(req.params.code));
      if (!state) return res.status(404).json({ message: "State not found" });
      res.json({ state });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.get("/api/categories", async (_req, res) => {
    try {
      const list = await storage.listCategories();
      res.json({ categories: list });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.get("/api/listings", async (req, res) => {
    try {
      const stateCode = typeof req.query.state === "string" ? req.query.state : void 0;
      const categorySlug = typeof req.query.category === "string" ? req.query.category : void 0;
      const limit = req.query.limit ? Math.min(parseInt(String(req.query.limit), 10) || 50, 200) : 50;
      const list = await storage.listListings({ stateCode, categorySlug, limit });
      res.json({ listings: list });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.get("/api/listings/:id", async (req, res) => {
    try {
      const listing = await storage.getListingById(String(req.params.id));
      if (!listing) return res.status(404).json({ message: "Listing not found" });
      res.json({ listing });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.get("/api/vendors/me", requireRole("vendor", "admin", "superadmin"), async (req, res) => {
    try {
      const vendor = await storage.getVendorByUserId(req.session.userId);
      if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });
      res.json({ vendor });
    } catch (err) {
      handleError6(res, err);
    }
  });
  const userListQuerySchema = z3.object({
    limit: z3.coerce.number().int().min(1).max(200).optional(),
    role: z3.enum(["customer", "vendor", "admin", "superadmin"]).optional()
  });
  app2.get(
    "/api/users",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const { limit = 50, role } = userListQuerySchema.parse(req.query);
        const conds = role ? [eq10(users.role, role)] : [];
        const rows = await db.select().from(users).where(conds.length ? and5(...conds) : void 0).orderBy(desc4(users.createdAt)).limit(limit);
        res.json({ users: rows.map(publicUser) });
      } catch (err) {
        handleError6(res, err);
      }
    }
  );
  app2.get(
    "/api/users/:id",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const u = await storage.getUserById(String(req.params.id));
        if (!u) return res.status(404).json({ message: "User not found" });
        res.json({ user: publicUser(u) });
      } catch (err) {
        handleError6(res, err);
      }
    }
  );
  const createBookingSchema = z3.object({
    listingId: z3.string().min(1),
    startDate: z3.string().datetime().or(z3.string().min(8)),
    endDate: z3.string().datetime().or(z3.string().min(8)),
    pickupLocation: z3.string().max(240).optional(),
    dropoffLocation: z3.string().max(240).optional(),
    notes: z3.string().max(2e3).optional()
  });
  app2.get("/api/bookings/mine", requireAuth, async (req, res) => {
    try {
      const rows = await db.select().from(bookings).where(eq10(bookings.customerId, req.session.userId)).orderBy(desc4(bookings.createdAt)).limit(100);
      res.json({ bookings: rows });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.get("/api/bookings/:id", requireAuth, async (req, res) => {
    try {
      const id = String(req.params.id);
      const [row] = await db.select().from(bookings).where(eq10(bookings.id, id)).limit(1);
      if (!row) return res.status(404).json({ message: "Booking not found" });
      const role = req.session.role;
      const isOwnerCustomer = row.customerId === req.session.userId;
      const isAdmin = role === "admin" || role === "superadmin";
      let isOwnerVendor = false;
      if (role === "vendor") {
        const v = await storage.getVendorByUserId(req.session.userId);
        isOwnerVendor = !!v && v.id === row.vendorId;
      }
      if (!isOwnerCustomer && !isOwnerVendor && !isAdmin) {
        return res.status(403).json({ message: "Forbidden" });
      }
      res.json({ booking: row });
    } catch (err) {
      handleError6(res, err);
    }
  });
  app2.post(
    "/api/bookings",
    requireRole("customer", "admin", "superadmin"),
    async (req, res) => {
      try {
        const input = createBookingSchema.parse(req.body);
        const start = new Date(input.startDate);
        const end = new Date(input.endDate);
        if (isNaN(+start) || isNaN(+end) || end <= start) {
          return res.status(400).json({ message: "Invalid date range" });
        }
        const [listing] = await db.select().from(listings).where(eq10(listings.id, input.listingId)).limit(1);
        if (!listing || listing.status !== "active") {
          return res.status(404).json({ message: "Listing not available" });
        }
        const days = Math.max(1, Math.ceil((+end - +start) / 864e5));
        const subtotal = listing.pricePerDay * days;
        const cleaningFee = listing.cleaningFee ?? 0;
        const securityDeposit = listing.securityDeposit ?? 0;
        const serviceFee = Math.round(subtotal * 0.12);
        const taxes = 0;
        const totalPrice = subtotal + cleaningFee + serviceFee + taxes;
        const platformFee = Math.round(totalPrice * 0.1);
        const vendorPayout = totalPrice - platformFee;
        const confirmationCode = `PR-${Date.now().toString(36).toUpperCase()}`;
        const [created] = await db.insert(bookings).values({
          customerId: req.session.userId,
          vendorId: listing.vendorId,
          listingId: listing.id,
          status: "pending",
          startDate: start,
          endDate: end,
          pickupLocation: input.pickupLocation ?? listing.pickupCity ?? null,
          dropoffLocation: input.dropoffLocation ?? listing.pickupCity ?? null,
          pricePerDay: listing.pricePerDay,
          daysCount: days,
          subtotal,
          cleaningFee,
          securityDeposit,
          serviceFee,
          taxes,
          totalPrice,
          platformFee,
          vendorPayout,
          notes: input.notes ?? null,
          confirmationCode
        }).returning();
        res.status(201).json({ booking: created });
      } catch (err) {
        handleError6(res, err);
      }
    }
  );
  const statusSchema = z3.object({
    status: z3.enum([
      "pending",
      "confirmed",
      "pickup",
      "on_road",
      "return",
      "completed",
      "cancelled",
      "refunded"
    ])
  });
  app2.patch("/api/bookings/:id/status", requireAuth, async (req, res) => {
    try {
      const id = String(req.params.id);
      const { status } = statusSchema.parse(req.body);
      const [row] = await db.select().from(bookings).where(eq10(bookings.id, id)).limit(1);
      if (!row) return res.status(404).json({ message: "Booking not found" });
      const role = req.session.role;
      const isOwnerCustomer = row.customerId === req.session.userId;
      const isAdmin = role === "admin" || role === "superadmin";
      let isOwnerVendor = false;
      if (role === "vendor") {
        const v = await storage.getVendorByUserId(req.session.userId);
        isOwnerVendor = !!v && v.id === row.vendorId;
      }
      if (isOwnerCustomer && !isOwnerVendor && !isAdmin && status !== "cancelled") {
        return res.status(403).json({ message: "Customers may only cancel their booking" });
      }
      if (!isOwnerCustomer && !isOwnerVendor && !isAdmin) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const [updated] = await db.update(bookings).set({
        status,
        cancelledAt: status === "cancelled" ? /* @__PURE__ */ new Date() : row.cancelledAt,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq10(bookings.id, id)).returning();
      res.json({ booking: updated });
    } catch (err) {
      handleError6(res, err);
    }
  });
  registerStripeConnectRoutes(app2);
  registerPaymentRoutes(app2);
  registerStripeWebhookRoutes(app2);
  registerInvoiceRoutes(app2);
  registerLegalRoutes(app2);
  registerComplianceRoutes(app2);
  app2.get("/api/health", async (_req, res) => {
    try {
      const result = await db.execute(dsql4`select 1 as ok`);
      res.json({ ok: true, db: result.rows?.[0]?.ok === 1 });
    } catch (e) {
      res.status(500).json({ ok: false, error: e.message });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/index.ts
import * as fs2 from "fs";
import * as path2 from "path";
var app = express();
var log = console.log;
function setupCors(app2) {
  app2.use((req, res, next) => {
    const origins = /* @__PURE__ */ new Set();
    if (process.env.REPLIT_DEV_DOMAIN) {
      origins.add(`https://${process.env.REPLIT_DEV_DOMAIN}`);
    }
    if (process.env.REPLIT_DOMAINS) {
      process.env.REPLIT_DOMAINS.split(",").forEach((d) => {
        origins.add(`https://${d.trim()}`);
      });
    }
    const origin = req.header("origin");
    const isLocalhost = origin?.startsWith("http://localhost:") || origin?.startsWith("http://127.0.0.1:");
    if (origin && (origins.has(origin) || isLocalhost)) {
      res.header("Access-Control-Allow-Origin", origin);
      res.header(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS"
      );
      res.header("Access-Control-Allow-Headers", "Content-Type");
      res.header("Access-Control-Allow-Credentials", "true");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });
}
function setupBodyParsing(app2) {
  app2.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );
  app2.use(express.urlencoded({ extended: false }));
}
function setupRequestLogging(app2) {
  app2.use((req, res, next) => {
    const start = Date.now();
    const path3 = req.path;
    let capturedJsonResponse = void 0;
    const originalResJson = res.json;
    res.json = function(bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };
    res.on("finish", () => {
      if (!path3.startsWith("/api")) return;
      const duration = Date.now() - start;
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    });
    next();
  });
}
function getAppName() {
  try {
    const appJsonPath = path2.resolve(process.cwd(), "app.json");
    const appJsonContent = fs2.readFileSync(appJsonPath, "utf-8");
    const appJson = JSON.parse(appJsonContent);
    return appJson.expo?.name || "App Landing Page";
  } catch {
    return "App Landing Page";
  }
}
function serveExpoManifest(platform, res) {
  const manifestPath = path2.resolve(
    process.cwd(),
    "static-build",
    platform,
    "manifest.json"
  );
  if (!fs2.existsSync(manifestPath)) {
    return res.status(404).json({ error: `Manifest not found for platform: ${platform}` });
  }
  res.setHeader("expo-protocol-version", "1");
  res.setHeader("expo-sfv-version", "0");
  res.setHeader("content-type", "application/json");
  const manifest = fs2.readFileSync(manifestPath, "utf-8");
  res.send(manifest);
}
function serveLandingPage({
  req,
  res,
  landingPageTemplate,
  appName
}) {
  const forwardedProto = req.header("x-forwarded-proto");
  const protocol = forwardedProto || req.protocol || "https";
  const forwardedHost = req.header("x-forwarded-host");
  const host = forwardedHost || req.get("host");
  const baseUrl = `${protocol}://${host}`;
  const expsUrl = `${host}`;
  log(`baseUrl`, baseUrl);
  log(`expsUrl`, expsUrl);
  const html = landingPageTemplate.replace(/BASE_URL_PLACEHOLDER/g, baseUrl).replace(/EXPS_URL_PLACEHOLDER/g, expsUrl).replace(/APP_NAME_PLACEHOLDER/g, appName);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(html);
}
function configureExpoAndLanding(app2) {
  const templatePath = path2.resolve(
    process.cwd(),
    "server",
    "templates",
    "landing-page.html"
  );
  const landingPageTemplate = fs2.readFileSync(templatePath, "utf-8");
  const appName = getAppName();
  log("Serving static Expo files with dynamic manifest routing");
  app2.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    if (req.path !== "/" && req.path !== "/manifest") {
      return next();
    }
    const platform = req.header("expo-platform");
    if (platform && (platform === "ios" || platform === "android")) {
      return serveExpoManifest(platform, res);
    }
    if (req.path === "/") {
      return serveLandingPage({
        req,
        res,
        landingPageTemplate,
        appName
      });
    }
    next();
  });
  app2.use("/assets", express.static(path2.resolve(process.cwd(), "assets")));
  app2.use(express.static(path2.resolve(process.cwd(), "server/public")));
  app2.use(express.static(path2.resolve(process.cwd(), "static-build")));
  log("Expo routing: Checking expo-platform header on / and /manifest");
}
function setupErrorHandler(app2) {
  app2.use((err, _req, res, next) => {
    const error = err;
    const status = error.status || error.statusCode || 500;
    const message = error.message || "Internal Server Error";
    console.error("Internal Server Error:", err);
    if (res.headersSent) {
      return next(err);
    }
    return res.status(status).json({ message });
  });
}
(async () => {
  setupCors(app);
  setupBodyParsing(app);
  setupRequestLogging(app);
  configureExpoAndLanding(app);
  const server = await registerRoutes(app);
  setupErrorHandler(app);
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true
    },
    () => {
      log(`express server serving on port ${port}`);
    }
  );
})();
