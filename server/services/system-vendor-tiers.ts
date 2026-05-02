/**
 * One-shot tier backfill for system vendor rows.
 *
 * Task #19 introduced `vendors.tier` (self_service | api_partner |
 * pickrv_owned) so the commission resolver and payout router can
 * short-circuit for platform-owned and supplier-owned inventory. Existing
 * deployments may have:
 *
 *   - is_system_vendor=true rows with tier='self_service' (the column
 *     default before this task) — those are PickRV-owned and must be
 *     promoted to 'pickrv_owned'.
 *   - rows whose slug starts with 'supplier-' — those are supplier-owned
 *     and must be promoted to 'api_partner' so booking commission
 *     resolution routes through the supplier path.
 *
 * The function is idempotent: it only updates rows whose current tier
 * doesn't match the rule, so subsequent boots are no-ops.
 */
import { and, eq, ne, like } from "drizzle-orm";
import { db } from "../db";
import { vendors } from "@shared/schema";

export async function backfillSystemVendorTiers(): Promise<void> {
  const fleetUpdated = await db
    .update(vendors)
    .set({ tier: "pickrv_owned", updatedAt: new Date() })
    .where(
      and(
        eq(vendors.isSystemVendor, true),
        eq(vendors.slug, "pickrv-fleet"),
        ne(vendors.tier, "pickrv_owned"),
      ),
    )
    .returning({ id: vendors.id });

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

  const total = fleetUpdated.length + supplierUpdated.length;
  if (total > 0) {
    console.log(
      `[boot] backfillSystemVendorTiers: pickrv_owned=${fleetUpdated.length} api_partner=${supplierUpdated.length}`,
    );
  }
}
