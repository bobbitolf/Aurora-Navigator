/**
 * Generic JSON feed adapter — works against any upstream that exposes an
 * inventory endpoint returning a list of vehicles in a documented shape.
 * Used as the default adapter for partners who don't need a custom client
 * and as an end-to-end happy path the test suite can exercise without
 * touching the real Cruise America / El Monte APIs.
 *
 * Expected shape (configurable via `supplier.config.fieldMap`, but defaults
 * to the keys below):
 * {
 *   "vehicles": [
 *     {
 *       "id": "abc-123",
 *       "title": "Class C 25ft",
 *       "description": "Sleeps 6...",
 *       "stateCode": "CA",
 *       "city": "Los Angeles",
 *       "categorySlug": "class-c",
 *       "pricePerDay": 24900,        // cents
 *       "pricePerWeek": 149000,
 *       "pricePerMonth": 599000,
 *       "cleaningFee": 12000,
 *       "securityDeposit": 50000,
 *       "minRentalDays": 3,
 *       "maxRentalDays": 30,
 *       "photos": ["https://..."]
 *     }
 *   ]
 * }
 */
import type {
  SupplierAdapter,
  SupplierAdapterContext,
  NormalizedListing,
} from "./types";

interface GenericFeedConfig {
  endpoint?: string;
  vehiclesField?: string;
  fieldMap?: Partial<Record<keyof NormalizedListing, string>>;
}

function pickString(obj: unknown, key: string | undefined): string | null {
  if (!key || typeof obj !== "object" || obj === null) return null;
  const v = (obj as Record<string, unknown>)[key];
  if (typeof v === "string" && v.length > 0) return v;
  if (typeof v === "number") return String(v);
  return null;
}

function pickInt(obj: unknown, key: string | undefined): number | null {
  if (!key || typeof obj !== "object" || obj === null) return null;
  const v = (obj as Record<string, unknown>)[key];
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(v);
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : null;
  }
  return null;
}

function pickArray(obj: unknown, key: string | undefined): string[] {
  if (!key || typeof obj !== "object" || obj === null) return [];
  const v = (obj as Record<string, unknown>)[key];
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string");
}

export const genericFeedAdapter: SupplierAdapter = {
  type: "generic_feed",

  async fetchInventory(ctx: SupplierAdapterContext): Promise<NormalizedListing[]> {
    const cfg = (ctx.supplier.config ?? {}) as GenericFeedConfig;
    const endpoint = cfg.endpoint ?? ctx.supplier.baseUrl;
    if (!endpoint) {
      throw new Error(
        `[generic-feed:${ctx.supplier.externalSource}] no endpoint configured (supplier.config.endpoint or supplier.base_url required)`,
      );
    }

    const map = cfg.fieldMap ?? {};
    const vehiclesField = cfg.vehiclesField ?? "vehicles";

    const headers: Record<string, string> = { Accept: "application/json" };
    const token = ctx.credentials?.token ?? ctx.credentials?.apiKey;
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(endpoint, { headers });
    if (!res.ok) {
      throw new Error(
        `[generic-feed:${ctx.supplier.externalSource}] HTTP ${res.status} from ${endpoint}`,
      );
    }
    const body = (await res.json()) as Record<string, unknown>;
    const rawList = (body?.[vehiclesField] ?? []) as unknown[];

    const out: NormalizedListing[] = [];
    for (const raw of rawList) {
      if (typeof raw !== "object" || raw === null) continue;

      const externalId =
        pickString(raw, map.externalId ?? "id") ??
        pickString(raw, "external_id");
      const title = pickString(raw, map.title ?? "title");
      const stateCode = pickString(raw, map.stateCode ?? "stateCode") ??
        pickString(raw, "state_code");
      const categorySlug =
        pickString(raw, map.categorySlug ?? "categorySlug") ??
        pickString(raw, "category_slug");
      const price = pickInt(raw, map.pricePerDayCents ?? "pricePerDay") ??
        pickInt(raw, "price_per_day");

      // Reject incomplete records — the worker will count these as errors
      // and a >5% error rate aborts the sync.
      if (!externalId || !title || !stateCode || !categorySlug || !price) {
        throw new Error(
          `incomplete record: missing one of (externalId, title, stateCode, categorySlug, pricePerDayCents)`,
        );
      }

      out.push({
        externalId,
        externalSource: ctx.supplier.externalSource,
        title,
        description:
          pickString(raw, map.description ?? "description") ?? null,
        stateCode: stateCode.toUpperCase().slice(0, 2),
        pickupCity:
          pickString(raw, map.pickupCity ?? "city") ??
          pickString(raw, "pickup_city"),
        pricePerDayCents: price,
        pricePerWeekCents: pickInt(raw, map.pricePerWeekCents ?? "pricePerWeek"),
        pricePerMonthCents: pickInt(
          raw,
          map.pricePerMonthCents ?? "pricePerMonth",
        ),
        cleaningFeeCents: pickInt(raw, map.cleaningFeeCents ?? "cleaningFee"),
        securityDepositCents: pickInt(
          raw,
          map.securityDepositCents ?? "securityDeposit",
        ),
        minRentalDays:
          pickInt(raw, map.minRentalDays ?? "minRentalDays") ?? 1,
        maxRentalDays: pickInt(raw, map.maxRentalDays ?? "maxRentalDays"),
        categorySlug,
        photos: pickArray(raw, "photos"),
        raw: raw as Record<string, unknown>,
      });
    }
    return out;
  },
};
