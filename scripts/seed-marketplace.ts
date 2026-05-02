/**
 * Marketplace seed extension — adds listings/media/reviews across multiple
 * states & categories so the customer marketplace UI has real content to
 * browse. Idempotent (safe to re-run).
 *
 * Run: tsx scripts/seed-marketplace.ts
 */
import "dotenv/config";
import { eq, sql, and } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, pool } from "../server/db";
import {
  bookings,
  listingMedia,
  listings,
  reviews,
  states,
  users,
  vehicleCategories,
  vendors,
} from "../shared/schema";

type ListingSeed = {
  state: string;
  category: string;
  title: string;
  year: number;
  make: string;
  model: string;
  pricePerDayCents: number;
  cleaningFeeCents?: number;
  securityDepositCents?: number;
  pickupCity: string;
  description: string;
  amenities: string[];
  specs: Array<{ label: string; value: string; icon: string }>;
  sleeps?: number;
  seats?: number;
  length?: string;
  fuelType?: string;
  transmission?: string;
  iconName: string;
  accentColor: string;
  isFeatured?: boolean;
  rating: number;
  reviewCount: number;
  images: string[];
};

const VENDOR_SEEDS: Array<{
  email: string;
  businessName: string;
  slug: string;
  city: string;
  stateCode: string;
  description: string;
}> = [
  { email: "fleet+ca@pickrv.com", businessName: "Pacific Coast Rentals", slug: "pacific-coast-rentals", city: "San Diego", stateCode: "CA", description: "Coastal cars, vans and surf-ready trucks across California." },
  { email: "fleet+fl@pickrv.com", businessName: "Sunshine Marine & Auto", slug: "sunshine-marine-auto", city: "Miami", stateCode: "FL", description: "Boats, jet skis and convertibles for the Florida coast." },
  { email: "fleet+co@pickrv.com", businessName: "Rocky Mountain Outfitters", slug: "rocky-mountain-outfitters", city: "Denver", stateCode: "CO", description: "4x4s, jeeps, snowmobiles and overland rigs for the Rockies." },
  { email: "fleet+tx@pickrv.com", businessName: "Lone Star Equipment Co", slug: "lone-star-equipment-co", city: "Austin", stateCode: "TX", description: "Pickups, trailers and heavy equipment across Texas." },
  { email: "fleet+ny@pickrv.com", businessName: "Empire Auto Concierge", slug: "empire-auto-concierge", city: "New York", stateCode: "NY", description: "Premium cars and weekend RVs from NYC to the Hamptons." },
  { email: "fleet+az@pickrv.com", businessName: "Sonoran Adventure Co", slug: "sonoran-adventure-co", city: "Phoenix", stateCode: "AZ", description: "ATVs, jeeps and overland trucks for desert exploration." },
];

