/**
 * Supplier sync worker.
 *
 * Three responsibilities:
 *   1. Periodic inventory pulls (default hourly per supplier) — runs
 *      `fetchInventory` on every active supplier and upserts the result
 *      into `listings`.
 *   2. Periodic availability sync (default 5-minute per supplier) — runs
 *      `fetchAvailability` for adapters that implement it, then writes
 *      blocked windows into the `availability` table.
 *   3. Async job processing — durable queue (`supplier_sync_jobs`) for
 *      booking_create / booking_cancel pushes triggered by the payments
 *      flow. Jobs are claimed with row-level locking, retried with
 *      exponential backoff, and tagged with an idempotency key.
 */
import { and, eq, gte, inArray, lte, or, sql as dsql } from "drizzle-orm";
import { db } from "../db";
import {
  supplierIntegrations,
  supplierInventorySyncLog,
  supplierSyncJobs,
  vendors,
  listings,
  bookings,
  users,
  vehicleCategories,
  states,
  availability,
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
    await Promise.all([
      runDueInventoryPulls(),
      runDueAvailabilitySync(),
      processQueuedJobs(),
    ]);
  } catch (err) {
    console.error("[supplier-sync] tick error", err);
  } finally {
    if (started) timer = setTimeout(tick, TICK_INTERVAL_MS);
  }
}

/* ============================================================================
 * Availability sync — runs per supplier on its own cadence
 *   (supplier.availabilitySyncIntervalSeconds, default 300s).
 *
 * The `supplier_integrations` table tracks one `nextRunAt` (used for
 * inventory). We track availability cadence in-memory; on worker restart
 * the first tick will run availability for every eligible supplier and
 * then settle into the configured cadence. That is acceptable — running
 * an extra availability pull on boot is cheap and self-corrects after
 * one tick.
 * ========================================================================== */

const lastAvailabilityRunBySupplier = new Map<string, number>();

async function runDueAvailabilitySync() {
  const now = Date.now();
  const eligible = await db
    .select()
    .from(supplierIntegrations)
    .where(
      and(
        eq(supplierIntegrations.status, "active"),
        eq(supplierIntegrations.supportsRealTimeAvailability, true),
      ),
    );

  for (const supplier of eligible) {
    const adapter = getSupplierAdapter(supplier.adapterType);
    if (!adapter.fetchAvailability) continue;

    const last = lastAvailabilityRunBySupplier.get(supplier.id) ?? 0;
    const intervalMs =
      Math.max(60, supplier.availabilitySyncIntervalSeconds) * 1000;
    if (now - last < intervalMs) continue;

    // Reserve the slot BEFORE running so a long-running fetch doesn't
    // double-trigger on the next 30s tick.
    lastAvailabilityRunBySupplier.set(supplier.id, now);

    try {
      await runAvailabilitySync(supplier);
    } catch (err) {
      console.error(
        `[supplier-sync] availability sync failed for ${supplier.externalSource}:`,
        err,
      );
    }
  }
}

