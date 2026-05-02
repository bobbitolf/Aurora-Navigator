/**
 * Marketplace policy helpers — single source of truth for fee resolution
 * and legal-compliance gating used by both the payments route and the
 * vendor-onboarding route.
 */
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db";
import {
  vendorAgreements,
  vehicleCategories,
  platformSettings,
  type Vendor,
  type PlatformSettings,
} from "@shared/schema";

const FALLBACK_COMMISSION_BPS = 1500;
const FALLBACK_REQUIRED_DOCS = [
  "vendor-agreement",
  "terms-of-service",
  "privacy-policy",
  "refund-policy",
  "insurance-disclaimer",
  "acceptable-use",
];

export async function getPlatformSettings(): Promise<PlatformSettings | undefined> {
  const [s] = await db.select().from(platformSettings).limit(1);
  return s;
}

/**
 * Resolves the commission rate (basis points) for a booking using:
 *   vendors.tier == 'pickrv_owned' -> 0  (vehicle is operated by PickRV;
 *                                          there is no third-party payee)
 *     -> vendors.commissionBpsOverride
 *       -> vehicle_categories.commissionBpsOverride
 *         -> platform_settings.defaultCommissionBps
 *           -> FALLBACK (1500 bps = 15%)
 *
 * The tier short-circuit MUST come first so a stale per-vendor override
 * cannot accidentally charge commission against an owned-fleet booking.
 */
export async function resolveCommissionBps(opts: {
  vendor: Pick<Vendor, "commissionBpsOverride" | "tier">;
  categoryId: string | null | undefined;
  settings?: PlatformSettings | undefined;
}): Promise<number> {
  if (opts.vendor.tier === "pickrv_owned") {
    return 0;
  }
  if (typeof opts.vendor.commissionBpsOverride === "number") {
    return opts.vendor.commissionBpsOverride;
  }
  if (opts.categoryId) {
    const [cat] = await db
      .select({ commissionBpsOverride: vehicleCategories.commissionBpsOverride })
      .from(vehicleCategories)
      .where(eq(vehicleCategories.id, opts.categoryId))
      .limit(1);
    if (cat && typeof cat.commissionBpsOverride === "number") {
      return cat.commissionBpsOverride;
    }
  }
  const settings = opts.settings ?? (await getPlatformSettings());
  return settings?.defaultCommissionBps ?? FALLBACK_COMMISSION_BPS;
}

export type LegalComplianceResult =
  | { ok: true }
  | {
      ok: false;
      missing: { slug: string; requiredVersion: string }[];
      message: string;
    };

/**
 * Verifies that a vendor has signed every required legal document at the
 * version currently published in `platform_settings`. Used to gate Stripe
 * Connect onboarding completion and PaymentIntent creation.
 *
 * Required versions per slug:
 *   vendor-agreement -> currentVendorAgreementVersion
 *   terms-of-service -> currentTosVersion
 *   privacy-policy   -> currentPrivacyVersion
 *   anything else    -> currentVendorAgreementVersion (treated as the
 *                       marketplace "policy bundle" version pointer)
 */
export async function checkVendorLegalCompliance(
  vendorId: string,
  settings?: PlatformSettings | undefined,
): Promise<LegalComplianceResult> {
  const s = settings ?? (await getPlatformSettings());
  const required = (s?.requiredVendorLegalDocs ?? FALLBACK_REQUIRED_DOCS).map(
    (slug) => ({
      slug,
      requiredVersion: requiredVersionForSlug(slug, s),
    }),
  );

  const slugs = required.map((r) => r.slug);
  const signed = await db
    .select({
      slug: vendorAgreements.documentSlug,
      version: vendorAgreements.documentVersion,
    })
    .from(vendorAgreements)
    .where(
      and(
        eq(vendorAgreements.vendorId, vendorId),
        inArray(vendorAgreements.documentSlug, slugs),
      ),
    );

  const signedMap = new Map<string, Set<string>>();
  for (const row of signed) {
    if (!signedMap.has(row.slug)) signedMap.set(row.slug, new Set());
    signedMap.get(row.slug)!.add(row.version);
  }

  const missing = required.filter(
    (r) => !signedMap.get(r.slug)?.has(r.requiredVersion),
  );
  if (missing.length === 0) return { ok: true };

  return {
    ok: false,
    missing,
    message:
      "Vendor must accept the current versions of: " +
      missing.map((m) => `${m.slug} (v${m.requiredVersion})`).join(", "),
  };
}

function requiredVersionForSlug(
  slug: string,
  s: PlatformSettings | undefined,
): string {
  switch (slug) {
    case "vendor-agreement":
      return s?.currentVendorAgreementVersion ?? "2026-05-01";
    case "terms-of-service":
      return s?.currentTosVersion ?? "2026-05-01";
    case "privacy-policy":
      return s?.currentPrivacyVersion ?? "2026-05-01";
    default:
      // Other policy docs are versioned under the same marketplace bundle
      // pointer until they get their own column.
      return s?.currentVendorAgreementVersion ?? "2026-05-01";
  }
}
