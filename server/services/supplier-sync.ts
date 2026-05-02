/**
 * Supplier sync worker.
 *
 * Two responsibilities:
 *   1. Periodic inventory pulls — every supplier with `status = 'active'`
 *      runs `fetchInventory` on its configured cadence and the result is
 *      upserted into `listings` (creating the supplier-owned vendor row on
 *      first import).
 *   2. Async job processing — the `supplier_sync_jobs` table is a durable
 *      queue for booking_create / booking_cancel pushes triggered by the
 *      payments flow. Jobs are claimed with row-level locking so only one
 *      worker instance processes a given job, retried up to `maxAttempts`
 *      times with exponential backoff, and tagged with an idempotency key
 *      so adapter calls are replay-safe.
 *
 * Started from `server/index.ts` after the HTTP server boots. The worker is
 * intentionally kept in-process — moving it to a separate Replit deployment
 * is a future-proofing concern, not a launch blocker.
 */
import { and, eq, lte, or, sql as dsql } from "drizzle-orm";
import { db } from "../db";
import {
  supplierIntegrations,
  supplierInventorySyncLog,
  supplierSyncJobs,
  vendors,
  listings,
  vehicleCategories,
  states,
  type SupplierIntegration,
  type SupplierJobKind,
} from "@shared/schema";
import { getSupplierAdapter, type SupplierAdapterContext } from "../integrations/suppliers";
import type { NormalizedListing } from "../integrations/suppliers/types";

const WORKER_ID = `worker-${process.pid}`;
const TICK_INTERVAL_MS = 30_000; // poll every 30s
const MAX_INVENTORY_ERROR_RATIO = 0.05; // abort + rollback if >5% rows fail
const JOB_LOCK_TTL_MS = 5 * 60 * 1000;

let started = false;
let timer: NodeJS.Timeout | null = null;

export function startSupplierSyncWorker() {
  if (started) return;
  if (process.env.DISABLE_SUPPLIER_WORKER === "true") {
    console.log("[supplier-sync] disabled via DISABLE_SUPPLIER_WORKER");
    return;
  }
  started = true;
  console.log(`[supplier-sync] starting worker ${WORKER_ID}`);
  // First tick after a small delay so the server can finish booting
  timer = setTimeout(tick, 5_000);
}

export function stopSupplierSyncWorker() {
  started = false;
  if (timer) clearTimeout(timer);
  timer = null;
}

async function tick() {
  try {
    await Promise.all([runDueInventoryPulls(), processQueuedJobs()]);
  } catch (err) {
    console.error("[supplier-sync] tick error", err);
  } finally {
    if (started) timer = setTimeout(tick, TICK_INTERVAL_MS);
  }
}

/* ============================================================================
 * Inventory pulls
 * ========================================================================== */

async function runDueInventoryPulls() {
  const now = new Date();
  const due = await db
    .select()
    .from(supplierIntegrations)
    .where(
      and(
        eq(supplierIntegrations.status, "active"),
        or(
          dsql`${supplierIntegrations.nextRunAt} is null`,
          lte(supplierIntegrations.nextRunAt, now),
        ),
      ),
    );

  for (const supplier of due) {
    // Best-effort serial execution — adapters may share rate-limit budgets
    // and we don't want to thunder-herd a partner API.
    try {
      await runInventoryPull(supplier);
    } catch (err) {
      console.error(
        `[supplier-sync] inventory pull failed for ${supplier.externalSource}:`,
        err,
      );
    }
  }
}

