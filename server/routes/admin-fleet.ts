/**
 * Admin Fleet API — manage PickRV-owned vehicles (pickrv_owned tier).
 *
 * Two layers:
 *   - Contracts: legal/financial agreements to operate vehicles (e.g. a
 *     50-unit lease deal with a regional operator). Each contract has a
 *     status (negotiating / active / expired / terminated) and an optional
 *     min daily rate floor.
 *   - Assets: individual vehicle units belonging to a contract. Each active
 *     asset is mirrored as a `listings` row (via the platform's pickrv-owned
 *     system vendor) so the marketplace surfaces owned inventory through
 *     the same search/checkout flow as third-party listings.
 *
 * Bulk import (CSV) for assets: streamed row-by-row, rolled back if
 * >5% of rows fail validation.
 */
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { desc, eq, and, inArray, sql as dsql } from "drizzle-orm";
import { db } from "../db";
import {
  fleetContracts,
  fleetAssets,
  fleetPricingRules,
  fleetContractStatusEnum,
  fleetAssetStatusEnum,
  vendors,
  listings,
  states,
  vehicleCategories,
  auditLog,
} from "@shared/schema";
import { requireRole } from "../auth";

const PICKRV_FLEET_VENDOR_SLUG = "pickrv-fleet";
const FLEET_BULK_IMPORT_ERROR_TOLERANCE = 0.05;

function handleError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    return res
      .status(400)
      .json({ message: "Validation failed", errors: err.errors });
  }
  const e = err as { message?: string; status?: number };
  console.error("[admin-fleet]", err);
  return res
    .status(e.status ?? 500)
    .json({ message: e.message ?? "Server error" });
}

async function logFleetAction(
  req: Request,
  action: string,
  entityType: "fleet_contract" | "fleet_asset",
  entityId: string,
  metadata?: Record<string, unknown>,
) {
  try {
    await db.insert(auditLog).values({
      actorUserId: req.session.userId!,
      actorRole: req.session.role!,
      action,
      entityType,
      entityId,
      metadata: metadata ?? null,
      ipAddress: req.ip ?? null,
      userAgent: req.header("user-agent") ?? null,
    });
  } catch (err) {
    console.error("[audit-log] fleet write failed", err);
  }
}

/**
 * Look up (or lazily create) the platform's fleet system vendor — the
 * single vendor row that owns every published pickrv_owned listing.
 *
 * Race-safe: attempts INSERT...ON CONFLICT DO NOTHING RETURNING and falls
 * back to SELECT if a concurrent caller already created the row. The
 * vendors.slug unique index enforces a single winner.
 */
async function ensureFleetSystemVendor(
  req: Request,
  tx: typeof db = db,
): Promise<string> {
  const inserted = await tx
    .insert(vendors)
    .values({
      userId: req.session.userId!,
      businessName: "PickRV Fleet",
      slug: PICKRV_FLEET_VENDOR_SLUG,
      legalName: "PickRV, Inc. — Owned Fleet",
      status: "approved",
      isSystemVendor: true,
      tier: "pickrv_owned",
      currency: "USD",
    })
    .onConflictDoNothing({ target: vendors.slug })
    .returning({ id: vendors.id });
  if (inserted[0]) return inserted[0].id;

  const [existing] = await tx
    .select({ id: vendors.id })
    .from(vendors)
    .where(eq(vendors.slug, PICKRV_FLEET_VENDOR_SLUG))
    .limit(1);
  if (!existing) throw new Error("Failed to ensure PickRV fleet vendor");
  return existing.id;
}

