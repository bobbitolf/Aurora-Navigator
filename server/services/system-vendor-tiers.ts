/**
 * One-shot tier backfill for system vendor rows.
 *
 * Task #19 introduced `vendors.tier` (self_service | api_partner |
 * pickrv_owned) so the commission resolver and payout router can
 * short-circuit for platform-owned and supplier-owned inventory. Existing
 * deployments may have any of:
 *
 *   - is_system_vendor=true rows with tier='self_service' (the column
 *     default before this task). The convention is:
 *       * slug LIKE 'supplier-%'   → tier='api_partner'  (supplier vendor
 *         row created by the supplier worker)
 *       * everything else          → tier='pickrv_owned' (covers
 *         'pickrv-fleet' AND any other platform-operated vendor that may
 *         have been seeded — e.g. a regional fleet entity)
 *
 * Tier mis-routing on these rows would silently corrupt commission and
 * payout calculations (api_partner vs pickrv_owned have different
 * commission rules), so the backfill MUST be exhaustive — not slug-
 * specific to 'pickrv-fleet'.
 *
 * The function is idempotent: it only updates rows whose current tier
 * doesn't match the rule, so subsequent boots are no-ops.
 */
import { and, eq, ne, like, not } from "drizzle-orm";
import { db } from "../db";
import { vendors } from "@shared/schema";

export async function backfillSystemVendorTiers(): Promise<void> {
  // Run supplier rows FIRST so the catch-all 'pickrv_owned' update below
  // doesn't accidentally route a supplier row through the wrong path.
  const supplierUpdated = await db
    .update(vendors)
    .set({ tier: "api_partner", updatedAt: new Date() })
    .where(
      and(
        eq(vendors.isSystemVendor, true),
        like(vendors.slug, "supplier-%"),
        ne(vendors.tier, "api_partner"),
      ),
    )
    .returning({ id: vendors.id });

  // Catch-all: every OTHER is_system_vendor row is platform-owned. This
  // includes 'pickrv-fleet' as well as any future platform-operated
  // vendor rows that don't follow the 'supplier-' slug convention.
  const ownedUpdated = await db
    .update(vendors)
    .set({ tier: "pickrv_owned", updatedAt: new Date() })
    .where(
      and(
        eq(vendors.isSystemVendor, true),
        not(like(vendors.slug, "supplier-%")),
        ne(vendors.tier, "pickrv_owned"),
      ),
    )
    .returning({ id: vendors.id });

  const total = ownedUpdated.length + supplierUpdated.length;
  if (total > 0) {
    console.log(
      `[boot] backfillSystemVendorTiers: pickrv_owned=${ownedUpdated.length} api_partner=${supplierUpdated.length}`,
    );
  }
}