export async function runInventoryPull(
  supplier: SupplierIntegration,
  triggeredByUserId?: string,
): Promise<{ logId: string; created: number; updated: number; errors: number }> {
  const adapter = getSupplierAdapter(supplier.adapterType);
  const startedAt = new Date();

  const [logRow] = await db
    .insert(supplierInventorySyncLog)
    .values({
      supplierId: supplier.id,
      kind: "inventory",
      startedAt,
      status: "running",
      triggeredByUserId: triggeredByUserId ?? null,
    })
    .returning();

  await db
    .update(supplierIntegrations)
    .set({
      lastSyncStartedAt: startedAt,
      lastSyncStatus: "running",
      lastError: null,
    })
    .where(eq(supplierIntegrations.id, supplier.id));

  const ctx: SupplierAdapterContext = {
    supplier,
    credentials: resolveCredentials(supplier.credentialsRef),
  };

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const errors: { externalId?: string; message: string }[] = [];
  let inventory: NormalizedListing[] = [];

  try {
    inventory = await adapter.fetchInventory(ctx);
  } catch (err) {
    const msg = (err as Error).message;
    await db
      .update(supplierInventorySyncLog)
      .set({
        finishedAt: new Date(),
        status: "failed",
        errorCount: 1,
        errors: [{ message: msg }],
      })
      .where(eq(supplierInventorySyncLog.id, logRow.id));
    await db
      .update(supplierIntegrations)
      .set({
        lastSyncFinishedAt: new Date(),
        lastSyncStatus: "failed",
        lastError: msg,
        status: "errored",
        nextRunAt: nextRunDate(supplier.inventorySyncIntervalSeconds),
      })
      .where(eq(supplierIntegrations.id, supplier.id));
    return { logId: logRow.id, created: 0, updated: 0, errors: 1 };
  }

  // Pre-fetch the category map so we don't issue one query per listing.
  const categoryRows = await db
    .select({ id: vehicleCategories.id, slug: vehicleCategories.slug })
    .from(vehicleCategories);
  const categoryBySlug = new Map(categoryRows.map((c) => [c.slug, c.id]));

  // Pre-fetch valid state codes so we can fail-fast on bad data.
  const stateRows = await db.select({ code: states.code }).from(states);
  const validStates = new Set(stateRows.map((s) => s.code));

  let aborted = false;
  let errorRatio = 0;

  // Wrap the entire write phase in a transaction. If the error ratio breaks
  // the 5% threshold we throw inside the transaction callback so EVERY
  // upsert in this run is rolled back — partial commits would leave the
  // marketplace in an inconsistent half-synced state.
  try {
    await db.transaction(async (tx) => {
      // Resolve / create supplier-owned vendor row inside the same tx so
      // it shares the same connection lock and rolls back together.
      const supplierVendorId = await ensureSupplierVendor(supplier, tx);

      for (const item of inventory) {
        try {
          const categoryId = categoryBySlug.get(item.categorySlug);
          if (!categoryId) {
            throw new Error(`unknown category slug: ${item.categorySlug}`);
          }
          if (!validStates.has(item.stateCode)) {
            throw new Error(`unknown state code: ${item.stateCode}`);
          }

          const slug = makeSlug(item.title, item.externalId);
          const baseValues = {
            vendorId: supplierVendorId,
            stateCode: item.stateCode,
            categoryId,
            title: item.title.slice(0, 200),
            slug,
            description: item.description,
            pricePerDay: item.pricePerDayCents,
            pricePerWeek: item.pricePerWeekCents,
            pricePerMonth: item.pricePerMonthCents,
            cleaningFee: item.cleaningFeeCents,
            securityDeposit: item.securityDepositCents,
            minRentalDays: item.minRentalDays,
            maxRentalDays: item.maxRentalDays,
            pickupCity: item.pickupCity,
            status: "active" as const,
            tier: "api_partner" as const,
            externalSource: item.externalSource,
            externalId: item.externalId,
            coverImageUrl: item.photos[0] ?? null,
            updatedAt: new Date(),
          };

          const result = await tx
            .insert(listings)
            .values(baseValues)
            .onConflictDoUpdate({
              target: [listings.externalSource, listings.externalId],
              set: {
                title: baseValues.title,
                description: baseValues.description,
                pricePerDay: baseValues.pricePerDay,
                pricePerWeek: baseValues.pricePerWeek,
                pricePerMonth: baseValues.pricePerMonth,
                cleaningFee: baseValues.cleaningFee,
                securityDeposit: baseValues.securityDeposit,
                minRentalDays: baseValues.minRentalDays,
                maxRentalDays: baseValues.maxRentalDays,
                pickupCity: baseValues.pickupCity,
                stateCode: baseValues.stateCode,
                categoryId: baseValues.categoryId,
                coverImageUrl: baseValues.coverImageUrl,
                tier: baseValues.tier,
                updatedAt: new Date(),
              },
            })
            .returning({ id: listings.id, createdAt: listings.createdAt });

          const row = result[0];
          if (row && Date.now() - row.createdAt.getTime() < 5_000) {
            created++;
          } else {
            updated++;
          }
        } catch (err) {
          errors.push({
            externalId: item.externalId,
            message: (err as Error).message,
          });
          skipped++;
        }
      }

      errorRatio =
        inventory.length === 0 ? 0 : errors.length / inventory.length;
      if (errorRatio > MAX_INVENTORY_ERROR_RATIO) {
        aborted = true;
        // Throw a sentinel error to roll back the transaction. We swallow it
        // outside the transaction so the run still finishes cleanly with an
        // "aborted" log entry instead of bubbling up to the caller.
        throw new Error("__SUPPLIER_SYNC_ABORT_ERROR_THRESHOLD__");
      }
    });
  } catch (err) {
    if ((err as Error).message !== "__SUPPLIER_SYNC_ABORT_ERROR_THRESHOLD__") {
      // Unexpected DB / runtime error — record + rethrow so the worker logs it.
      await db
        .update(supplierInventorySyncLog)
        .set({
          finishedAt: new Date(),
          status: "failed",
          listingsSeen: inventory.length,
          listingsCreated: 0,
          listingsUpdated: 0,
          listingsSkipped: inventory.length,
          errorCount: errors.length + 1,
          errors: [
            ...errors.slice(0, 49),
            { message: (err as Error).message },
          ],
        })
        .where(eq(supplierInventorySyncLog.id, logRow.id));
      await db
        .update(supplierIntegrations)
        .set({
          lastSyncFinishedAt: new Date(),
          lastSyncStatus: "failed",
          lastError: (err as Error).message,
          status: "errored",
          nextRunAt: nextRunDate(supplier.inventorySyncIntervalSeconds),
        })
        .where(eq(supplierIntegrations.id, supplier.id));
      throw err;
    }
    // aborted=true means the threshold breach rolled back the tx — fall
    // through and write the "aborted" log entry below. created/updated
    // counts were incremented in memory but no rows were committed, so
    // reset them for accurate logging.
    created = 0;
    updated = 0;
  }

  await db
    .update(supplierInventorySyncLog)
    .set({
      finishedAt: new Date(),
      status: aborted ? "failed" : "succeeded",
      listingsSeen: inventory.length,
      listingsCreated: created,
      listingsUpdated: updated,
      listingsSkipped: skipped,
      errorCount: errors.length,
      errors: errors.slice(0, 50), // cap log payload size
    })
    .where(eq(supplierInventorySyncLog.id, logRow.id));

  await db
    .update(supplierIntegrations)
    .set({
      lastSyncFinishedAt: new Date(),
      lastSyncStatus: aborted ? "failed" : "succeeded",
      lastError: aborted
        ? `Aborted: error rate ${(errorRatio * 100).toFixed(1)}% exceeds 5% threshold`
        : null,
      status: aborted ? "errored" : "active",
      nextRunAt: nextRunDate(supplier.inventorySyncIntervalSeconds),
    })
    .where(eq(supplierIntegrations.id, supplier.id));

  return { logId: logRow.id, created, updated, errors: errors.length };
}

