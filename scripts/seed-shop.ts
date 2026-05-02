/**
 * Shop seed script — Equipment Store + Per-State POD Merch.
 *
 *  - ~14 equipment products (camping, marine, snow, hiking, fishing, auto, general)
 *    owned by the system vendor.
 *  - 1 global "PickRV" design line (logo) + 50 states × 3 themed designs each.
 *  - For each design: 3 merch products (tee, hoodie, mug) sized & priced.
 *
 * Money values are integer cents.
 * Idempotent — re-running won't duplicate rows. Designs use deterministic
 * unsplash URLs themed by state; flag isPlaceholder=true so they can be
 * regenerated via real AI in a follow-up task.
 *
 * Run with: tsx scripts/seed-shop.ts
 */
import "dotenv/config";
import { eq, and, sql } from "drizzle-orm";
import { db, pool } from "../server/db";
import {
  products,
  merchDesigns,
  merchProducts,
  vendors,
  states,
  type ProductStoreCategory,
  type ProductSaleType,
  type MerchProductType,
} from "../shared/schema";

/* ============================== EQUIPMENT ================================ */

interface EquipmentSeed {
  slug: string;
  title: string;
  brand: string;
  storeCategory: ProductStoreCategory;
  saleType: ProductSaleType;
  description: string;
  pricePerDay?: number;
  price?: number;
  deposit?: number;
  shippingCost?: number;
  stock: number;
  coverUrl: string;
  images: string[];
  specs: Array<{ label: string; value: string; icon?: string }>;
  iconName: string;
  accentColor: string;
  isFeatured?: boolean;
}

