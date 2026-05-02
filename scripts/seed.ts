/**
 * PickRV.com seed script
 *
 * - 50 US states with brand accent colors
 * - 8 vehicle categories + subcategories
 * - System vendor "PickRV Alaska Fleet" + 4 Alaska RV listings
 *   (migrated from the legacy lib/data.ts FLEET array)
 * - Default super_admin user (env-overridable; FAILS in production
 *   unless PICKRV_SUPERADMIN_EMAIL + PICKRV_SUPERADMIN_PASSWORD are set)
 * - 8 starter transactional email templates
 *
 * Money fields throughout the schema are stored as INTEGER CENTS.
 *
 * Run with: tsx scripts/seed.ts
 * Idempotent: re-running won't duplicate rows.
 */
import "dotenv/config";
import { sql, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, pool } from "../server/db";
import {
  states,
  vehicleCategories,
  vehicleSubcategories,
  users,
  vendors,
  listings,
  emailTemplates,
  platformSettings,
} from "../shared/schema";

/* ---------------------------- 50 STATES ---------------------------------- */

type StateSeed = {
  code: string;
  name: string;
  region: string;
  accentColor: string;
  secondaryColor: string;
  tagline: string;
};

const STATES: StateSeed[] = [
  { code: "AL", name: "Alabama", region: "South", accentColor: "#A50000", secondaryColor: "#FFFFFF", tagline: "Sweet Home Alabama" },
  { code: "AK", name: "Alaska", region: "West", accentColor: "#00E89D", secondaryColor: "#8B5CF6", tagline: "The Last Frontier" },
  { code: "AZ", name: "Arizona", region: "West", accentColor: "#CC0033", secondaryColor: "#003366", tagline: "Grand Canyon State" },
  { code: "AR", name: "Arkansas", region: "South", accentColor: "#00563F", secondaryColor: "#9D2235", tagline: "The Natural State" },
  { code: "CA", name: "California", region: "West", accentColor: "#FFB81C", secondaryColor: "#003884", tagline: "Golden State" },
  { code: "CO", name: "Colorado", region: "West", accentColor: "#BF0A30", secondaryColor: "#002868", tagline: "Centennial State" },
  { code: "CT", name: "Connecticut", region: "Northeast", accentColor: "#0033A0", secondaryColor: "#FFFFFF", tagline: "Constitution State" },
  { code: "DE", name: "Delaware", region: "Northeast", accentColor: "#FFD200", secondaryColor: "#002868", tagline: "First State" },
  { code: "FL", name: "Florida", region: "South", accentColor: "#FF6700", secondaryColor: "#0072CE", tagline: "Sunshine State" },
  { code: "GA", name: "Georgia", region: "South", accentColor: "#BA0C2F", secondaryColor: "#000000", tagline: "Peach State" },
  { code: "HI", name: "Hawaii", region: "Pacific", accentColor: "#06B6D4", secondaryColor: "#FBBF24", tagline: "Aloha State" },
  { code: "ID", name: "Idaho", region: "West", accentColor: "#0033A0", secondaryColor: "#FBBF24", tagline: "Gem State" },
  { code: "IL", name: "Illinois", region: "Midwest", accentColor: "#0033A0", secondaryColor: "#FFFFFF", tagline: "Land of Lincoln" },
  { code: "IN", name: "Indiana", region: "Midwest", accentColor: "#002D62", secondaryColor: "#FFC72C", tagline: "Hoosier State" },
  { code: "IA", name: "Iowa", region: "Midwest", accentColor: "#FFCD00", secondaryColor: "#000000", tagline: "Hawkeye State" },
  { code: "KS", name: "Kansas", region: "Midwest", accentColor: "#0033A0", secondaryColor: "#FBBF24", tagline: "Sunflower State" },
  { code: "KY", name: "Kentucky", region: "South", accentColor: "#003F87", secondaryColor: "#C8102E", tagline: "Bluegrass State" },
  { code: "LA", name: "Louisiana", region: "South", accentColor: "#582C83", secondaryColor: "#FFCD00", tagline: "Pelican State" },
  { code: "ME", name: "Maine", region: "Northeast", accentColor: "#003B5C", secondaryColor: "#FFFFFF", tagline: "Pine Tree State" },
  { code: "MD", name: "Maryland", region: "Northeast", accentColor: "#E03A3E", secondaryColor: "#FFD200", tagline: "Old Line State" },
  { code: "MA", name: "Massachusetts", region: "Northeast", accentColor: "#003DA5", secondaryColor: "#FFFFFF", tagline: "Bay State" },
  { code: "MI", name: "Michigan", region: "Midwest", accentColor: "#00274C", secondaryColor: "#FFCB05", tagline: "Great Lakes State" },
  { code: "MN", name: "Minnesota", region: "Midwest", accentColor: "#7A0019", secondaryColor: "#FFCC33", tagline: "North Star State" },
  { code: "MS", name: "Mississippi", region: "South", accentColor: "#002868", secondaryColor: "#BF0A30", tagline: "Magnolia State" },
  { code: "MO", name: "Missouri", region: "Midwest", accentColor: "#003DA5", secondaryColor: "#C8102E", tagline: "Show-Me State" },
  { code: "MT", name: "Montana", region: "West", accentColor: "#005DAA", secondaryColor: "#FFCD00", tagline: "Big Sky Country" },
  { code: "NE", name: "Nebraska", region: "Midwest", accentColor: "#E41C38", secondaryColor: "#FFFFFF", tagline: "Cornhusker State" },
  { code: "NV", name: "Nevada", region: "West", accentColor: "#003875", secondaryColor: "#A6A6A6", tagline: "Silver State" },
  { code: "NH", name: "New Hampshire", region: "Northeast", accentColor: "#003366", secondaryColor: "#A6A6A6", tagline: "Granite State" },
  { code: "NJ", name: "New Jersey", region: "Northeast", accentColor: "#FFB81C", secondaryColor: "#003DA5", tagline: "Garden State" },
  { code: "NM", name: "New Mexico", region: "West", accentColor: "#BC0031", secondaryColor: "#FFCD00", tagline: "Land of Enchantment" },
  { code: "NY", name: "New York", region: "Northeast", accentColor: "#FF6319", secondaryColor: "#003DA5", tagline: "Empire State" },
  { code: "NC", name: "North Carolina", region: "South", accentColor: "#13294B", secondaryColor: "#7BAFD4", tagline: "Tar Heel State" },
  { code: "ND", name: "North Dakota", region: "Midwest", accentColor: "#009A44", secondaryColor: "#FFCD00", tagline: "Peace Garden State" },
  { code: "OH", name: "Ohio", region: "Midwest", accentColor: "#BB0000", secondaryColor: "#FFFFFF", tagline: "Buckeye State" },
  { code: "OK", name: "Oklahoma", region: "South", accentColor: "#841617", secondaryColor: "#FFFFFF", tagline: "Sooner State" },
  { code: "OR", name: "Oregon", region: "West", accentColor: "#154733", secondaryColor: "#FEE123", tagline: "Beaver State" },
  { code: "PA", name: "Pennsylvania", region: "Northeast", accentColor: "#003DA5", secondaryColor: "#FFD200", tagline: "Keystone State" },
  { code: "RI", name: "Rhode Island", region: "Northeast", accentColor: "#00205C", secondaryColor: "#FFC72C", tagline: "Ocean State" },
  { code: "SC", name: "South Carolina", region: "South", accentColor: "#73000A", secondaryColor: "#FFFFFF", tagline: "Palmetto State" },
  { code: "SD", name: "South Dakota", region: "Midwest", accentColor: "#003594", secondaryColor: "#FFD100", tagline: "Mount Rushmore State" },
  { code: "TN", name: "Tennessee", region: "South", accentColor: "#FF8200", secondaryColor: "#58595B", tagline: "Volunteer State" },
  { code: "TX", name: "Texas", region: "South", accentColor: "#BF0D3E", secondaryColor: "#003DA5", tagline: "Lone Star State" },
  { code: "UT", name: "Utah", region: "West", accentColor: "#CC0000", secondaryColor: "#FFFFFF", tagline: "Beehive State" },
  { code: "VT", name: "Vermont", region: "Northeast", accentColor: "#005A30", secondaryColor: "#FFCD00", tagline: "Green Mountain State" },
  { code: "VA", name: "Virginia", region: "South", accentColor: "#0033A0", secondaryColor: "#FF7F32", tagline: "Old Dominion" },
  { code: "WA", name: "Washington", region: "West", accentColor: "#4B2E83", secondaryColor: "#B7A57A", tagline: "Evergreen State" },
  { code: "WV", name: "West Virginia", region: "South", accentColor: "#002855", secondaryColor: "#EAAA00", tagline: "Mountain State" },
  { code: "WI", name: "Wisconsin", region: "Midwest", accentColor: "#C5050C", secondaryColor: "#FFFFFF", tagline: "Badger State" },
  { code: "WY", name: "Wyoming", region: "West", accentColor: "#553A26", secondaryColor: "#FFC425", tagline: "Equality State" },
];

