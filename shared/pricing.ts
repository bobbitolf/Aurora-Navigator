// Pure pricing calculator — single source of truth for booking prices.
// Used by:
//   - Server: POST /api/bookings/quote + POST /api/bookings (authoritative)
//   - Mobile: BookingWizard live preview, listing/offer/deal card "from $X / day"
// All money values are integer cents (USD). Never use floats for money.

export const SERVICE_FEE_BPS = 1200; // 12% of (rental + add-ons)
export const PLATFORM_FEE_BPS = 1000; // 10% of total -> platform; 90% -> vendor
export const DEFAULT_TAX_BPS = 600; // 6% fallback when state code unknown

/**
 * Combined state + average local sales tax rate, in basis points.
 * 1 bp = 0.01%. Source: Tax Foundation 2024 (rounded). Real local tax
 * varies by city — for v1 this is the canonical platform rate.
 *
 * 5 NOMAD states (AK/DE/MT/NH/OR) have 0% sales tax.
 */
export const STATE_SALES_TAX_BPS: Record<string, number> = {
  AL: 924, AK: 176, AZ: 837, AR: 944, CA: 882, CO: 781, CT: 635, DE: 0,
  FL: 700, GA: 738, HI: 444, ID: 603, IL: 882, IN: 700, IA: 694, KS: 866,
  KY: 600, LA: 956, ME: 550, MD: 600, MA: 625, MI: 600, MN: 753, MS: 707,
  MO: 837, MT: 0,  NE: 697, NV: 823, NH: 0,   NJ: 663, NM: 778, NY: 853,
  NC: 698, ND: 696, OH: 724, OK: 895, OR: 0,  PA: 634, RI: 700, SC: 743,
  SD: 644, TN: 955, TX: 819, UT: 720, VT: 624, VA: 575, WA: 938, WV: 656,
  WI: 543, WY: 536, DC: 600,
};

export type AddonId =
  | "unlimited_mileage"
  | "generator"
  | "kitchen_kit"
  | "bedding_kit"
  | "bike_rack"
  | "pet_pass";

export interface AddonDef {
  id: AddonId;
  label: string;
  blurb: string;
  pricePerDay: number; // cents
  icon: string; // Ionicons name
}

export const ADDON_CATALOG: AddonDef[] = [
  { id: "unlimited_mileage", label: "Unlimited miles", blurb: "Drive as far as the open road takes you.", pricePerDay: 1500, icon: "infinite" },
  { id: "generator",         label: "Onboard generator", blurb: "Power off-grid camping with a full-tank generator.", pricePerDay: 1200, icon: "flash" },
  { id: "kitchen_kit",       label: "Kitchen kit",      blurb: "Pots, pans, knives, plates — everything to cook.", pricePerDay: 700,  icon: "restaurant" },
  { id: "bedding_kit",       label: "Bedding & towels", blurb: "Linens for every bed plus bath towels.",          pricePerDay: 600,  icon: "bed" },
  { id: "bike_rack",         label: "Bike rack",        blurb: "Bring up to 4 bikes on the back.",                pricePerDay: 500,  icon: "bicycle" },
  { id: "pet_pass",          label: "Pet pass",         blurb: "Travel with up to 2 well-behaved pets.",          pricePerDay: 800,  icon: "paw" },
];

export type InsuranceTier = "basic" | "standard" | "premium";

export interface InsuranceDef {
  id: InsuranceTier;
  label: string;
  blurb: string;
  pricePerDay: number; // cents
  deductible: number;  // cents
  liability: number;   // cents (display only)
}

export const INSURANCE_CATALOG: InsuranceDef[] = [
  { id: "basic",    label: "Basic protection",    blurb: "$1,500 deductible · $500K liability.", pricePerDay: 1900, deductible: 150000, liability: 50000000 },
  { id: "standard", label: "Standard protection", blurb: "$1,000 deductible · $750K liability.", pricePerDay: 2900, deductible: 100000, liability: 75000000 },
  { id: "premium",  label: "Premium protection",  blurb: "$0 deductible · $1M liability · roadside.", pricePerDay: 4900, deductible: 0, liability: 100000000 },
];

export interface ListingPriceInputs {
  pricePerDay: number;
  pricePerWeek?: number | null;
  pricePerMonth?: number | null;
  cleaningFee?: number | null;
  securityDeposit?: number | null;
  stateCode?: string | null;
}

export interface QuoteParams {
  days: number;
  addons?: AddonId[];
  insurance?: InsuranceTier | null;
  promoCode?: string | null; // reserved for promotions engine (Task #20)
}

export interface QuoteAddonLine { id: AddonId; label: string; days: number; perDay: number; total: number }
export interface QuoteInsuranceLine {
  id: InsuranceTier; label: string; days: number; perDay: number;
  total: number; deductible: number; liability: number;
}

