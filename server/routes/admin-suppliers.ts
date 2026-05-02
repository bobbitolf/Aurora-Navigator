/**
 * Admin Suppliers API — manage api_partner tier integrations.
 *
 * Surface area:
 *   GET    /api/admin/suppliers              list all integrations + last sync
 *   POST   /api/admin/suppliers              create a new integration
 *   PATCH  /api/admin/suppliers/:id          update config / status
 *   DELETE /api/admin/suppliers/:id          remove (cascades sync logs/jobs)
 *   POST   /api/admin/suppliers/:id/sync     trigger an inventory pull now
 *   GET    /api/admin/suppliers/:id/logs     recent sync log entries
 *
 * NEVER exposes credentials — only the `credentialsRef` Replit secret name.
 * All write actions are recorded in `audit_log` via `logSupplierAction()`.
 */
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "../db";
import {
  supplierIntegrations,
  supplierInventorySyncLog,
  supplierAdapterTypeEnum,
  supplierStatusEnum,
  auditLog,
} from "@shared/schema";
import { requireRole } from "../auth";
import { runInventoryPull } from "../services/supplier-sync";

function handleError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    return res
      .status(400)
      .json({ message: "Validation failed", errors: err.errors });
  }
  const e = err as { message?: string; status?: number };
  console.error("[admin-suppliers]", err);
  return res
    .status(e.status ?? 500)
    .json({ message: e.message ?? "Server error" });
}

async function logSupplierAction(
  req: Request,
  action: string,
  supplierId: string,
  metadata?: Record<string, unknown>,
) {
  try {
    await db.insert(auditLog).values({
      actorUserId: req.session.userId!,
      actorRole: req.session.role!,
      action,
      entityType: "supplier_integration",
      entityId: supplierId,
      metadata: metadata ?? null,
      ipAddress: req.ip ?? null,
      userAgent: req.header("user-agent") ?? null,
    });
  } catch (err) {
    console.error("[audit-log] supplier write failed", err);
  }
}

// Allowlist Replit secret names that suppliers may reference. The
// `SUPPLIER_` prefix scopes the lookup so an admin cannot point a
// supplier at unrelated secrets like STRIPE_SECRET_KEY or DATABASE_URL
// and exfiltrate them via an arbitrary base URL's Authorization header.
const SUPPLIER_CREDENTIAL_REF_PATTERN = /^SUPPLIER_[A-Z][A-Z0-9_]*$/;

const createSupplierSchema = z.object({
  externalSource: z.string().min(2).max(64).regex(/^[a-z0-9_-]+$/),
  name: z.string().min(2).max(120),
  adapterType: z.enum(supplierAdapterTypeEnum.enumValues),
  baseUrl: z.string().url().nullable().optional(),
  credentialsRef: z
    .string()
    .max(120)
    .regex(
      SUPPLIER_CREDENTIAL_REF_PATTERN,
      "credentialsRef must match SUPPLIER_<UPPER_SNAKE> (e.g. SUPPLIER_CRUISE_AMERICA_API_KEY)",
    )
    .nullable()
    .optional(),
  status: z.enum(supplierStatusEnum.enumValues).optional(),
  config: z.record(z.unknown()).optional(),
  inventorySyncIntervalSeconds: z.number().int().min(60).max(86400).optional(),
  availabilitySyncIntervalSeconds: z.number().int().min(30).max(3600).optional(),
});

const updateSupplierSchema = createSupplierSchema.partial().omit({
  externalSource: true,
});

export function registerAdminSuppliersRoutes(app: Express) {
  app.get(
    "/api/admin/suppliers",
    requireRole("admin", "superadmin"),
    async (_req, res) => {
      try {
        const rows = await db
          .select()
          .from(supplierIntegrations)
          .orderBy(desc(supplierIntegrations.createdAt));
        res.json({ suppliers: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.post(
    "/api/admin/suppliers",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const input = createSupplierSchema.parse(req.body);
        const [created] = await db
          .insert(supplierIntegrations)
          .values({
            ...input,
            config: input.config ?? {},
          })
          .returning();
        await logSupplierAction(req, "supplier.create", created.id, {
          externalSource: created.externalSource,
          adapterType: created.adapterType,
        });
        res.status(201).json({ supplier: created });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.patch(
    "/api/admin/suppliers/:id",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const input = updateSupplierSchema.parse(req.body);
        const [updated] = await db
          .update(supplierIntegrations)
          .set({ ...input, updatedAt: new Date() })
          .where(eq(supplierIntegrations.id, String(req.params.id)))
          .returning();
        if (!updated) {
          return res.status(404).json({ message: "Supplier not found" });
        }
        await logSupplierAction(req, "supplier.update", updated.id, input);
        res.json({ supplier: updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.delete(
    "/api/admin/suppliers/:id",
    requireRole("superadmin"),
    async (req, res) => {
      try {
        const [deleted] = await db
          .delete(supplierIntegrations)
          .where(eq(supplierIntegrations.id, String(req.params.id)))
          .returning({ id: supplierIntegrations.id });
        if (!deleted) {
          return res.status(404).json({ message: "Supplier not found" });
        }
        await logSupplierAction(req, "supplier.delete", deleted.id);
        res.json({ ok: true });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.post(
    "/api/admin/suppliers/:id/sync",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const [supplier] = await db
          .select()
          .from(supplierIntegrations)
          .where(eq(supplierIntegrations.id, String(req.params.id)))
          .limit(1);
        if (!supplier) {
          return res.status(404).json({ message: "Supplier not found" });
        }
        const result = await runInventoryPull(supplier, req.session.userId);
        await logSupplierAction(req, "supplier.sync_now", supplier.id, result);
        res.json({ result });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.get(
    "/api/admin/suppliers/:id/logs",
    requireRole("admin", "superadmin"),
    async (req, res) => {
      try {
        const rows = await db
          .select()
          .from(supplierInventorySyncLog)
          .where(eq(supplierInventorySyncLog.supplierId, String(req.params.id)))
          .orderBy(desc(supplierInventorySyncLog.startedAt))
          .limit(50);
        res.json({ logs: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