/* --------------------------- CATEGORIES ---------------------------------- */

const CATEGORIES: Array<{ slug: string; name: string; iconName: string; accentColor: string; sortOrder: number; subs: Array<{ slug: string; name: string; icon?: string }>; }> = [
  { slug: "rv", name: "RVs & Motorhomes", iconName: "rv-truck", accentColor: "#00E89D", sortOrder: 1, subs: [
    { slug: "class_a", name: "Class A Motorhome", icon: "rv-truck" },
    { slug: "class_b", name: "Class B Camper Van", icon: "van-utility" },
    { slug: "class_c", name: "Class C RV", icon: "truck" },
    { slug: "truck_camper", name: "Truck Camper", icon: "truck-outline" },
    { slug: "campervan", name: "Campervan", icon: "van-utility" },
    { slug: "fifth_wheel", name: "Fifth Wheel", icon: "truck-trailer" },
  ]},
  { slug: "motor", name: "Cars, Pickups & SUVs", iconName: "car-side", accentColor: "#EF4444", sortOrder: 2, subs: [
    { slug: "car", name: "Car", icon: "car-side" },
    { slug: "suv", name: "SUV", icon: "car-estate" },
    { slug: "pickup", name: "Pickup Truck", icon: "car-pickup" },
    { slug: "luxury", name: "Luxury", icon: "car-sports" },
    { slug: "convertible", name: "Convertible", icon: "car-convertible" },
  ]},
  { slug: "boat", name: "Boats & Yachts", iconName: "ferry", accentColor: "#38BDF8", sortOrder: 3, subs: [
    { slug: "yacht", name: "Yacht", icon: "ferry" },
    { slug: "sailboat", name: "Sailboat", icon: "sail-boat" },
    { slug: "fishing", name: "Fishing Boat", icon: "fish" },
    { slug: "pontoon", name: "Pontoon", icon: "ferry" },
  ]},
  { slug: "jet_ski", name: "Jet Skis & PWC", iconName: "jet-ski", accentColor: "#06B6D4", sortOrder: 4, subs: [
    { slug: "jet_ski", name: "Jet Ski" }, { slug: "wave_runner", name: "Wave Runner" },
  ]},
  { slug: "snowmobile", name: "Snowmobiles", iconName: "snowflake", accentColor: "#A5F3FC", sortOrder: 5, subs: [
    { slug: "trail", name: "Trail" }, { slug: "mountain", name: "Mountain" }, { slug: "utility", name: "Utility" },
  ]},
  { slug: "jeep", name: "Jeeps & Off-Road", iconName: "car-lifted-pickup", accentColor: "#F97316", sortOrder: 6, subs: [
    { slug: "jeep", name: "Jeep" }, { slug: "atv", name: "ATV" }, { slug: "utv", name: "UTV / Side-by-Side" },
  ]},
  { slug: "equipment", name: "Equipment", iconName: "excavator", accentColor: "#FBBF24", sortOrder: 7, subs: [
    { slug: "excavator", name: "Excavator" }, { slug: "skid_steer", name: "Skid Steer" }, { slug: "lift", name: "Lift" },
  ]},
  { slug: "trailer", name: "Trailers", iconName: "truck-trailer", accentColor: "#8B5CF6", sortOrder: 8, subs: [
    { slug: "utility", name: "Utility Trailer" }, { slug: "enclosed", name: "Enclosed Trailer" }, { slug: "boat_trailer", name: "Boat Trailer" },
  ]},
];