const EQUIPMENT: EquipmentSeed[] = [
  {
    slug: "yeti-tundra-65-cooler",
    title: "Yeti Tundra 65 Hard Cooler",
    brand: "YETI",
    storeCategory: "camping",
    saleType: "both",
    description: "Bear-resistant 65-quart roto-molded cooler. Holds ice for 7+ days.",
    price: 39500,
    pricePerDay: 1500,
    deposit: 5000,
    shippingCost: 2500,
    stock: 24,
    coverUrl: "https://images.unsplash.com/photo-1519677584237-752f8853252e?w=900",
    images: ["https://images.unsplash.com/photo-1519677584237-752f8853252e?w=900"],
    specs: [
      { label: "Capacity", value: "65 qt", icon: "cube-outline" },
      { label: "Ice retention", value: "7+ days", icon: "snow-outline" },
      { label: "Weight", value: "29 lbs", icon: "barbell-outline" },
    ],
    iconName: "cube-outline",
    accentColor: "#FBBF24",
    isFeatured: true,
  },
  {
    slug: "coleman-instant-cabin-tent",
    title: "Coleman Instant Cabin 6-Person Tent",
    brand: "Coleman",
    storeCategory: "camping",
    saleType: "both",
    description: "Sets up in 60 seconds. Sleeps 6, weather-tight WeatherTec system.",
    price: 24900,
    pricePerDay: 1200,
    deposit: 4000,
    shippingCost: 1800,
    stock: 36,
    coverUrl: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=900",
    images: ["https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=900"],
    specs: [
      { label: "Capacity", value: "6 person", icon: "people-outline" },
      { label: "Setup", value: "60 sec", icon: "time-outline" },
      { label: "Floor", value: "10' × 9'", icon: "resize-outline" },
    ],
    iconName: "triangle-outline",
    accentColor: "#00E89D",
    isFeatured: true,
  },
  {
    slug: "jetboil-flash-stove",
    title: "Jetboil Flash Cooking System",
    brand: "Jetboil",
    storeCategory: "camping",
    saleType: "buy",
    description: "100-second boil for backcountry coffee, dinner, anywhere.",
    price: 12900,
    shippingCost: 800,
    stock: 60,
    coverUrl: "https://images.unsplash.com/photo-1597149959983-3f6293c12dde?w=900",
    images: ["https://images.unsplash.com/photo-1597149959983-3f6293c12dde?w=900"],
    specs: [
      { label: "Boil time", value: "100s", icon: "flame-outline" },
      { label: "Fuel", value: "Iso-butane", icon: "flash-outline" },
    ],
    iconName: "flame-outline",
    accentColor: "#F97316",
  },
  {
    slug: "rei-co-op-base-camp-6",
    title: "REI Co-op Base Camp 6 Tent",
    brand: "REI",
    storeCategory: "camping",
    saleType: "rent",
    description: "Geodesic 4-season tent for high-wind base camps. Rent by the day.",
    pricePerDay: 4500,
    deposit: 15000,
    shippingCost: 0,
    stock: 8,
    coverUrl: "https://images.unsplash.com/photo-1508873535684-277a3cbcc4e8?w=900",
    images: ["https://images.unsplash.com/photo-1508873535684-277a3cbcc4e8?w=900"],
    specs: [
      { label: "Capacity", value: "6 person", icon: "people-outline" },
      { label: "Season", value: "4-season", icon: "snow-outline" },
    ],
    iconName: "triangle-outline",
    accentColor: "#00E89D",
  },
  {
    slug: "intex-explorer-k2-kayak",
    title: "Intex Explorer K2 Inflatable Kayak",
    brand: "Intex",
    storeCategory: "marine",
    saleType: "both",
    description: "2-person inflatable kayak with paddles + pump. Lake and slow river ready.",
    price: 17900,
    pricePerDay: 2200,
    deposit: 6000,
    shippingCost: 1500,
    stock: 18,
    coverUrl: "https://images.unsplash.com/photo-1463693396721-8ca0cfa2b3b5?w=900",
    images: ["https://images.unsplash.com/photo-1463693396721-8ca0cfa2b3b5?w=900"],
    specs: [
      { label: "Capacity", value: "2 person", icon: "people-outline" },
      { label: "Length", value: "10'3\"", icon: "resize-outline" },
    ],
    iconName: "boat-outline",
    accentColor: "#38BDF8",
    isFeatured: true,
  },
  {
    slug: "garmin-striker-4-fish-finder",
    title: "Garmin Striker 4 Fish Finder",
    brand: "Garmin",
    storeCategory: "fishing",
    saleType: "both",
    description: "CHIRP sonar with 3.5\" display. Mark waypoints and find structure.",
    price: 14900,
    pricePerDay: 1800,
    deposit: 4000,
    shippingCost: 900,
    stock: 22,
    coverUrl: "https://images.unsplash.com/photo-1516739200878-e2bdf8a7d091?w=900",
    images: ["https://images.unsplash.com/photo-1516739200878-e2bdf8a7d091?w=900"],
    specs: [
      { label: "Display", value: "3.5\"", icon: "phone-portrait-outline" },
      { label: "Sonar", value: "CHIRP", icon: "pulse-outline" },
    ],
    iconName: "fish-outline",
    accentColor: "#0EA5E9",
  },
  {
    slug: "ugo-shimano-stradic-combo",
    title: "Shimano Stradic FL Spinning Combo",
    brand: "Shimano",
    storeCategory: "fishing",
    saleType: "buy",
    description: "Premium freshwater rod + reel combo. Crisp drag, all-day comfort.",
    price: 39900,
    shippingCost: 1500,
    stock: 14,
    coverUrl: "https://images.unsplash.com/photo-1499529112087-3cb3b73cec95?w=900",
    images: ["https://images.unsplash.com/photo-1499529112087-3cb3b73cec95?w=900"],
    specs: [
      { label: "Length", value: "7'0\"", icon: "resize-outline" },
      { label: "Power", value: "Medium", icon: "barbell-outline" },
    ],
    iconName: "fish-outline",
    accentColor: "#0EA5E9",
  },
  {
    slug: "lifeproof-marine-vhf-radio",
    title: "Standard Horizon HX300 Marine VHF",
    brand: "Standard Horizon",
    storeCategory: "marine",
    saleType: "buy",
    description: "Floating handheld VHF for safe on-water comms.",
    price: 12900,
    shippingCost: 700,
    stock: 30,
    coverUrl: "https://images.unsplash.com/photo-1513021015853-e1ed5d4f55d3?w=900",
    images: ["https://images.unsplash.com/photo-1513021015853-e1ed5d4f55d3?w=900"],
    specs: [
      { label: "Watts", value: "5W", icon: "flash-outline" },
      { label: "Buoyant", value: "Yes", icon: "water-outline" },
    ],
    iconName: "radio-outline",
    accentColor: "#38BDF8",
  },
  {
    slug: "burton-ripcord-snowboard",
    title: "Burton Ripcord Snowboard 2026",
    brand: "Burton",
    storeCategory: "snow",
    saleType: "both",
    description: "Forgiving twin all-mountain board. Day-rent or buy outright.",
    price: 47900,
    pricePerDay: 4500,
    deposit: 10000,
    shippingCost: 2500,
    stock: 12,
    coverUrl: "https://images.unsplash.com/photo-1577086664693-894d8405334a?w=900",
    images: ["https://images.unsplash.com/photo-1577086664693-894d8405334a?w=900"],
    specs: [
      { label: "Length", value: "157 cm", icon: "resize-outline" },
      { label: "Profile", value: "Flat-top", icon: "barbell-outline" },
    ],
    iconName: "snow-outline",
    accentColor: "#A5F3FC",
    isFeatured: true,
  },
  {
    slug: "rossignol-experience-86-skis",
    title: "Rossignol Experience 86 TI Skis",
    brand: "Rossignol",
    storeCategory: "snow",
    saleType: "both",
    description: "86mm waist all-mountain skis. Stable on hardpack, playful in pow.",
    price: 69900,
    pricePerDay: 5500,
    deposit: 15000,
    shippingCost: 3500,
    stock: 10,
    coverUrl: "https://images.unsplash.com/photo-1551524559-8af4e6624178?w=900",
    images: ["https://images.unsplash.com/photo-1551524559-8af4e6624178?w=900"],
    specs: [
      { label: "Waist", value: "86 mm", icon: "resize-outline" },
      { label: "Length", value: "176 cm", icon: "barbell-outline" },
    ],
    iconName: "snow-outline",
    accentColor: "#A5F3FC",
  },
  {
    slug: "osprey-atmos-ag-65",
    title: "Osprey Atmos AG 65 Backpack",
    brand: "Osprey",
    storeCategory: "hiking",
    saleType: "buy",
    description: "Anti-Gravity suspension makes a 50-lb load feel like 30. Multi-day standard.",
    price: 29900,
    shippingCost: 1200,
    stock: 26,
    coverUrl: "https://images.unsplash.com/photo-1516527692254-12c39f5dde15?w=900",
    images: ["https://images.unsplash.com/photo-1516527692254-12c39f5dde15?w=900"],
    specs: [
      { label: "Capacity", value: "65 L", icon: "cube-outline" },
      { label: "Weight", value: "4.6 lb", icon: "barbell-outline" },
    ],
    iconName: "backpack-outline" as any,
    accentColor: "#10B981",
    isFeatured: true,
  },
  {
    slug: "black-diamond-storm-headlamp",
    title: "Black Diamond Storm 500-R Headlamp",
    brand: "Black Diamond",
    storeCategory: "hiking",
    saleType: "buy",
    description: "Rechargeable 500-lumen headlamp. IP67 waterproof, 8-mode.",
    price: 6500,
    shippingCost: 500,
    stock: 80,
    coverUrl: "https://images.unsplash.com/photo-1542718610-a1d656d1884c?w=900",
    images: ["https://images.unsplash.com/photo-1542718610-a1d656d1884c?w=900"],
    specs: [
      { label: "Lumens", value: "500", icon: "flash-outline" },
      { label: "Rating", value: "IP67", icon: "water-outline" },
    ],
    iconName: "bulb-outline",
    accentColor: "#10B981",
  },
  {
    slug: "thule-motion-xt-cargo-box",
    title: "Thule Motion XT XL Cargo Box",
    brand: "Thule",
    storeCategory: "auto",
    saleType: "both",
    description: "18 cu-ft roof box for skis, gear, the kitchen sink. Dual-side opening.",
    price: 89900,
    pricePerDay: 3500,
    deposit: 20000,
    shippingCost: 0,
    stock: 6,
    coverUrl: "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=900",
    images: ["https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=900"],
    specs: [
      { label: "Volume", value: "18 cu-ft", icon: "cube-outline" },
      { label: "Length", value: "84.5\"", icon: "resize-outline" },
    ],
    iconName: "car-outline",
    accentColor: "#EF4444",
  },
  {
    slug: "anker-soundcore-rave-bluetooth",
    title: "Anker Soundcore Rave+ Bluetooth Speaker",
    brand: "Anker",
    storeCategory: "general",
    saleType: "buy",
    description: "160W of party-grade sound + light show. Rugged camp companion.",
    price: 22900,
    shippingCost: 1200,
    stock: 30,
    coverUrl: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900",
    images: ["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900"],
    specs: [
      { label: "Power", value: "160 W", icon: "volume-high-outline" },
      { label: "Battery", value: "18 hr", icon: "battery-charging-outline" },
    ],
    iconName: "musical-notes-outline",
    accentColor: "#8B5CF6",
  },
];

