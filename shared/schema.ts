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
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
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
    code: varchar("code", { length: 2 }).primaryKey(), // "AK"
    name: text("name").notNull(), // "Alaska"
    slug: text("slug").notNull().unique(), // "alaska"
    region: text("region").notNull(), // "West", "South", etc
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
    slug: text("slug").notNull().unique(), // rv, boat, motor, equipment, snowmobile, jeep, jet_ski, trailer
    name: text("name").notNull(),
    description: text("description"),
    iconName: text("icon_name").notNull(), // material community icon
    accentColor: text("accent_color").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => ({
    slugIdx: uniqueIndex("vehicle_categories_slug_idx").on(t.slug),
  }),
);

// Subcategories (e.g. RV: class_a, class_c, truck_camper, campervan; Motor: car, pickup, suv)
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
    businessType: text("business_type"), // sole_prop, llc, corp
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
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    userIdx: uniqueIndex("vendors_user_idx").on(t.userId),
    slugIdx: uniqueIndex("vendors_slug_idx").on(t.slug),
    stateIdx: index("vendors_state_idx").on(t.stateCode),
  }),
);

export const vendorKyc = pgTable("vendor_kyc", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vendorId: varchar("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" })
    .unique(),
  status: kycStatusEnum("status").notNull().default("not_started"),
  stripeAccountId: text("stripe_account_id"), // populated in Task #2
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
 * LISTINGS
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
    pricePerDay: numeric("price_per_day", { precision: 10, scale: 2 }).notNull(),
    pricePerWeek: numeric("price_per_week", { precision: 10, scale: 2 }),
    pricePerMonth: numeric("price_per_month", { precision: 10, scale: 2 }),
    securityDeposit: numeric("security_deposit", { precision: 10, scale: 2 }),
    cleaningFee: numeric("cleaning_fee", { precision: 10, scale: 2 }),
    mileageIncluded: integer("mileage_included"),
    extraMileRate: numeric("extra_mile_rate", { precision: 10, scale: 2 }),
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
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    vendorIdx: index("listings_vendor_idx").on(t.vendorId),
    stateIdx: index("listings_state_idx").on(t.stateCode),
    categoryIdx: index("listings_category_idx").on(t.categoryId),
    statusIdx: index("listings_status_idx").on(t.status),
    slugIdx: uniqueIndex("listings_vendor_slug_idx").on(t.vendorId, t.slug),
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
    type: text("type").notNull().default("image"), // image | video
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
    isBlocked: boolean("is_blocked").notNull().default(false), // true = unavailable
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
 * BOOKINGS, PAYMENTS, PAYOUTS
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
    pricePerDay: numeric("price_per_day", { precision: 10, scale: 2 }).notNull(),
    daysCount: integer("days_count").notNull(),
    subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
    cleaningFee: numeric("cleaning_fee", { precision: 10, scale: 2 }).default("0"),
    securityDeposit: numeric("security_deposit", { precision: 10, scale: 2 }).default("0"),
    serviceFee: numeric("service_fee", { precision: 10, scale: 2 }).default("0"),
    taxes: numeric("taxes", { precision: 10, scale: 2 }).default("0"),
    totalPrice: numeric("total_price", { precision: 10, scale: 2 }).notNull(),
    platformFee: numeric("platform_fee", { precision: 10, scale: 2 }).default("0"),
    vendorPayout: numeric("vendor_payout", { precision: 10, scale: 2 }).default("0"),
    route: text("route"),
    notes: text("notes"),
    cancelledAt: timestamp("cancelled_at"),
    cancellationReason: text("cancellation_reason"),
    confirmationCode: varchar("confirmation_code", { length: 16 }).unique(),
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
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    paymentMethod: text("payment_method"),
    last4: varchar("last4", { length: 4 }),
    receiptUrl: text("receipt_url"),
    failureReason: text("failure_reason"),
    refundedAmount: numeric("refunded_amount", { precision: 10, scale: 2 }).default("0"),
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
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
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
    rating: integer("rating").notNull(), // 1-5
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
 * RELATIONS
 * ========================================================================== */

export const usersRelations = relations(users, ({ one, many }) => ({
  vendor: one(vendors, { fields: [users.id], references: [vendors.userId] }),
  bookings: many(bookings),
  reviews: many(reviews),
  favorites: many(favorites),
}));

export const vendorsRelations = relations(vendors, ({ one, many }) => ({
  user: one(users, { fields: [vendors.userId], references: [users.id] }),
  state: one(states, { fields: [vendors.stateCode], references: [states.code] }),
  kyc: one(vendorKyc, { fields: [vendors.id], references: [vendorKyc.vendorId] }),
  listings: many(listings),
  bookings: many(bookings),
  payouts: many(payouts),
  reviews: many(reviews),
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

export const insertStateSchema = createInsertSchema(states);
export const insertCategorySchema = createInsertSchema(vehicleCategories);
export const insertSubcategorySchema = createInsertSchema(vehicleSubcategories);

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

export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];
export type ListingStatus = (typeof listingStatusEnum.enumValues)[number];

export type PublicUser = Omit<User, "passwordHash">;