/* -------------------------- ALASKA FLEET (cents) ------------------------- */

// All money values are integer cents.
const ALASKA_FLEET = [
  {
    title: "Denali Explorer", subSlug: "class_a",
    year: 2024, make: "Thor", model: "Palazzo 37.5",
    length: "38 ft", sleeps: 6, fuelType: "Diesel", transmission: "Automatic",
    pricePerDayCents: 24900, mileageIncluded: 100, extraMileRateCents: 35,
    amenities: ["Full Kitchen", "King Bed", "Washer/Dryer", "50A Power", "Generator", "Backup Camera", "Leveling Jacks", "Heated Tanks"],
    specs: [
      { label: "Length", value: "38 ft", icon: "resize-outline" },
      { label: "Sleeps", value: "6", icon: "people-outline" },
      { label: "Fresh Water", value: "100 gal", icon: "water-outline" },
      { label: "Fuel", value: "Diesel", icon: "flash-outline" },
    ],
    iconName: "rv-truck", accentColor: "#00E89D", isFeatured: true,
  },
  {
    title: "Glacier Cruiser", subSlug: "class_c",
    year: 2024, make: "Winnebago", model: "View 24D",
    length: "25 ft", sleeps: 4, fuelType: "Gas", transmission: "Automatic",
    pricePerDayCents: 19900, mileageIncluded: 100, extraMileRateCents: 30,
    amenities: ["Kitchenette", "Queen Bed", "Overhead Bunk", "30A Power", "Generator", "Awning", "Heated Tanks", "Bluetooth Stereo"],
    specs: [
      { label: "Length", value: "25 ft", icon: "resize-outline" },
      { label: "Sleeps", value: "4", icon: "people-outline" },
      { label: "Fresh Water", value: "44 gal", icon: "water-outline" },
      { label: "Fuel", value: "Gas", icon: "flash-outline" },
    ],
    iconName: "truck", accentColor: "#38BDF8", isFeatured: true,
  },
  {
    title: "Tundra Scout", subSlug: "truck_camper",
    year: 2024, make: "Lance", model: "1172",
    length: "11 ft", sleeps: 2, fuelType: "Gas", transmission: "Automatic",
    pricePerDayCents: 16900, mileageIncluded: 150, extraMileRateCents: 25,
    amenities: ["Compact Kitchen", "Queen Bed", "Furnace", "Solar Panel", "Awning", "Outdoor Shower", "4WD Truck", "Bear Spray Kit"],
    specs: [
      { label: "Length", value: "11 ft", icon: "resize-outline" },
      { label: "Sleeps", value: "2", icon: "people-outline" },
      { label: "Fresh Water", value: "30 gal", icon: "water-outline" },
      { label: "Fuel", value: "Gas", icon: "flash-outline" },
    ],
    iconName: "truck-outline", accentColor: "#8B5CF6", isFeatured: false,
  },
  {
    title: "Aurora Van", subSlug: "campervan",
    year: 2024, make: "Storyteller", model: "Mode LT",
    length: "19 ft", sleeps: 2, fuelType: "Gas", transmission: "Automatic",
    pricePerDayCents: 14900, mileageIncluded: 150, extraMileRateCents: 20,
    amenities: ["Mini Kitchen", "Convertible Bed", "Roof Fan", "Solar Panel", "USB Ports", "Swivel Seats", "Pop-top Roof", "Camp Chairs"],
    specs: [
      { label: "Length", value: "19 ft", icon: "resize-outline" },
      { label: "Sleeps", value: "2", icon: "people-outline" },
      { label: "Fresh Water", value: "21 gal", icon: "water-outline" },
      { label: "Fuel", value: "Gas", icon: "flash-outline" },
    ],
    iconName: "van-utility", accentColor: "#F472B6", isFeatured: false,
  },
];