const LISTING_SEEDS: ListingSeed[] = [
  // California — Pacific Coast Rentals
  { state: "CA", category: "rv", title: "Coastal Cruiser 24", year: 2024, make: "Winnebago", model: "Solis 59P", pricePerDayCents: 22900, cleaningFeeCents: 9900, securityDepositCents: 50000, pickupCity: "San Diego, CA", description: "Pop-top campervan perfect for the PCH. Solar, indoor shower, sleeps 4.", amenities: ["Pop-top Roof", "Solar Panel", "Indoor Shower", "Mini Kitchen", "Heater", "Bluetooth Stereo"], specs: [ { label: "Length", value: "24 ft", icon: "resize-outline" }, { label: "Sleeps", value: "4", icon: "people-outline" }, { label: "MPG", value: "18", icon: "speedometer-outline" } ], sleeps: 4, length: "24 ft", fuelType: "Gas", transmission: "Automatic", iconName: "rv", accentColor: "#00E89D", isFeatured: true, rating: 4.9, reviewCount: 18, images: ["https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?auto=format&fit=crop&w=1600&q=80", "https://images.unsplash.com/photo-1533873984035-25970ab07461?auto=format&fit=crop&w=1600&q=80", "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80"] },
  { state: "CA", category: "motor", title: "Tesla Model Y Long Range", year: 2024, make: "Tesla", model: "Model Y", pricePerDayCents: 14900, cleaningFeeCents: 4500, securityDepositCents: 30000, pickupCity: "Los Angeles, CA", description: "Quick, quiet, and packed with autopilot. Includes 250 free miles per day.", amenities: ["Autopilot", "Glass Roof", "Premium Audio", "Heated Seats", "Supercharger Access"], specs: [ { label: "Range", value: "330 mi", icon: "battery-charging-outline" }, { label: "Seats", value: "5", icon: "people-outline" }, { label: "0-60", value: "4.8s", icon: "flash-outline" } ], seats: 5, fuelType: "Electric", transmission: "Automatic", iconName: "car-sport", accentColor: "#EF4444", isFeatured: true, rating: 4.8, reviewCount: 42, images: ["https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1600&q=80", "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1600&q=80"] },
  { state: "CA", category: "boat", title: "Newport Sea Ray Sundancer", year: 2023, make: "Sea Ray", model: "Sundancer 320", pricePerDayCents: 89900, cleaningFeeCents: 24900, securityDepositCents: 200000, pickupCity: "Newport Beach, CA", description: "Luxury cabin cruiser for day trips to Catalina. Captain optional (+$350/day).", amenities: ["Cabin", "Galley", "Sunpad", "Bluetooth Stereo", "Cooler", "Water Toys"], specs: [ { label: "Length", value: "32 ft", icon: "resize-outline" }, { label: "Capacity", value: "10", icon: "people-outline" }, { label: "Engines", value: "2x 350HP", icon: "flash-outline" } ], seats: 10, length: "32 ft", iconName: "boat", accentColor: "#38BDF8", isFeatured: false, rating: 4.7, reviewCount: 11, images: ["https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?auto=format&fit=crop&w=1600&q=80", "https://images.unsplash.com/photo-1605281317010-fe5ffe798166?auto=format&fit=crop&w=1600&q=80"] },

  // Florida — Sunshine Marine & Auto
  { state: "FL", category: "boat", title: "Miami Yamaha 242X", year: 2023, make: "Yamaha", model: "242X E-Series", pricePerDayCents: 79900, cleaningFeeCents: 14900, securityDepositCents: 150000, pickupCity: "Miami, FL", description: "Wakeboard tower, premium audio and a stand-up bow lounge. Day-tripper perfection.", amenities: ["Wakeboard Tower", "Bimini Top", "Premium Audio", "Fridge", "Bluetooth", "Snorkel Kit"], specs: [ { label: "Length", value: "24 ft", icon: "resize-outline" }, { label: "Capacity", value: "12", icon: "people-outline" }, { label: "Top Speed", value: "55 mph", icon: "speedometer-outline" } ], seats: 12, length: "24 ft", iconName: "boat", accentColor: "#38BDF8", isFeatured: true, rating: 4.9, reviewCount: 27, images: ["https://images.unsplash.com/photo-1520637836862-4d197d17c83a?auto=format&fit=crop&w=1600&q=80", "https://images.unsplash.com/photo-1502209524164-acea936639a2?auto=format&fit=crop&w=1600&q=80"] },
  { state: "FL", category: "jet_ski", title: "Sea-Doo GTI 170 (Pair)", year: 2024, make: "Sea-Doo", model: "GTI SE 170", pricePerDayCents: 34900, cleaningFeeCents: 4900, securityDepositCents: 80000, pickupCity: "Key West, FL", description: "Two matched Sea-Doos with iBR braking, on-trailer delivery available.", amenities: ["iBR Braking", "Audio System", "Storage", "Helmets Included", "Dry Bag"], specs: [ { label: "HP", value: "170", icon: "flash-outline" }, { label: "Capacity", value: "3", icon: "people-outline" }, { label: "Top Speed", value: "55 mph", icon: "speedometer-outline" } ], seats: 3, iconName: "water", accentColor: "#06B6D4", rating: 4.8, reviewCount: 16, images: ["https://images.unsplash.com/photo-1502933691298-84fc14542831?auto=format&fit=crop&w=1600&q=80"] },
  { state: "FL", category: "motor", title: "Jeep Wrangler Rubicon", year: 2024, make: "Jeep", model: "Wrangler Rubicon", pricePerDayCents: 17900, cleaningFeeCents: 5900, securityDepositCents: 50000, pickupCity: "Miami, FL", description: "Hard top, soft top, beach-ready. Removable doors on request.", amenities: ["Removable Doors", "4WD", "Bluetooth", "Beach Pass", "Cooler", "USB Ports"], specs: [ { label: "Drive", value: "4WD", icon: "car-outline" }, { label: "Seats", value: "4", icon: "people-outline" }, { label: "Trans", value: "Auto", icon: "settings-outline" } ], seats: 4, fuelType: "Gas", transmission: "Automatic", iconName: "car-sport", accentColor: "#F97316", rating: 4.7, reviewCount: 21, images: ["https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1600&q=80"] },

  // Colorado — Rocky Mountain Outfitters
  { state: "CO", category: "snowmobile", title: "Polaris 850 RMK Khaos", year: 2024, make: "Polaris", model: "850 RMK Khaos 155", pricePerDayCents: 32900, cleaningFeeCents: 4900, securityDepositCents: 100000, pickupCity: "Vail, CO", description: "Backcountry-ready mountain sled. Helmet, goggles and avalanche kit included.", amenities: ["Heated Grips", "GPS", "Avalanche Kit", "Helmet & Goggles", "Trailer Available"], specs: [ { label: "HP", value: "165", icon: "flash-outline" }, { label: "Track", value: "155\"", icon: "resize-outline" }, { label: "Capacity", value: "1", icon: "people-outline" } ], iconName: "snow", accentColor: "#A5F3FC", isFeatured: true, rating: 4.9, reviewCount: 14, images: ["https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?auto=format&fit=crop&w=1600&q=80", "https://images.unsplash.com/photo-1491466424936-e304919aada7?auto=format&fit=crop&w=1600&q=80"] },
  { state: "CO", category: "jeep", title: "Land Rover Defender 110", year: 2023, make: "Land Rover", model: "Defender 110", pricePerDayCents: 32900, cleaningFeeCents: 9900, securityDepositCents: 120000, pickupCity: "Aspen, CO", description: "Overland-spec Defender with rooftop tent, fridge and recovery gear.", amenities: ["Roof Tent", "Fridge", "Winch", "Recovery Boards", "Air Compressor", "Snow Chains"], specs: [ { label: "Drive", value: "AWD", icon: "car-outline" }, { label: "Sleeps", value: "2", icon: "people-outline" }, { label: "Range", value: "350 mi", icon: "speedometer-outline" } ], seats: 5, sleeps: 2, fuelType: "Gas", transmission: "Automatic", iconName: "car-sport", accentColor: "#F97316", isFeatured: true, rating: 4.8, reviewCount: 19, images: ["https://images.unsplash.com/photo-1612825173281-9a193378527e?auto=format&fit=crop&w=1600&q=80"] },
  { state: "CO", category: "rv", title: "Ascent 4x4 Adventure Van", year: 2024, make: "Storyteller", model: "Mode 4x4", pricePerDayCents: 27900, cleaningFeeCents: 9900, securityDepositCents: 75000, pickupCity: "Denver, CO", description: "4x4 Mercedes Sprinter, lithium power, indoor shower, ski rack.", amenities: ["4x4", "Indoor Shower", "Lithium Power", "Ski Rack", "Heater", "Solar"], specs: [ { label: "Length", value: "20 ft", icon: "resize-outline" }, { label: "Sleeps", value: "2", icon: "people-outline" }, { label: "Drive", value: "4WD", icon: "car-outline" } ], sleeps: 2, length: "20 ft", fuelType: "Diesel", transmission: "Automatic", iconName: "rv", accentColor: "#00E89D", rating: 4.9, reviewCount: 9, images: ["https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1600&q=80"] },

  // Texas — Lone Star Equipment Co
  { state: "TX", category: "motor", title: "Ford F-150 Raptor", year: 2024, make: "Ford", model: "F-150 Raptor", pricePerDayCents: 24900, cleaningFeeCents: 7900, securityDepositCents: 80000, pickupCity: "Austin, TX", description: "Off-road ready Raptor with bed cover and 5th wheel hitch.", amenities: ["Bed Cover", "Fifth Wheel Hitch", "Bluetooth", "4WD", "Trailer Brake Controller"], specs: [ { label: "Drive", value: "4WD", icon: "car-outline" }, { label: "Seats", value: "5", icon: "people-outline" }, { label: "Tow", value: "8200 lb", icon: "barbell-outline" } ], seats: 5, fuelType: "Gas", transmission: "Automatic", iconName: "car", accentColor: "#EF4444", rating: 4.8, reviewCount: 31, images: ["https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=1600&q=80"] },
  { state: "TX", category: "trailer", title: "20ft Cargo Trailer", year: 2023, make: "PJ", model: "C5-20", pricePerDayCents: 7900, cleaningFeeCents: 2900, securityDepositCents: 40000, pickupCity: "Houston, TX", description: "Enclosed 20ft cargo trailer. Drop-down rear ramp, electric brakes, side door.", amenities: ["Electric Brakes", "Drop Ramp", "Side Door", "Interior Lights", "E-Track"], specs: [ { label: "Length", value: "20 ft", icon: "resize-outline" }, { label: "GVWR", value: "9990 lb", icon: "barbell-outline" }, { label: "Hitch", value: "2-5/16\"", icon: "link-outline" } ], length: "20 ft", iconName: "cube", accentColor: "#8B5CF6", rating: 4.6, reviewCount: 8, images: ["https://images.unsplash.com/photo-1515779122185-2390ccdf060b?auto=format&fit=crop&w=1600&q=80"] },

  // New York — Empire Auto Concierge
  { state: "NY", category: "motor", title: "Porsche 911 Carrera", year: 2024, make: "Porsche", model: "911 Carrera", pricePerDayCents: 79900, cleaningFeeCents: 14900, securityDepositCents: 250000, pickupCity: "New York, NY", description: "PDK 911 Carrera with sports exhaust. Premium concierge delivery to Manhattan or Hamptons.", amenities: ["Sport Exhaust", "Premium Audio", "Heated Seats", "Concierge Delivery", "Pre-Filled Fuel"], specs: [ { label: "HP", value: "379", icon: "flash-outline" }, { label: "Seats", value: "4", icon: "people-outline" }, { label: "Trans", value: "PDK", icon: "settings-outline" } ], seats: 4, fuelType: "Gas", transmission: "Automatic", iconName: "car-sport", accentColor: "#EF4444", isFeatured: true, rating: 5.0, reviewCount: 12, images: ["https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=80", "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1600&q=80"] },
  { state: "NY", category: "rv", title: "Hamptons Weekender RV", year: 2023, make: "Coachmen", model: "Beyond 22D", pricePerDayCents: 26900, cleaningFeeCents: 12900, securityDepositCents: 100000, pickupCity: "Brooklyn, NY", description: "Class B campervan, perfect for weekend getaways to upstate or the beach.", amenities: ["Wet Bath", "AC", "Solar", "Generator", "Awning", "Bike Rack"], specs: [ { label: "Length", value: "22 ft", icon: "resize-outline" }, { label: "Sleeps", value: "2", icon: "people-outline" }, { label: "MPG", value: "16", icon: "speedometer-outline" } ], sleeps: 2, length: "22 ft", fuelType: "Gas", transmission: "Automatic", iconName: "rv", accentColor: "#00E89D", rating: 4.7, reviewCount: 14, images: ["https://images.unsplash.com/photo-1517846693594-ab64a2efeb04?auto=format&fit=crop&w=1600&q=80"] },

  // Arizona — Sonoran Adventure Co
  { state: "AZ", category: "jeep", title: "Polaris RZR Pro XP 4", year: 2024, make: "Polaris", model: "RZR Pro XP 4", pricePerDayCents: 39900, cleaningFeeCents: 7900, securityDepositCents: 100000, pickupCity: "Sedona, AZ", description: "4-seat side-by-side with full cage and harnesses. Trail map app included.", amenities: ["Full Cage", "Harnesses", "Helmets", "Bluetooth", "Cooler", "Trail App"], specs: [ { label: "HP", value: "181", icon: "flash-outline" }, { label: "Seats", value: "4", icon: "people-outline" }, { label: "Drive", value: "4WD", icon: "car-outline" } ], seats: 4, iconName: "car-sport", accentColor: "#F97316", isFeatured: true, rating: 4.9, reviewCount: 22, images: ["https://images.unsplash.com/photo-1567863627181-6677e5ee5fdc?auto=format&fit=crop&w=1600&q=80"] },
  { state: "AZ", category: "equipment", title: "Bobcat S70 Mini Skid Steer", year: 2023, make: "Bobcat", model: "S70", pricePerDayCents: 32900, cleaningFeeCents: 4900, securityDepositCents: 100000, pickupCity: "Phoenix, AZ", description: "Compact skid steer for landscaping & light demo. Comes with bucket attachment.", amenities: ["Bucket Attachment", "Trailer Available", "Operator Manual", "Roll Cage"], specs: [ { label: "HP", value: "23.5", icon: "flash-outline" }, { label: "Op Weight", value: "2795 lb", icon: "barbell-outline" }, { label: "Lift", value: "700 lb", icon: "trending-up-outline" } ], iconName: "construct", accentColor: "#FBBF24", rating: 4.6, reviewCount: 6, images: ["https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=1600&q=80"] },
];