export interface QuoteBreakdown {
  days: number;
  /** Listing's posted daily rate (for display: "from $X / day"). */
  pricePerDay: number;
  /** Per-day rate after weekly/monthly tier discounts kick in. */
  effectiveDailyRate: number;
  rentalSubtotal: number;          // effectiveDailyRate × days
  cleaningFee: number;
  addons: QuoteAddonLine[];
  addonsSubtotal: number;
  insurance: QuoteInsuranceLine | null;
  insuranceSubtotal: number;
  taxableSubtotal: number;         // rental + cleaning + addons + insurance
  taxRateBps: number;
  taxes: number;
  serviceFee: number;              // 12% of (rental + addons)
  serviceFeeBps: number;
  total: number;                   // amount the customer is charged today
  platformFee: number;             // PickRV's cut
  vendorPayout: number;            // total - platformFee
  securityDeposit: number;         // refundable, NOT added to total
  currency: "USD";
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/**
 * Resolve the effective per-day rate. Booking ≥ 28 days uses monthly rate
 * (price/30); ≥ 7 days uses weekly rate (price/7); otherwise daily.
 * Tiered rates are TOTAL prices for that tier.
 */
export function effectiveDailyRate(inputs: ListingPriceInputs, days: number): number {
  const { pricePerDay, pricePerWeek, pricePerMonth } = inputs;
  if (days >= 28 && pricePerMonth && pricePerMonth > 0) {
    return Math.round(pricePerMonth / 28);
  }
  if (days >= 7 && pricePerWeek && pricePerWeek > 0) {
    return Math.round(pricePerWeek / 7);
  }
  return pricePerDay;
}

export function calculateQuote(inputs: ListingPriceInputs, params: QuoteParams): QuoteBreakdown {
  const days = Math.max(1, Math.floor(params.days));
  const effDaily = effectiveDailyRate(inputs, days);
  const rentalSubtotal = effDaily * days;
  const cleaningFee = inputs.cleaningFee ?? 0;

  // Add-ons (de-duplicated, unknown ids ignored)
  const addonIds = Array.from(new Set(params.addons ?? []));
  const addons: QuoteAddonLine[] = [];
  for (const id of addonIds) {
    const def = ADDON_CATALOG.find((a) => a.id === id);
    if (!def) continue;
    addons.push({ id, label: def.label, days, perDay: def.pricePerDay, total: def.pricePerDay * days });
  }
  const addonsSubtotal = sum(addons.map((a) => a.total));

  // Insurance
  let insurance: QuoteInsuranceLine | null = null;
  let insuranceSubtotal = 0;
  if (params.insurance) {
    const ins = INSURANCE_CATALOG.find((i) => i.id === params.insurance);
    if (ins) {
      insuranceSubtotal = ins.pricePerDay * days;
      insurance = {
        id: ins.id, label: ins.label, days, perDay: ins.pricePerDay,
        total: insuranceSubtotal, deductible: ins.deductible, liability: ins.liability,
      };
    }
  }

  // Taxable base = rental + cleaning + addons + insurance. Service fee not taxed.
  const taxableSubtotal = rentalSubtotal + cleaningFee + addonsSubtotal + insuranceSubtotal;
  const stateCode = (inputs.stateCode ?? "").toUpperCase();
  const taxRateBps = stateCode in STATE_SALES_TAX_BPS ? STATE_SALES_TAX_BPS[stateCode] : DEFAULT_TAX_BPS;
  const taxes = Math.round((taxableSubtotal * taxRateBps) / 10000);

  const serviceFee = Math.round(((rentalSubtotal + addonsSubtotal) * SERVICE_FEE_BPS) / 10000);

  const total = rentalSubtotal + cleaningFee + addonsSubtotal + insuranceSubtotal + taxes + serviceFee;
  const platformFee = Math.round((total * PLATFORM_FEE_BPS) / 10000);
  const vendorPayout = total - platformFee;

  return {
    days,
    pricePerDay: inputs.pricePerDay,
    effectiveDailyRate: effDaily,
    rentalSubtotal,
    cleaningFee,
    addons,
    addonsSubtotal,
    insurance,
    insuranceSubtotal,
    taxableSubtotal,
    taxRateBps,
    taxes,
    serviceFee,
    serviceFeeBps: SERVICE_FEE_BPS,
    total,
    platformFee,
    vendorPayout,
    securityDeposit: inputs.securityDeposit ?? 0,
    currency: "USD",
  };
}

/** Number of nights between two ISO date strings (≥ 1). */
export function diffDaysISO(startISO: string, endISO: string): number {
  const s = new Date(startISO).getTime();
  const e = new Date(endISO).getTime();
  if (!isFinite(s) || !isFinite(e) || e <= s) return 0;
  return Math.max(1, Math.ceil((e - s) / 86_400_000));
}

export function isValidAddon(id: string): id is AddonId {
  return ADDON_CATALOG.some((a) => a.id === id);
}

export function isValidInsurance(id: string): id is InsuranceTier {
  return INSURANCE_CATALOG.some((i) => i.id === id);
}