/* ----------------------- EMAIL TEMPLATES --------------------------------- */

const EMAIL_TEMPLATES: Array<{
  slug: string;
  name: string;
  subject: string;
  bodyHtml: string;
  variables: string[];
}> = [
  { slug: "account_verify", name: "Verify your PickRV account", subject: "Verify your email — PickRV.com", bodyHtml: "<p>Hi {{firstName}},</p><p>Click <a href=\"{{verifyUrl}}\">here</a> to verify your PickRV account.</p>", variables: ["firstName", "verifyUrl"] },
  { slug: "booking_pending", name: "Booking received (pending)", subject: "We received your booking — PickRV.com", bodyHtml: "<p>Hi {{firstName}},</p><p>Your booking <strong>{{confirmationCode}}</strong> for {{listingTitle}} is being processed.</p>", variables: ["firstName", "confirmationCode", "listingTitle"] },
  { slug: "booking_confirmed", name: "Booking confirmed", subject: "Your trip is confirmed — PickRV.com", bodyHtml: "<p>Hi {{firstName}},</p><p>Your booking <strong>{{confirmationCode}}</strong> is confirmed for {{startDate}} — {{endDate}}.</p>", variables: ["firstName", "confirmationCode", "startDate", "endDate"] },
  { slug: "payment_receipt", name: "Payment receipt", subject: "Receipt for booking {{confirmationCode}}", bodyHtml: "<p>Hi {{firstName}},</p><p>We charged {{totalFormatted}} for your booking. Your receipt: <a href=\"{{receiptUrl}}\">view</a>.</p>", variables: ["firstName", "confirmationCode", "totalFormatted", "receiptUrl"] },
  { slug: "trip_starts_tomorrow", name: "Trip starts tomorrow", subject: "Your PickRV trip starts tomorrow", bodyHtml: "<p>Hi {{firstName}},</p><p>Your trip in {{listingTitle}} starts tomorrow. Pickup: {{pickupLocation}}.</p>", variables: ["firstName", "listingTitle", "pickupLocation"] },
  { slug: "trip_completed_review_request", name: "Review request after trip", subject: "How was your PickRV trip?", bodyHtml: "<p>Hi {{firstName}},</p><p>Tell us how {{listingTitle}} treated you: <a href=\"{{reviewUrl}}\">leave a review</a>.</p>", variables: ["firstName", "listingTitle", "reviewUrl"] },
  { slug: "vendor_application_received", name: "Vendor application received", subject: "We received your vendor application — PickRV.com", bodyHtml: "<p>Hi {{firstName}},</p><p>Your vendor application is in review. We'll be in touch within 2 business days.</p>", variables: ["firstName"] },
  { slug: "vendor_approved", name: "Vendor approved", subject: "Welcome to PickRV — you're approved!", bodyHtml: "<p>Hi {{firstName}},</p><p>Your vendor account is approved. List your first vehicle: <a href=\"{{dashboardUrl}}\">go to dashboard</a>.</p>", variables: ["firstName", "dashboardUrl"] },
  { slug: "vendor_kyc_required", name: "Vendor KYC required", subject: "Action required: complete Stripe verification — PickRV.com", bodyHtml: "<p>Hi {{firstName}},</p><p>To start receiving payouts you need to finish identity verification with Stripe. <a href=\"{{onboardingUrl}}\">Complete onboarding</a>.</p>", variables: ["firstName", "onboardingUrl"] },
  { slug: "vendor_payout_sent", name: "Vendor payout sent", subject: "Payout sent — PickRV.com", bodyHtml: "<p>Hi {{firstName}},</p><p>A payout of <strong>{{amountFormatted}}</strong> has been sent to your bank account. Expected arrival: {{arrivalDate}}.</p>", variables: ["firstName", "amountFormatted", "arrivalDate"] },
  { slug: "vendor_payout_failed", name: "Vendor payout failed", subject: "Payout failed — action needed", bodyHtml: "<p>Hi {{firstName}},</p><p>Your payout of <strong>{{amountFormatted}}</strong> failed: {{failureReason}}. Please update your bank details in Stripe.</p>", variables: ["firstName", "amountFormatted", "failureReason"] },
  { slug: "refund_issued", name: "Refund issued", subject: "Refund issued — PickRV.com", bodyHtml: "<p>Hi {{firstName}},</p><p>A refund of <strong>{{amountFormatted}}</strong> for booking {{confirmationCode}} has been issued. Funds typically appear within 5–10 business days.</p>", variables: ["firstName", "amountFormatted", "confirmationCode"] },
  { slug: "dispute_opened", name: "Dispute opened", subject: "Chargeback dispute opened — action required", bodyHtml: "<p>Hi {{firstName}},</p><p>A customer disputed a charge for booking {{confirmationCode}} (<strong>{{amountFormatted}}</strong>, reason: {{reason}}). Please respond with evidence by {{evidenceDueBy}}.</p>", variables: ["firstName", "confirmationCode", "amountFormatted", "reason", "evidenceDueBy"] },
];