/* ============================== MERCH ==================================== */

interface DesignSeed {
  title: string;
  theme: string;
  description: string;
  imageUrl: string;
  palette: string[];
  tags: string[];
}

const DEFAULT_PALETTE = ["#0B1120", "#00E89D", "#F8FAFC"];

// Themed Unsplash queries we know return on-brand outdoors imagery.
// One curated query per state-theme bucket. Final URL is built per design.
function unsplashUrl(query: string): string {
  return `https://source.unsplash.com/600x600/?${encodeURIComponent(query)}`;
}

// Per-state design archetypes. Each state gets 3 designs from this pool.
function designsForState(stateCode: string, stateName: string): DesignSeed[] {
  const upper = stateName.toUpperCase();
  return [
    {
      title: `${stateName} Mountains`,
      theme: "mountains",
      description: `Vintage mountain badge tee for ${stateName} road-trippers.`,
      imageUrl: unsplashUrl(`${stateName} mountains`),
      palette: ["#0B1120", "#00E89D", "#F8FAFC"],
      tags: ["mountains", "vintage", upper],
    },
    {
      title: `${stateName} National Parks`,
      theme: "parks",
      description: `Stamped-passport style design honoring ${stateName} parks & trails.`,
      imageUrl: unsplashUrl(`${stateName} national park`),
      palette: ["#FBBF24", "#10B981", "#0B1120"],
      tags: ["parks", "trails", upper],
    },
    {
      title: `${stateName} Sunset Cruise`,
      theme: "sunset",
      description: `RV silhouette against a ${stateName} sunset. PickRV signature.`,
      imageUrl: unsplashUrl(`${stateName} sunset`),
      palette: ["#F472B6", "#F97316", "#0B1120"],
      tags: ["sunset", "rv", upper],
    },
  ];
}