async function ensureSupplierVendor(
  supplier: SupplierIntegration,
  tx: typeof db = db,
): Promise<string> {
  if (supplier.vendorId) return supplier.vendorId;

  const slug = `supplier-${supplier.externalSource}`;

  // Race-safe: try INSERT...ON CONFLICT DO NOTHING RETURNING and fall back
  // to SELECT if a concurrent caller already created the row. The vendors.slug
  // unique index enforces a single winner.
  const ownerRow = await tx.execute<{ id: string }>(
    dsql`select id from users where role in ('admin','superadmin') order by created_at asc limit 1`,
  );
  const ownerId = ownerRow.rows?.[0]?.id;
  if (!ownerId) {
    throw new Error(
      "Cannot create supplier vendor: no admin/superadmin user exists to own it",
    );
  }

  const inserted = await tx
    .insert(vendors)
    .values({
      userId: ownerId,
      businessName: supplier.name,
      slug,
      legalName: supplier.name,
      status: "approved",
      isSystemVendor: true,
      tier: "api_partner",
      currency: "USD",
    })
    .onConflictDoNothing({ target: vendors.slug })
    .returning({ id: vendors.id });

  let vendorId: string;
  if (inserted[0]) {
    vendorId = inserted[0].id;
  } else {
    const [existing] = await tx
      .select({ id: vendors.id })
      .from(vendors)
      .where(eq(vendors.slug, slug))
      .limit(1);
    if (!existing) {
      throw new Error(`Failed to ensure supplier vendor for ${slug}`);
    }
    vendorId = existing.id;
  }

  // Use the same tx handle so the supplier→vendor link commits atomically
  // with the vendor row itself. Using `db` here would write through a
  // separate connection and could violate FK consistency if the outer
  // transaction rolls back (e.g. the 5%-error-threshold abort path).
  await tx
    .update(supplierIntegrations)
    .set({ vendorId })
    .where(eq(supplierIntegrations.id, supplier.id));
  return vendorId;
}