/* ----------------------------- SEED -------------------------------------- */

async function main() {
  console.log("[seed] starting…");

  // Production safety: refuse to seed default credentials in prod
  const isProd = process.env.NODE_ENV === "production";
  const adminEmailEnv = process.env.PICKRV_SUPERADMIN_EMAIL;
  const adminPasswordEnv = process.env.PICKRV_SUPERADMIN_PASSWORD;
  if (isProd && (!adminEmailEnv || !adminPasswordEnv)) {
    throw new Error(
      "[seed] Refusing to seed default super-admin credentials in production. " +
        "Set PICKRV_SUPERADMIN_EMAIL and PICKRV_SUPERADMIN_PASSWORD env vars first.",
    );
  }
  const adminEmail = (adminEmailEnv ?? "admin@pickrv.com").toLowerCase();
  const adminPassword = adminPasswordEnv ?? "ChangeMe!2026";

  // Ensure pgcrypto extension
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

  // ----- States
  for (const s of STATES) {
    const slug = s.name.toLowerCase().replace(/\s+/g, "-");
    await db
      .insert(states)
      .values({
        code: s.code,
        name: s.name,
        slug,
        region: s.region,
        accentColor: s.accentColor,
        secondaryColor: s.secondaryColor,
        tagline: s.tagline,
        isActive: true,
      })
      .onConflictDoNothing({ target: states.code });
  }
  console.log(`[seed] states: upserted ${STATES.length}`);

  // ----- Categories + subcategories
  const catIdsBySlug = new Map<string, string>();
  for (const c of CATEGORIES) {
    const existing = await db
      .select()
      .from(vehicleCategories)
      .where(eq(vehicleCategories.slug, c.slug))
      .limit(1);
    let id: string;
    if (existing.length > 0) {
      id = existing[0].id;
      await db
        .update(vehicleCategories)
        .set({ name: c.name, iconName: c.iconName, accentColor: c.accentColor, sortOrder: c.sortOrder, isActive: true })
        .where(eq(vehicleCategories.id, id));
    } else {
      const [row] = await db
        .insert(vehicleCategories)
        .values({ slug: c.slug, name: c.name, iconName: c.iconName, accentColor: c.accentColor, sortOrder: c.sortOrder })
        .returning();
      id = row.id;
    }
    catIdsBySlug.set(c.slug, id);

    for (let i = 0; i < c.subs.length; i++) {
      const sub = c.subs[i];
      await db
        .insert(vehicleSubcategories)
        .values({ categoryId: id, slug: sub.slug, name: sub.name, iconName: sub.icon ?? null, sortOrder: i })
        .onConflictDoNothing();
    }
  }
  console.log(`[seed] categories: ${catIdsBySlug.size}`);

  // ----- Super-admin user
  const existingAdmin = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  if (existingAdmin.length === 0) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await db.insert(users).values({
      email: adminEmail,
      passwordHash: hash,
      role: "superadmin",
      fullName: "PickRV Super Admin",
      onboardingCompleted: true,
    });
    console.log(`[seed] superadmin: created ${adminEmail}`);
  } else {
    console.log(`[seed] superadmin: already exists (${adminEmail})`);
  }

  // ----- System vendor: PickRV Alaska Fleet
  const sysVendorEmail = "fleet+ak@pickrv.com";
  const sysVendorPassword =
    process.env.PICKRV_SYSTEM_VENDOR_PASSWORD ??
    (isProd
      ? (() => {
          throw new Error("[seed] PICKRV_SYSTEM_VENDOR_PASSWORD required in production");
        })()
      : "SystemVendor!2026");

  let sysVendorUserId: string;
  const existingSysUser = await db.select().from(users).where(eq(users.email, sysVendorEmail)).limit(1);
  if (existingSysUser.length === 0) {
    const hash = await bcrypt.hash(sysVendorPassword, 10);
    const [row] = await db
      .insert(users)
      .values({
        email: sysVendorEmail,
        passwordHash: hash,
        role: "vendor",
        fullName: "PickRV Alaska Fleet",
        onboardingCompleted: true,
      })
      .returning();
    sysVendorUserId = row.id;
  } else {
    sysVendorUserId = existingSysUser[0].id;
  }

  let sysVendorId: string;
  const existingVendor = await db.select().from(vendors).where(eq(vendors.userId, sysVendorUserId)).limit(1);
  if (existingVendor.length === 0) {
    const [row] = await db
      .insert(vendors)
      .values({
        userId: sysVendorUserId,
        businessName: "PickRV Alaska Fleet",
        slug: "pickrv-alaska-fleet",
        legalName: "PickRV Inc.",
        description: "Official PickRV Alaska fleet — paved-road RVs perfect for Denali, Kenai and the Aurora.",
        contactEmail: sysVendorEmail,
        city: "Anchorage",
        stateCode: "AK",
        country: "US",
        status: "approved",
        isSystemVendor: true,
      })
      .returning();
    sysVendorId = row.id;
  } else {
    sysVendorId = existingVendor[0].id;
  }
  console.log(`[seed] system vendor (AK): ${sysVendorId}`);

  // ----- Alaska RV listings (cents)
  const rvCategoryId = catIdsBySlug.get("rv")!;
  const subRows = await db.select().from(vehicleSubcategories).where(eq(vehicleSubcategories.categoryId, rvCategoryId));
  const subBySlug = new Map(subRows.map((r) => [r.slug, r.id]));

  for (const v of ALASKA_FLEET) {
    const slug = v.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await db
      .insert(listings)
      .values({
        vendorId: sysVendorId,
        stateCode: "AK",
        categoryId: rvCategoryId,
        subcategoryId: subBySlug.get(v.subSlug) ?? null,
        title: v.title,
        slug,
        description: `${v.year} ${v.make} ${v.model} — Alaska-ready RV from PickRV.`,
        year: v.year,
        make: v.make,
        model: v.model,
        length: v.length,
        sleeps: v.sleeps,
        fuelType: v.fuelType,
        transmission: v.transmission,
        pricePerDay: v.pricePerDayCents,
        mileageIncluded: v.mileageIncluded,
        extraMileRate: v.extraMileRateCents,
        pickupCity: "Anchorage, AK",
        amenities: v.amenities,
        specs: v.specs,
        iconName: v.iconName,
        accentColor: v.accentColor,
        status: "active",
        isFeatured: v.isFeatured,
      })
      .onConflictDoNothing({ target: [listings.vendorId, listings.slug] });
  }
  console.log(`[seed] AK listings: ${ALASKA_FLEET.length}`);

  await db.execute(
    sql`UPDATE states SET listings_count = (SELECT count(*)::int FROM listings WHERE state_code = states.code AND status = 'active')`,
  );

  // ----- Email templates
  for (const t of EMAIL_TEMPLATES) {
    await db
      .insert(emailTemplates)
      .values({
        slug: t.slug,
        name: t.name,
        subject: t.subject,
        bodyHtml: t.bodyHtml,
        variables: t.variables,
        locale: "en-US",
        version: 1,
        isActive: true,
      })
      .onConflictDoNothing({ target: emailTemplates.slug });
  }
  console.log(`[seed] email templates: upserted ${EMAIL_TEMPLATES.length}`);

  // ----- Platform settings (singleton row)
  await db
    .insert(platformSettings)
    .values({
      id: "default",
      defaultCommissionBps: 1500,
      defaultServiceFeeBps: 1200,
      payoutSchedule: "weekly",
      currentTosVersion: "2026-05-01",
      currentPrivacyVersion: "2026-05-01",
      currentVendorAgreementVersion: "2026-05-01",
      supportEmail: "support@pickrv.com",
      legalEmail: "legal@pickrv.com",
      brandUrl: "https://pickrv.com",
    })
    .onConflictDoNothing({ target: platformSettings.id });
  console.log("[seed] platform_settings: ensured");

  console.log("[seed] done");
}

main()
  .then(() => pool.end())
  .catch((err) => {
    console.error("[seed] FAILED", err);
    pool.end();
    process.exit(1);
  });