async function runAvailabilitySync(supplier: SupplierIntegration) {
  const adapter = getSupplierAdapter(supplier.adapterType);
  if (!adapter.fetchAvailability) return;

  // Pull the active listings for this supplier — these are the only
  // listings whose availability we need to refresh.
  const supplierListings = await db
    .select({
      id: listings.id,
      externalId: listings.externalId,
    })
    .from(listings)
    .where(
      and(
        eq(listings.externalSource, supplier.externalSource),
        eq(listings.status, "active"),
      ),
    );

  if (supplierListings.length === 0) return;

  const externalIds = supplierListings
    .map((l) => l.externalId)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  if (externalIds.length === 0) return;

  const ctx: SupplierAdapterContext = {
    supplier,
    credentials: resolveCredentials(supplier.credentialsRef),
  };

  const windows = await adapter.fetchAvailability(ctx, externalIds);

  // Map externalId -> internal listing id for quick lookup.
  const listingByExternalId = new Map(
    supplierListings.map((l) => [l.externalId ?? "", l.id]),
  );

  // Group windows by internal listing id so each listing gets a single
  // delete + insert pass inside the transaction.
  const byListing = new Map<string, { startDate: Date; endDate: Date }[]>();
  for (const w of windows) {
    const listingId = listingByExternalId.get(w.externalId);
    if (!listingId) continue; // stale / unknown listing, ignore
    const start = new Date(w.blockedFrom);
    const end = new Date(w.blockedTo);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    if (end < start) continue;
    const arr = byListing.get(listingId) ?? [];
    arr.push({ startDate: start, endDate: end });
    byListing.set(listingId, arr);
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // One transaction: replace future blocked windows with the freshly
  // pulled snapshot. We delete future blocks for EVERY active supplier
  // listing — not just the ones the supplier returned blocks for —
  // because a listing whose blocks have been lifted upstream also needs
  // its stale rows removed (otherwise unbooked dates stay falsely
  // unavailable). Historical blocks (endDate < today) are preserved.
  const allListingIds = supplierListings.map((l) => l.id);
  await db.transaction(async (tx) => {
    await tx
      .delete(availability)
      .where(
        and(
          inArray(availability.listingId, allListingIds),
          eq(availability.isBlocked, true),
          gte(availability.endDate, today),
        ),
      );

    const rows: {
      listingId: string;
      startDate: Date;
      endDate: Date;
      isBlocked: boolean;
      note: string;
    }[] = [];
    for (const [listingId, ranges] of byListing) {
      for (const r of ranges) {
        rows.push({
          listingId,
          startDate: r.startDate,
          endDate: r.endDate,
          isBlocked: true,
          note: `supplier:${supplier.externalSource}`,
        });
      }
    }
    if (rows.length > 0) {
      await tx.insert(availability).values(rows);
    }
  });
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
  jobId: string,
  kind: SupplierJobKind,
  supplierId: string,
) {
  const [supplier] = await db
    .select()
    .from(supplierIntegrations)
    .where(eq(supplierIntegrations.id, supplierId))
    .limit(1);
  if (!supplier) throw new Error("supplier not found");

  if (kind === "inventory") {
    await runInventoryPull(supplier);
    return;
  }

  if (kind === "booking_create" || kind === "booking_cancel") {
    await runBookingJob(jobId, kind, supplier);
    return;
  }

  if (kind === "availability") {
    // On-demand availability run (e.g. admin-triggered) — delegates to
    // the same code path the periodic scheduler uses.
    const adapter = getSupplierAdapter(supplier.adapterType);
    if (!adapter.fetchAvailability) {
      console.warn(
        `[supplier-sync] availability job ${jobId} skipped — adapter ${supplier.adapterType} has no fetchAvailability`,
      );
      return;
    }
    await runAvailabilitySync(supplier);
  }
}

/**
 * Push or cancel a booking with the upstream supplier. The job's
 * `idempotencyKey` is stored on the row so retries (after worker crash or
 * adapter timeout) replay the same upstream call. On success we update the
 * booking's `metadata` with the supplier's confirmation id so downstream
 * cancellation can address the same upstream record.
 */
async function runBookingJob(
  jobId: string,
  kind: "booking_create" | "booking_cancel",
  supplier: SupplierIntegration,
) {
  const [job] = await db
    .select()
    .from(supplierSyncJobs)
    .where(eq(supplierSyncJobs.id, jobId))
    .limit(1);
  if (!job) throw new Error(`job ${jobId} not found`);
  if (!job.bookingId) {
    throw new Error(`job ${jobId} kind=${kind} has no bookingId`);
  }
  if (!job.idempotencyKey) {
    throw new Error(`job ${jobId} kind=${kind} missing idempotencyKey`);
  }

  const [bookingRow] = await db
    .select({
      booking: bookings,
      listing: listings,
      customer: users,
    })
    .from(bookings)
    .leftJoin(listings, eq(listings.id, bookings.listingId))
    .leftJoin(users, eq(users.id, bookings.customerId))
    .where(eq(bookings.id, job.bookingId))
    .limit(1);

  if (!bookingRow || !bookingRow.listing || !bookingRow.customer) {
    throw new Error(`booking ${job.bookingId} or its listing/customer is missing`);
  }
  if (bookingRow.listing.externalSource !== supplier.externalSource) {
    throw new Error(
      `booking ${job.bookingId} listing source ${bookingRow.listing.externalSource} does not match supplier ${supplier.externalSource}`,
    );
  }
  const externalListingId = bookingRow.listing.externalId;
  if (!externalListingId) {
    throw new Error(
      `booking ${job.bookingId} listing has no externalId — not an api_partner listing`,
    );
  }

  const adapter = getSupplierAdapter(supplier.adapterType);
  const ctx: SupplierAdapterContext = {
    supplier,
    credentials: resolveSupplierCredentials(supplier),
  };

  const meta =
    (bookingRow.booking.metadata as Record<string, unknown> | null) ?? {};

  if (kind === "booking_create") {
    if (!adapter.createBooking) {
      throw new Error(
        `adapter ${supplier.adapterType} does not implement createBooking — disable booking push for this supplier`,
      );
    }

    // Idempotency: if we already recorded a confirmation id on the booking
    // we treat the job as already-applied and exit successfully without
    // re-calling the adapter. The adapter is also expected to honour the
    // idempotency key on its side, but this gives us a fast no-op.
    if (typeof meta.externalConfirmationId === "string") {
      return;
    }

    const result = await adapter.createBooking(ctx, {
      bookingId: bookingRow.booking.id,
      externalId: externalListingId,
      idempotencyKey: job.idempotencyKey,
      startDate: bookingRow.booking.startDate.toISOString().slice(0, 10),
      endDate: bookingRow.booking.endDate.toISOString().slice(0, 10),
      customerName: bookingRow.customer.fullName ?? "",
      customerEmail: bookingRow.customer.email,
      customerPhone: bookingRow.customer.phone ?? null,
      totalCents: bookingRow.booking.totalPrice,
    });

    await db
      .update(bookings)
      .set({
        metadata: {
          ...meta,
          externalConfirmationId: result.externalConfirmationId,
          externalUrl: result.externalUrl ?? null,
          lastSupplierSyncAt: new Date().toISOString(),
        },
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingRow.booking.id));
    return;
  }

  // booking_cancel
  if (!adapter.cancelBooking) {
    throw new Error(
      `adapter ${supplier.adapterType} does not implement cancelBooking`,
    );
  }
  const externalConfirmationId =
    typeof meta.externalConfirmationId === "string"
      ? meta.externalConfirmationId
      : null;
  if (!externalConfirmationId) {
    // Nothing was ever pushed upstream — safely no-op.
    return;
  }
  await adapter.cancelBooking(ctx, {
    bookingId: bookingRow.booking.id,
    externalId: externalListingId,
    externalConfirmationId,
    idempotencyKey: job.idempotencyKey,
  });
  await db
    .update(bookings)
    .set({
      metadata: {
        ...meta,
        cancelledUpstreamAt: new Date().toISOString(),
      },
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, bookingRow.booking.id));
}

/**
 * Resolve a supplier's credentials from process.env using the
 * `credentialsRef` allowlist. The route layer enforces the
 * `^SUPPLIER_[A-Z][A-Z0-9_]*$` pattern so we know the value is a
 * scoped Replit secret and not e.g. STRIPE_SECRET_KEY.
 */
function resolveSupplierCredentials(
  supplier: SupplierIntegration,
): Record<string, string> | null {
  if (!supplier.credentialsRef) return null;
  const raw = process.env[supplier.credentialsRef];
  if (!raw) return null;
  // Two supported shapes: a JSON object of { key: value } pairs, or a
  // single bearer token string. The adapter knows which one to expect.
  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, string>;
      }
    } catch {
      /* fall through to token */
    }
  }
  return { token: raw };
}