const SAMPLE_REVIEWS: Array<{ rating: number; title?: string; body?: string; author: string }> = [
  { rating: 5, title: "Trip of a lifetime", body: "Pickup was smooth and the vehicle was spotless. Vendor texted me directions before we arrived. Would 100% rent again.", author: "Marcus" },
  { rating: 5, title: "Better than expected", body: "We were nervous about renting but everything was professional from start to finish. Highly recommend.", author: "Priya" },
  { rating: 4, title: "Great experience overall", body: "Tiny scratch on the bumper that the vendor pointed out before pickup, otherwise perfect. Fast checkout.", author: "Devon" },
  { rating: 5, title: "Will be back", body: "Honestly the smoothest rental experience I've had on any platform. The vendor over-delivered.", author: "Lina" },
];

async function ensureVendor(seed: typeof VENDOR_SEEDS[number]): Promise<string> {
  const existingUser = await db.select().from(users).where(eq(users.email, seed.email)).limit(1);
  let userId: string;
  if (existingUser.length === 0) {
    const hash = await bcrypt.hash(process.env.PICKRV_DEMO_VENDOR_PASSWORD ?? "DemoVendor!2026", 10);
    const [u] = await db.insert(users).values({ email: seed.email, passwordHash: hash, role: "vendor", fullName: seed.businessName, onboardingCompleted: true }).returning();
    userId = u.id;
  } else {
    userId = existingUser[0].id;
  }
  const existingVendor = await db.select().from(vendors).where(eq(vendors.userId, userId)).limit(1);
  if (existingVendor.length === 0) {
    const [v] = await db.insert(vendors).values({
      userId,
      businessName: seed.businessName,
      slug: seed.slug,
      legalName: seed.businessName,
      description: seed.description,
      contactEmail: seed.email,
      city: seed.city,
      stateCode: seed.stateCode,
      country: "US",
      status: "approved",
      isSystemVendor: true,
    }).returning();
    return v.id;
  }
  return existingVendor[0].id;
}