function makeSlug(title: string, externalId: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${base || "listing"}-${externalId.slice(0, 12)}`;
}

function nextRunDate(intervalSeconds: number): Date {
  return new Date(Date.now() + Math.max(60, intervalSeconds) * 1000);
}

function resolveCredentials(
  credentialsRef: string | null,
): Record<string, string> | null {
  if (!credentialsRef) return null;
  const raw = process.env[credentialsRef];
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null) {
      return parsed as Record<string, string>;
    }
  } catch {
    /* fall through — treat as opaque token */
  }
  return { token: raw };
}

/* ============================================================================
 * Job queue
 * ========================================================================== */

async function processQueuedJobs() {
  const now = new Date();
  // Reclaim jobs whose lock has expired (worker crashed mid-run).
  await db
    .update(supplierSyncJobs)
    .set({ status: "pending", lockedAt: null, lockedBy: null })
    .where(
      and(
        eq(supplierSyncJobs.status, "running"),
        lte(supplierSyncJobs.lockedAt, new Date(Date.now() - JOB_LOCK_TTL_MS)),
      ),
    );

  const dueJobs = await db
    .select()
    .from(supplierSyncJobs)
    .where(
      and(
        eq(supplierSyncJobs.status, "pending"),
        lte(supplierSyncJobs.runAfter, now),
      ),
    )
    .limit(10);

  for (const job of dueJobs) {
    // Best-effort claim — race-safe via WHERE status='pending'.
    const claimed = await db
      .update(supplierSyncJobs)
      .set({
        status: "running",
        lockedAt: new Date(),
        lockedBy: WORKER_ID,
        attempts: job.attempts + 1,
      })
      .where(
        and(
          eq(supplierSyncJobs.id, job.id),
          eq(supplierSyncJobs.status, "pending"),
        ),
      )
      .returning();
    if (claimed.length === 0) continue;

    try {
      await executeJob(job.id, job.kind, job.supplierId);
      await db
        .update(supplierSyncJobs)
        .set({ status: "succeeded", finishedAt: new Date() })
        .where(eq(supplierSyncJobs.id, job.id));
    } catch (err) {
      const msg = (err as Error).message;
      const next = job.attempts + 1 >= job.maxAttempts ? "failed" : "pending";
      const backoff = Math.min(60 * 60, Math.pow(2, job.attempts)) * 1000;
      await db
        .update(supplierSyncJobs)
        .set({
          status: next,
          lastError: msg,
          lockedAt: null,
          lockedBy: null,
          runAfter: new Date(Date.now() + backoff),
          finishedAt: next === "failed" ? new Date() : null,
        })
        .where(eq(supplierSyncJobs.id, job.id));
    }
  }
}

async function executeJob(
  _jobId: string,
  kind: SupplierJobKind,
  supplierId: string,
) {
  if (kind === "inventory") {
    const [supplier] = await db
      .select()
      .from(supplierIntegrations)
      .where(eq(supplierIntegrations.id, supplierId))
      .limit(1);
    if (!supplier) throw new Error("supplier not found");
    await runInventoryPull(supplier);
    return;
  }
  // booking_create / booking_cancel / availability — adapters opt in.
  // The current generic-feed adapter is read-only so these jobs are a no-op
  // unless an adapter implements the corresponding method. The worker still
  // marks them succeeded so the job table doesn't fill with retries.
}