/**
 * Enqueue a booking_create job for a confirmed booking on an api_partner
 * listing. Called from the booking confirmation flow. Idempotent — a
 * second call for the same booking id is a no-op because the
 * idempotencyKey is unique on supplier_sync_jobs.
 */
export async function enqueueBookingCreateJob(args: {
  bookingId: string;
  supplierId: string;
}): Promise<void> {
  await db
    .insert(supplierSyncJobs)
    .values({
      supplierId: args.supplierId,
      kind: "booking_create",
      bookingId: args.bookingId,
      idempotencyKey: `booking_create:${args.bookingId}`,
    })
    .onConflictDoNothing({ target: supplierSyncJobs.idempotencyKey });
}

export async function enqueueBookingCancelJob(args: {
  bookingId: string;
  supplierId: string;
}): Promise<void> {
  await db
    .insert(supplierSyncJobs)
    .values({
      supplierId: args.supplierId,
      kind: "booking_cancel",
      bookingId: args.bookingId,
      idempotencyKey: `booking_cancel:${args.bookingId}`,
    })
    .onConflictDoNothing({ target: supplierSyncJobs.idempotencyKey });
}

/**
 * Lifecycle entry-point used by the booking confirmation / cancellation
 * paths (Stripe webhook + PATCH /bookings/:id/status). Looks up the
 * booking's listing, decides whether the listing belongs to an
 * api_partner supplier that supports booking push, and enqueues the
 * appropriate job. This is the ONLY supplier-aware call the lifecycle
 * code needs to make — the worker handles credential resolution,
 * adapter dispatch, retries, and confirmation-id persistence.
 *
 * Safe for self_service / pickrv_owned listings: returns silently
 * because there is nothing to push upstream.
 */
export async function enqueueSupplierBookingJobForBooking(
  bookingId: string,
  kind: "booking_create" | "booking_cancel",
): Promise<{ enqueued: boolean; reason?: string }> {
  const [row] = await db
    .select({
      tier: listings.tier,
      externalSource: listings.externalSource,
    })
    .from(bookings)
    .leftJoin(listings, eq(listings.id, bookings.listingId))
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!row) return { enqueued: false, reason: "booking not found" };
  if (row.tier !== "api_partner") {
    return { enqueued: false, reason: `tier=${row.tier} — no upstream push` };
  }
  if (!row.externalSource) {
    return { enqueued: false, reason: "listing missing externalSource" };
  }

  const [supplier] = await db
    .select({
      id: supplierIntegrations.id,
      supportsBookingPush: supplierIntegrations.supportsBookingPush,
      status: supplierIntegrations.status,
    })
    .from(supplierIntegrations)
    .where(eq(supplierIntegrations.externalSource, row.externalSource))
    .limit(1);

  if (!supplier) {
    return { enqueued: false, reason: `no supplier for ${row.externalSource}` };
  }
  if (!supplier.supportsBookingPush) {
    return { enqueued: false, reason: "supplier does not support booking push" };
  }
  if (supplier.status !== "active") {
    return {
      enqueued: false,
      reason: `supplier ${row.externalSource} is ${supplier.status}`,
    };
  }

  if (kind === "booking_create") {
    await enqueueBookingCreateJob({ bookingId, supplierId: supplier.id });
  } else {
    await enqueueBookingCancelJob({ bookingId, supplierId: supplier.id });
  }
  return { enqueued: true };
}