interface MerchProductSeed {
  productType: MerchProductType;
  color: string;
  sizes: string[];
  price: number;
  shippingCost: number;
  mockupQuery: string; // unsplash query for placeholder mockup
}

const MERCH_VARIANTS: MerchProductSeed[] = [
  {
    productType: "tshirt",
    color: "Heather Grey",
    sizes: ["S", "M", "L", "XL", "2XL"],
    price: 2999,
    shippingCost: 599,
    mockupQuery: "tshirt mockup",
  },
  {
    productType: "hoodie",
    color: "Black",
    sizes: ["S", "M", "L", "XL", "2XL"],
    price: 5499,
    shippingCost: 799,
    mockupQuery: "black hoodie mockup",
  },
  {
    productType: "mug",
    color: "White",
    sizes: ["11oz", "15oz"],
    price: 1799,
    shippingCost: 599,
    mockupQuery: "white mug mockup",
  },
];

/* ================================ MAIN =================================== */

async function main() {
  console.log("[seed-shop] starting…");

  // Ensure pgcrypto for gen_random_uuid()
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

  // Resolve the system vendor (PickRV Alaska Fleet) so equipment has an owner.
  const [systemVendor] = await db
    .select()
    .from(vendors)
    .where(eq(vendors.slug, "pickrv-alaska-fleet"))
    .limit(1);

  if (!systemVendor) {
    throw new Error("[seed-shop] System vendor missing — run scripts/seed.ts first.");
  }

  /* -------------------- Equipment products -------------------- */
  let inserted = 0;
  for (const e of EQUIPMENT) {
    const exists = await db.select().from(products).where(eq(products.slug, e.slug)).limit(1);
    if (exists.length > 0) continue;
    await db.insert(products).values({
      vendorId: systemVendor.id,
      storeCategory: e.storeCategory,
      saleType: e.saleType,
      title: e.title,
      slug: e.slug,
      description: e.description,
      brand: e.brand,
      pricePerDay: e.pricePerDay ?? null,
      price: e.price ?? null,
      deposit: e.deposit ?? 0,
      shippingCost: e.shippingCost ?? 0,
      stock: e.stock,
      coverUrl: e.coverUrl,
      images: e.images,
      specs: e.specs,
      iconName: e.iconName,
      accentColor: e.accentColor,
      isFeatured: !!e.isFeatured,
    });
    inserted++;
  }
  console.log(`[seed-shop] equipment: +${inserted} (${EQUIPMENT.length} total in seed)`);

  /* -------------------- Merch — global PickRV line ------------ */
  const globalDesigns: DesignSeed[] = [
    {
      title: "PickRV Aurora",
      theme: "brand",
      description: "Signature aurora-green PickRV wordmark on midnight.",
      imageUrl: unsplashUrl("aurora borealis"),
      palette: DEFAULT_PALETTE,
      tags: ["brand", "aurora"],
    },
    {
      title: "PickRV Road Trip",
      theme: "brand",
      description: "Open-road badge for the PickRV community.",
      imageUrl: unsplashUrl("highway road trip"),
      palette: ["#0B1120", "#FBBF24", "#F8FAFC"],
      tags: ["brand", "road"],
    },
  ];
  await seedDesignBatch(null, "Global", globalDesigns);

  /* -------------------- Merch — per state --------------------- */
  const stateRows = await db.select().from(states);
  let perStateInserted = 0;
  for (const s of stateRows) {
    const made = await seedDesignBatch(s.code, s.name, designsForState(s.code, s.name));
    perStateInserted += made;
  }
  console.log(`[seed-shop] per-state designs inserted: ${perStateInserted}`);

  console.log("[seed-shop] done.");
}