async function ensureCustomer(): Promise<string> {
  const email = "demo-customer@pickrv.com";
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) return existing[0].id;
  const hash = await bcrypt.hash(process.env.PICKRV_DEMO_CUSTOMER_PASSWORD ?? "DemoCustomer!2026", 10);
  const [u] = await db.insert(users).values({
    email,
    passwordHash: hash,
    role: "customer",
    fullName: "Sam Reviewer",
    onboardingCompleted: true,
    travelStyle: "adventure",
  }).returning();
  return u.id;
}

async function main() {
  console.log("[seed-marketplace] starting…");

  const vendorIdsByState = new Map<string, string>();
  for (const v of VENDOR_SEEDS) {
    const id = await ensureVendor(v);
    vendorIdsByState.set(v.stateCode, id);
    console.log(`[seed-marketplace] vendor ${v.businessName} → ${id}`);
  }

  const reviewerId = await ensureCustomer();

  const categoryRows = await db.select().from(vehicleCategories);
  const categoryIdBySlug = new Map(categoryRows.map((c) => [c.slug, c.id]));

  let createdCount = 0;
  for (const seed of LISTING_SEEDS) {
    const vendorId = vendorIdsByState.get(seed.state);
    const categoryId = categoryIdBySlug.get(seed.category);
    if (!vendorId || !categoryId) continue;

    const slug = seed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    let listingId: string;
    const existing = await db
      .select()
      .from(listings)
      .where(and(eq(listings.vendorId, vendorId), eq(listings.slug, slug)))
      .limit(1);
    if (existing.length > 0) {
      listingId = existing[0].id;
      // Re-sync mutable fields each run
      await db
        .update(listings)
        .set({
          title: seed.title,
          description: seed.description,
          year: seed.year,
          make: seed.make,
          model: seed.model,
          pricePerDay: seed.pricePerDayCents,
          cleaningFee: seed.cleaningFeeCents ?? 0,
          securityDeposit: seed.securityDepositCents ?? 0,
          pickupCity: seed.pickupCity,
          amenities: seed.amenities,
          specs: seed.specs,
          sleeps: seed.sleeps ?? null,
          seats: seed.seats ?? null,
          length: seed.length ?? null,
          fuelType: seed.fuelType ?? null,
          transmission: seed.transmission ?? null,
          iconName: seed.iconName,
          accentColor: seed.accentColor,
          isFeatured: !!seed.isFeatured,
          rating: String(seed.rating),
          reviewCount: seed.reviewCount,
          status: "active",
        })
        .where(eq(listings.id, listingId));
    } else {
      const [created] = await db
        .insert(listings)
        .values({
          vendorId,
          stateCode: seed.state,
          categoryId,
          title: seed.title,
          slug,
          description: seed.description,
          year: seed.year,
          make: seed.make,
          model: seed.model,
          pricePerDay: seed.pricePerDayCents,
          cleaningFee: seed.cleaningFeeCents ?? 0,
          securityDeposit: seed.securityDepositCents ?? 0,
          pickupCity: seed.pickupCity,
          amenities: seed.amenities,
          specs: seed.specs,
          sleeps: seed.sleeps ?? null,
          seats: seed.seats ?? null,
          length: seed.length ?? null,
          fuelType: seed.fuelType ?? null,
          transmission: seed.transmission ?? null,
          iconName: seed.iconName,
          accentColor: seed.accentColor,
          isFeatured: !!seed.isFeatured,
          rating: String(seed.rating),
          reviewCount: seed.reviewCount,
          status: "active",
        })
        .returning();
      listingId = created.id;
      createdCount++;
    }

    // Media — rebuild each run for idempotency on URL changes
    await db.delete(listingMedia).where(eq(listingMedia.listingId, listingId));
    for (let i = 0; i < seed.images.length; i++) {
      await db.insert(listingMedia).values({
        listingId,
        url: seed.images[i],
        type: "image",
        sortOrder: i,
        isCover: i === 0,
      });
    }

    // Sample reviews — only seed once. Stored without bookings to avoid FK
    // pressure (set bookingId to a synthetic UUID is not allowed; we instead
    // use a fake booking row tied to the demo customer).
    const existingReviewCount = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(reviews)
      .where(eq(reviews.listingId, listingId));
    if ((existingReviewCount[0]?.c ?? 0) === 0 && seed.reviewCount > 0) {
      const sampleCount = Math.min(seed.reviewCount, SAMPLE_REVIEWS.length);
      for (let i = 0; i < sampleCount; i++) {
        const r = SAMPLE_REVIEWS[i];
        // Create a synthetic completed booking for the review FK
        const [bk] = await db.insert(bookings).values({
          customerId: reviewerId,
          vendorId,
          listingId,
          status: "completed",
          startDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
          endDate: new Date(Date.now() - 53 * 24 * 60 * 60 * 1000),
          pickupLocation: seed.pickupCity,
          dropoffLocation: seed.pickupCity,
          pricePerDay: seed.pricePerDayCents,
          daysCount: 7,
          subtotal: seed.pricePerDayCents * 7,
          totalPrice: seed.pricePerDayCents * 7,
          confirmationCode: `PR-DEMO-${listingId.slice(0, 6)}-${i}`,
        }).returning();
        await db.insert(reviews).values({
          bookingId: bk.id,
          listingId,
          vendorId,
          customerId: reviewerId,
          rating: r.rating,
          title: r.title ?? null,
          body: r.body ?? null,
        });
      }
    }
  }

  await db.execute(
    sql`UPDATE states SET listings_count = (SELECT count(*)::int FROM listings WHERE state_code = states.code AND status = 'active')`,
  );

  await db.execute(sql`UPDATE vendors v SET listings_count = (SELECT count(*)::int FROM listings l WHERE l.vendor_id = v.id AND l.status = 'active')`);

  console.log(`[seed-marketplace] done. New listings: ${createdCount}, total seeds: ${LISTING_SEEDS.length}`);
}

main()
  .then(() => pool.end())
  .catch((err) => {
    console.error("[seed-marketplace] FAILED", err);
    pool.end();
    process.exit(1);
  });