const upsertContractSchema = z.object({
  contractCode: z.string().min(2).max(64).regex(/^[A-Z0-9-]+$/),
  supplierLegalName: z.string().min(2).max(200),
  description: z.string().max(2000).optional(),
  vehicleCount: z.number().int().min(0).default(0),
  contractStart: z.string().datetime().nullable().optional(),
  contractEnd: z.string().datetime().nullable().optional(),
  documentUrl: z.string().url().nullable().optional(),
  termsSummary: z.string().max(4000).nullable().optional(),
  status: z.enum(fleetContractStatusEnum.enumValues).optional(),
  minDailyRateCents: z.number().int().min(0).nullable().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const updateContractSchema = upsertContractSchema.partial().omit({
  contractCode: true,
});

const upsertAssetSchema = z.object({
  contractId: z.string().min(1),
  assetCode: z.string().min(2).max(64),
  vin: z.string().max(32).nullable().optional(),
  year: z.number().int().min(1980).max(2100).nullable().optional(),
  make: z.string().max(80).nullable().optional(),
  model: z.string().max(120).nullable().optional(),
  categoryId: z.string().min(1).nullable().optional(),
  currentStateCode: z.string().length(2).nullable().optional(),
  currentCity: z.string().max(120).nullable().optional(),
  homeBaseAddress: z.string().max(300).nullable().optional(),
  pricePerDayCents: z.number().int().min(0).nullable().optional(),
  photos: z.array(z.string().url()).optional(),
  status: z.enum(fleetAssetStatusEnum.enumValues).optional(),
});

const updateAssetSchema = upsertAssetSchema.partial();

export function registerAdminFleetRoutes(app: Express) {
  /* ----- summary ----- */
  app.get(
    "/api/admin/fleet/stats",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const [contractCounts] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            active: dsql<number>`count(*) filter (where ${fleetContracts.status} = 'active')::int`,
            negotiating: dsql<number>`count(*) filter (where ${fleetContracts.status} = 'negotiating')::int`,
          })
          .from(fleetContracts);
        const [assetCounts] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            available: dsql<number>`count(*) filter (where ${fleetAssets.status} = 'available')::int`,
            rented: dsql<number>`count(*) filter (where ${fleetAssets.status} = 'rented')::int`,
            maintenance: dsql<number>`count(*) filter (where ${fleetAssets.status} = 'maintenance')::int`,
          })
          .from(fleetAssets);
        res.json({
          contracts: contractCounts ?? { total: 0, active: 0, negotiating: 0 },
          assets:
            assetCounts ?? {
              total: 0,
              available: 0,
              rented: 0,
              maintenance: 0,
            },
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- contracts ----- */
  app.get(
    "/api/admin/fleet/contracts",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rows = await db
          .select()
          .from(fleetContracts)
          .orderBy(desc(fleetContracts.createdAt));
        res.json({ contracts: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.post(
    "/api/admin/fleet/contracts",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const input = upsertContractSchema.parse(req.body);
        const [created] = await db
          .insert(fleetContracts)
          .values({
            ...input,
            contractStart: input.contractStart ? new Date(input.contractStart) : null,
            contractEnd: input.contractEnd ? new Date(input.contractEnd) : null,
            metadata: input.metadata ?? {},
            createdByUserId: req.session.userId!,
          })
          .returning();
        await logFleetAction(req, "fleet.contract.create", "fleet_contract", created.id, {
          contractCode: created.contractCode,
        });
        res.status(201).json({ contract: created });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.patch(
    "/api/admin/fleet/contracts/:id",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const input = updateContractSchema.parse(req.body);
        const set: Record<string, unknown> = { ...input, updatedAt: new Date() };
        if (input.contractStart !== undefined)
          set.contractStart = input.contractStart ? new Date(input.contractStart) : null;
        if (input.contractEnd !== undefined)
          set.contractEnd = input.contractEnd ? new Date(input.contractEnd) : null;
        const [updated] = await db
          .update(fleetContracts)
          .set(set)
          .where(eq(fleetContracts.id, String(req.params.id)))
          .returning();
        if (!updated) {
          return res.status(404).json({ message: "Contract not found" });
        }
        await logFleetAction(req, "fleet.contract.update", "fleet_contract", updated.id, input);
        res.json({ contract: updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- assets ----- */
  app.get(
    "/api/admin/fleet/assets",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const contractId = typeof req.query.contractId === "string"
          ? req.query.contractId
          : undefined;
        const rows = await db
          .select()
          .from(fleetAssets)
          .where(contractId ? eq(fleetAssets.contractId, contractId) : undefined)
          .orderBy(desc(fleetAssets.createdAt))
          .limit(500);
        res.json({ assets: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.post(
    "/api/admin/fleet/assets",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const input = upsertAssetSchema.parse(req.body);
        const [created] = await db
          .insert(fleetAssets)
          .values({
            ...input,
            photos: input.photos ?? [],
          })
          .returning();
        await logFleetAction(req, "fleet.asset.create", "fleet_asset", created.id, {
          assetCode: created.assetCode,
        });
        res.status(201).json({ asset: created });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.patch(
    "/api/admin/fleet/assets/:id",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const input = updateAssetSchema.parse(req.body);
        const [updated] = await db
          .update(fleetAssets)
          .set({ ...input, updatedAt: new Date() })
          .where(eq(fleetAssets.id, String(req.params.id)))
          .returning();
        if (!updated) {
          return res.status(404).json({ message: "Asset not found" });
        }
        await logFleetAction(req, "fleet.asset.update", "fleet_asset", updated.id, input);
        res.json({ asset: updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /**
   * Publish an asset — creates the corresponding `listings` row (or updates
   * it if it already exists). The listing is owned by the platform's
   * pickrv-owned system vendor and inherits tier='pickrv_owned' so the
   * commission resolver short-circuits to 0.
   */
  app.post(
    "/api/admin/fleet/assets/:id/publish",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const [asset] = await db
          .select()
          .from(fleetAssets)
          .where(eq(fleetAssets.id, String(req.params.id)))
          .limit(1);
        if (!asset) return res.status(404).json({ message: "Asset not found" });

        if (
          !asset.currentStateCode ||
          !asset.categoryId ||
          !asset.pricePerDayCents
        ) {
          return res.status(400).json({
            message:
              "Asset is missing required fields (currentStateCode, categoryId, pricePerDayCents). Complete these before publishing.",
          });
        }

        // Validate FKs
        const [stateRow] = await db
          .select({ code: states.code })
          .from(states)
          .where(eq(states.code, asset.currentStateCode))
          .limit(1);
        if (!stateRow)
          return res.status(400).json({ message: "Invalid state code" });

        const [catRow] = await db
          .select({ id: vehicleCategories.id })
          .from(vehicleCategories)
          .where(eq(vehicleCategories.id, asset.categoryId))
          .limit(1);
        if (!catRow)
          return res.status(400).json({ message: "Invalid category id" });

        const slug = `${asset.assetCode}-${asset.id.slice(0, 8)}`
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, "-");
        const title =
          [asset.year, asset.make, asset.model].filter(Boolean).join(" ") ||
          asset.assetCode;

        // Race-safe publish: ensure the system vendor and upsert the
        // listing keyed on fleet_asset_id (unique index in schema). Two
        // concurrent /publish calls for the same asset both attempt the
        // INSERT and exactly one wins the unique constraint; the other
        // falls into ON CONFLICT and updates the same row.
        const listingId = await db.transaction(async (tx) => {
          const fleetVendorId = await ensureFleetSystemVendor(req, tx);
          const [row] = await tx
            .insert(listings)
            .values({
              vendorId: fleetVendorId,
              stateCode: asset.currentStateCode!,
              categoryId: asset.categoryId!,
              title,
              slug,
              pricePerDay: asset.pricePerDayCents!,
              pickupCity: asset.currentCity,
              status: "active",
              tier: "pickrv_owned",
              fleetAssetId: asset.id,
              coverImageUrl: asset.photos[0] ?? null,
              minRentalDays: 1,
            })
            .onConflictDoUpdate({
              target: listings.fleetAssetId,
              set: {
                title,
                stateCode: asset.currentStateCode!,
                categoryId: asset.categoryId!,
                pricePerDay: asset.pricePerDayCents!,
                pickupCity: asset.currentCity,
                status: "active",
                tier: "pickrv_owned",
                coverImageUrl: asset.photos[0] ?? null,
                updatedAt: new Date(),
              },
            })
            .returning({ id: listings.id });
          await tx
            .update(fleetAssets)
            .set({ listingId: row.id, updatedAt: new Date() })
            .where(eq(fleetAssets.id, asset.id));
          return row.id;
        });

        await logFleetAction(req, "fleet.asset.publish", "fleet_asset", asset.id, {
          listingId,
        });
        res.json({ ok: true, listingId });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- bulk fleet operations -----
   *
   * These three endpoints satisfy the Fleet Manager acceptance criteria
   * for moving large numbers of vehicles between states/seasons without
   * editing each row individually:
   *   - bulk-state:   reassign N assets to a new state (e.g. snowbird
   *                   migration FL -> AZ at end of winter season).
   *   - bulk-pricing: apply a daily-rate change across N assets (e.g.
   *                   peak-season +20% on all class-C in TX).
   *   - out-of-service: take a single asset out of rotation with a
   *                     reason (e.g. major repair, decommissioning).
   *
   * All three keep any published `listings` rows in sync so the
   * marketplace doesn't continue advertising stale state/price/active
   * status while a fleet operator works through their fleet.
   */
  app.post(
    "/api/admin/fleet/assets/bulk-state",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const body = z
          .object({
            assetIds: z.array(z.string().uuid()).min(1).max(500),
            stateCode: z.string().length(2).regex(/^[A-Z]{2}$/),
            currentCity: z.string().min(1).max(120).optional(),
          })
          .parse(req.body);

        const [stateRow] = await db
          .select({ code: states.code })
          .from(states)
          .where(eq(states.code, body.stateCode))
          .limit(1);
        if (!stateRow) {
          return res.status(400).json({ message: "Invalid state code" });
        }

        const updated = await db.transaction(async (tx) => {
          const assetUpdate = await tx
            .update(fleetAssets)
            .set({
              currentStateCode: body.stateCode,
              ...(body.currentCity ? { currentCity: body.currentCity } : {}),
              updatedAt: new Date(),
            })
            .where(inArray(fleetAssets.id, body.assetIds))
            .returning({ id: fleetAssets.id, listingId: fleetAssets.listingId });

          // Cascade to the published listings so the marketplace doesn't
          // keep showing the old state on assets that are already live.
          const listingIds = assetUpdate
            .map((a) => a.listingId)
            .filter((id): id is string => id != null);
          if (listingIds.length > 0) {
            await tx
              .update(listings)
              .set({
                stateCode: body.stateCode,
                ...(body.currentCity ? { pickupCity: body.currentCity } : {}),
                updatedAt: new Date(),
              })
              .where(inArray(listings.id, listingIds));
          }
          return assetUpdate.length;
        });

        await logFleetAction(
          req,
          "fleet.asset.bulk_state",
          "fleet_asset",
          "bulk",
          { assetIds: body.assetIds, stateCode: body.stateCode },
        );
        res.json({ updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.post(
    "/api/admin/fleet/assets/bulk-pricing",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const body = z
          .object({
            assetIds: z.array(z.string().uuid()).min(1).max(500),
            // Either replace the price outright OR apply a percentage
            // multiplier (e.g. 1.20 = +20% peak-season uplift).
            pricePerDayCents: z.number().int().min(1000).max(2_000_000).optional(),
            multiplier: z.number().min(0.1).max(10).optional(),
          })
          .refine(
            (v) =>
              (v.pricePerDayCents != null) !== (v.multiplier != null),
            {
              message:
                "Provide exactly one of pricePerDayCents or multiplier (not both).",
            },
          )
          .parse(req.body);

        const updated = await db.transaction(async (tx) => {
          let assetIdsTouched: { id: string; listingId: string | null; price: number }[] = [];
          if (body.pricePerDayCents != null) {
            const rows = await tx
              .update(fleetAssets)
              .set({
                pricePerDayCents: body.pricePerDayCents,
                updatedAt: new Date(),
              })
              .where(inArray(fleetAssets.id, body.assetIds))
              .returning({
                id: fleetAssets.id,
                listingId: fleetAssets.listingId,
                price: fleetAssets.pricePerDayCents,
              });
            assetIdsTouched = rows.map((r) => ({
              id: r.id,
              listingId: r.listingId,
              price: r.price ?? body.pricePerDayCents!,
            }));
          } else if (body.multiplier != null) {
            // Apply per-row multiplier in SQL so we don't issue N updates.
            const rows = await tx
              .update(fleetAssets)
              .set({
                // Explicit ::numeric cast on the bound multiplier so postgres
                // doesn't try to coerce 1.10 into int (the surrounding column
                // is integer, which makes pg infer the param as int4 and
                // reject the literal "1.10").
                pricePerDayCents: dsql`ROUND(${fleetAssets.pricePerDayCents} * ${body.multiplier}::numeric)::int`,
                updatedAt: new Date(),
              })
              .where(
                and(
                  inArray(fleetAssets.id, body.assetIds),
                  dsql`${fleetAssets.pricePerDayCents} IS NOT NULL`,
                ),
              )
              .returning({
                id: fleetAssets.id,
                listingId: fleetAssets.listingId,
                price: fleetAssets.pricePerDayCents,
              });
            assetIdsTouched = rows.map((r) => ({
              id: r.id,
              listingId: r.listingId,
              price: r.price ?? 0,
            }));
          }

          // Mirror per-asset price changes onto the published listings so
          // the marketplace and any open booking quotes pick up the new
          // rate immediately.
          for (const row of assetIdsTouched) {
            if (!row.listingId) continue;
            await tx
              .update(listings)
              .set({ pricePerDay: row.price, updatedAt: new Date() })
              .where(eq(listings.id, row.listingId));
          }
          return assetIdsTouched.length;
        });

        await logFleetAction(
          req,
          "fleet.asset.bulk_pricing",
          "fleet_asset",
          "bulk",
          {
            assetIds: body.assetIds,
            pricePerDayCents: body.pricePerDayCents,
            multiplier: body.multiplier,
          },
        );
        res.json({ updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.post(
    "/api/admin/fleet/assets/:id/out-of-service",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const body = z
          .object({
            reason: z.string().min(2).max(500),
            // When true, also pause the published listing so customers
            // can't book the asset while it's out.
            pauseListing: z.boolean().optional().default(true),
          })
          .parse(req.body);

        const result = await db.transaction(async (tx) => {
          // Read current metadata so we can preserve unrelated keys.
          const [existing] = await tx
            .select({ metadata: fleetAssets.metadata })
            .from(fleetAssets)
            .where(eq(fleetAssets.id, String(req.params.id)))
            .limit(1);
          if (!existing) return null;
          const prevMeta =
            (existing.metadata as Record<string, unknown> | null) ?? {};

          const [asset] = await tx
            .update(fleetAssets)
            .set({
              status: "out_of_service",
              metadata: {
                ...prevMeta,
                outOfServiceReason: body.reason,
                outOfServiceAt: new Date().toISOString(),
                outOfServiceBy: req.session.userId ?? null,
              },
              updatedAt: new Date(),
            })
            .where(eq(fleetAssets.id, String(req.params.id)))
            .returning();
          if (!asset) return null;

          if (body.pauseListing && asset.listingId) {
            await tx
              .update(listings)
              .set({ status: "paused", updatedAt: new Date() })
              .where(eq(listings.id, asset.listingId));
          }
          return asset;
        });
        if (!result) return res.status(404).json({ message: "Asset not found" });

        await logFleetAction(
          req,
          "fleet.asset.out_of_service",
          "fleet_asset",
          result.id,
          { reason: body.reason, pausedListing: body.pauseListing },
        );
        res.json({ asset: result });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /**
   * Bulk CSV import — body is `{ rows: Array<UpsertAssetInput> }` already
   * parsed client-side. We validate every row, abort the entire batch if
   * the error rate exceeds 5%, and otherwise insert in a single transaction.
   */
  app.post(
    "/api/admin/fleet/assets/bulk",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const body = z
          .object({ rows: z.array(z.unknown()).min(1).max(2000) })
          .parse(req.body);

        const validRows: z.infer<typeof upsertAssetSchema>[] = [];
        const errors: { index: number; message: string }[] = [];
        body.rows.forEach((raw, idx) => {
          const parsed = upsertAssetSchema.safeParse(raw);
          if (parsed.success) validRows.push(parsed.data);
          else
            errors.push({
              index: idx,
              message: parsed.error.errors
                .map((e) => `${e.path.join(".")}: ${e.message}`)
                .join("; "),
            });
        });

        const errorRatio = errors.length / body.rows.length;
        if (errorRatio > FLEET_BULK_IMPORT_ERROR_TOLERANCE) {
          return res.status(422).json({
            message: `Bulk import aborted: ${errors.length}/${body.rows.length} rows failed validation (>${(FLEET_BULK_IMPORT_ERROR_TOLERANCE * 100).toFixed(0)}% threshold).`,
            errors: errors.slice(0, 50),
          });
        }

        // Single-shot insert (Drizzle wraps multi-row inserts atomically).
        const inserted = validRows.length === 0
          ? []
          : await db
              .insert(fleetAssets)
              .values(
                validRows.map((r) => ({
                  ...r,
                  photos: r.photos ?? [],
                })),
              )
              .onConflictDoNothing({ target: fleetAssets.assetCode })
              .returning({ id: fleetAssets.id });

        await logFleetAction(req, "fleet.asset.bulk_import", "fleet_asset", "bulk", {
          attempted: body.rows.length,
          inserted: inserted.length,
          errors: errors.length,
        });
        res.json({
          inserted: inserted.length,
          attempted: body.rows.length,
          errors,
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ========================================================================
   * Pricing rules (per-state / per-category / per-season)
   * ====================================================================== */

  const pricingRuleSchema = z
    .object({
      name: z.string().min(1).max(120),
      stateCode: z.string().length(2).nullable().optional(),
      categoryId: z.string().nullable().optional(),
      seasonStart: z.string().datetime().nullable().optional(),
      seasonEnd: z.string().datetime().nullable().optional(),
      absolutePriceCents: z.number().int().positive().nullable().optional(),
      multiplierBps: z.number().int().positive().nullable().optional(),
      priority: z.number().int().min(0).max(10000).default(100),
      status: z.enum(["active", "inactive"]).default("active"),
    })
    .refine(
      (v) =>
        (v.absolutePriceCents != null && v.multiplierBps == null) ||
        (v.absolutePriceCents == null && v.multiplierBps != null),
      { message: "exactly one of absolutePriceCents | multiplierBps required" },
    )
    .refine(
      (v) =>
        !v.seasonStart ||
        !v.seasonEnd ||
        new Date(v.seasonStart) <= new Date(v.seasonEnd),
      { message: "seasonStart must be <= seasonEnd" },
    );

  app.get(
    "/api/admin/fleet/pricing-rules",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rules = await db
          .select()
          .from(fleetPricingRules)
          .orderBy(desc(fleetPricingRules.priority), desc(fleetPricingRules.updatedAt));
        return res.json({ rules });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.post(
    "/api/admin/fleet/pricing-rules",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const body = pricingRuleSchema.parse(req.body);
        const [created] = await db
          .insert(fleetPricingRules)
          .values({
            name: body.name,
            stateCode: body.stateCode ?? null,
            categoryId: body.categoryId ?? null,
            seasonStart: body.seasonStart ? new Date(body.seasonStart) : null,
            seasonEnd: body.seasonEnd ? new Date(body.seasonEnd) : null,
            absolutePriceCents: body.absolutePriceCents ?? null,
            multiplierBps: body.multiplierBps ?? null,
            priority: body.priority,
            status: body.status,
            createdByUserId: req.session.userId!,
          })
          .returning();
        return res.status(201).json({ rule: created });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.patch(
    "/api/admin/fleet/pricing-rules/:id",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const body = pricingRuleSchema.partial().parse(req.body);
        const update: Record<string, unknown> = { updatedAt: new Date() };
        if (body.name !== undefined) update.name = body.name;
        if (body.stateCode !== undefined) update.stateCode = body.stateCode;
        if (body.categoryId !== undefined) update.categoryId = body.categoryId;
        if (body.seasonStart !== undefined)
          update.seasonStart = body.seasonStart ? new Date(body.seasonStart) : null;
        if (body.seasonEnd !== undefined)
          update.seasonEnd = body.seasonEnd ? new Date(body.seasonEnd) : null;
        if (body.absolutePriceCents !== undefined)
          update.absolutePriceCents = body.absolutePriceCents;
        if (body.multiplierBps !== undefined)
          update.multiplierBps = body.multiplierBps;
        if (body.priority !== undefined) update.priority = body.priority;
        if (body.status !== undefined) update.status = body.status;
        const [updated] = await db
          .update(fleetPricingRules)
          .set(update)
          .where(eq(fleetPricingRules.id, req.params.id))
          .returning();
        if (!updated) return res.status(404).json({ message: "Rule not found" });
        return res.json({ rule: updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.delete(
    "/api/admin/fleet/pricing-rules/:id",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const [deleted] = await db
          .delete(fleetPricingRules)
          .where(eq(fleetPricingRules.id, req.params.id))
          .returning();
        if (!deleted) return res.status(404).json({ message: "Rule not found" });
        return res.json({ ok: true });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /**
   * Apply active rules to fleet_assets. Rule selection per asset:
   *   1. Filter rules by status='active', stateCode matches (or null), categoryId
   *      matches (or null), and "now" is within (seasonStart..seasonEnd] or season
   *      bounds are null.
   *   2. Pick the highest-priority match. Resolve price = absolutePriceCents OR
   *      (current pricePerDayCents * multiplierBps / 10000). If the asset has no
   *      base price the multiplier rule is skipped.
   *   3. Write the resolved price back to fleet_assets.pricePerDayCents.
   *
   * Returns a per-asset summary so the UI can show what changed.
   */
  app.post(
    "/api/admin/fleet/pricing-rules/apply",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const now = new Date();
        const rules = await db
          .select()
          .from(fleetPricingRules)
          .where(eq(fleetPricingRules.status, "active"))
          .orderBy(desc(fleetPricingRules.priority), desc(fleetPricingRules.updatedAt));
        const assets = await db.select().from(fleetAssets);

        let updated = 0;
        const changes: Array<{
          assetId: string;
          assetCode: string;
          oldPrice: number | null;
          newPrice: number;
          ruleId: string;
        }> = [];

        for (const a of assets) {
          const matched = rules.find((r) => {
            if (r.stateCode && r.stateCode !== a.currentStateCode) return false;
            if (r.categoryId && r.categoryId !== a.categoryId) return false;
            if (r.seasonStart && now < r.seasonStart) return false;
            if (r.seasonEnd && now > r.seasonEnd) return false;
            return true;
          });
          if (!matched) continue;

          let newPrice: number | null = null;
          if (matched.absolutePriceCents != null) {
            newPrice = matched.absolutePriceCents;
          } else if (matched.multiplierBps != null && a.pricePerDayCents != null) {
            newPrice = Math.round(
              (a.pricePerDayCents * matched.multiplierBps) / 10000,
            );
          }
          if (newPrice == null || newPrice === a.pricePerDayCents) continue;

          await db
            .update(fleetAssets)
            .set({ pricePerDayCents: newPrice, updatedAt: new Date() })
            .where(eq(fleetAssets.id, a.id));
          if (a.listingId) {
            await db
              .update(listings)
              .set({ pricePerDayCents: newPrice, updatedAt: new Date() })
              .where(eq(listings.id, a.listingId));
          }
          updated++;
          changes.push({
            assetId: a.id,
            assetCode: a.assetCode,
            oldPrice: a.pricePerDayCents,
            newPrice,
            ruleId: matched.id,
          });
        }

        await logFleetAction(
          req,
          "fleet.pricing_rules.apply",
          "fleet_asset",
          "*",
          { rulesEvaluated: rules.length, assetsUpdated: updated },
        );

        return res.json({
          ok: true,
          rulesEvaluated: rules.length,
          assetsTotal: assets.length,
          assetsUpdated: updated,
          changes,
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