async function seedDesignBatch(
  stateCode: string | null,
  label: string,
  designs: DesignSeed[],
): Promise<number> {
  let count = 0;
  for (let i = 0; i < designs.length; i++) {
    const d = designs[i];
    const slug = (stateCode ? `${stateCode.toLowerCase()}-` : "global-") +
      d.theme + "-" +
      d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const existing = await db.select().from(merchDesigns).where(eq(merchDesigns.slug, slug)).limit(1);
    let designId: string;
    if (existing.length > 0) {
      designId = existing[0].id;
    } else {
      const [row] = await db
        .insert(merchDesigns)
        .values({
          stateCode,
          title: d.title,
          slug,
          theme: d.theme,
          description: d.description,
          imageUrl: d.imageUrl,
          palette: d.palette,
          tags: d.tags,
          isPlaceholder: true,
          sortOrder: i,
        })
        .returning();
      designId = row.id;
      count++;
    }

    // Variants per design — idempotent: skip if any merch_products already
    // exist for the design.
    const variantsExist = await db
      .select({ id: merchProducts.id })
      .from(merchProducts)
      .where(eq(merchProducts.designId, designId))
      .limit(1);
    if (variantsExist.length > 0) continue;

    for (const v of MERCH_VARIANTS) {
      await db.insert(merchProducts).values({
        designId,
        productType: v.productType,
        color: v.color,
        sizes: v.sizes,
        price: v.price,
        shippingCost: v.shippingCost,
        mockupUrl: unsplashUrl(`${v.mockupQuery} ${d.theme}`),
      });
    }
  }
  return count;
}

main()
  .then(() => pool.end())
  .catch((err) => {
    console.error(err);
    pool.end().finally(() => process.exit(1));
  });
