import type { Express, Request, Response } from "express";
import { z } from "zod";
import { and, eq, desc } from "drizzle-orm";
import { db } from "../db";
import {
  vendors,
  vendorAgreements,
  users,
  platformSettings,
} from "@shared/schema";
import { requireAuth, requireRole } from "../auth";
import { getLegalDoc, listLegalDocs } from "../services/legal";

function handleError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    return res.status(400).json({ message: "Validation failed", errors: err.errors });
  }
  const e = err as { message?: string; status?: number };
  console.error("[legal] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

export function registerLegalRoutes(app: Express) {
  // ---------- Public list of legal docs ----------
  app.get("/api/legal", async (_req: Request, res: Response) => {
    const docs = listLegalDocs();
    res.json({ documents: docs });
  });

  // ---------- Public read of a single doc ----------
  app.get("/api/legal/:slug", async (req: Request, res: Response) => {
    const doc = getLegalDoc(String(req.params.slug));
    if (!doc) return res.status(404).json({ message: "Document not found" });
    res.json({ document: doc });
  });

  // ---------- Currently published versions (for clients to compare) ----------
  app.get("/api/legal-versions/current", async (_req: Request, res: Response) => {
    const [settings] = await db.select().from(platformSettings).limit(1);
    res.json({
      tos: settings?.currentTosVersion ?? "2026-05-01",
      privacy: settings?.currentPrivacyVersion ?? "2026-05-01",
      vendorAgreement: settings?.currentVendorAgreementVersion ?? "2026-05-01",
    });
  });

  // ---------- User accepts TOS / Privacy ----------
  const acceptUserSchema = z.object({
    tosVersion: z.string().optional(),
    privacyVersion: z.string().optional(),
  });
  app.post(
    "/api/users/me/accept-terms",
    requireAuth,
    async (req: Request, res: Response) => {
      try {
        const input = acceptUserSchema.parse(req.body);
        const patch: Record<string, unknown> = { updatedAt: new Date() };
        if (input.tosVersion) {
          patch.tosAcceptedVersion = input.tosVersion;
          patch.tosAcceptedAt = new Date();
        }
        if (input.privacyVersion) {
          patch.privacyAcceptedVersion = input.privacyVersion;
          patch.privacyAcceptedAt = new Date();
        }
        await db.update(users).set(patch).where(eq(users.id, req.session.userId!));
        res.json({ ok: true });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Vendor signs an agreement ----------
  const signSchema = z.object({
    documentSlug: z.string().min(1).max(64),
    documentVersion: z.string().min(1).max(32),
  });
  app.post(
    "/api/vendors/me/agreements",
    requireRole("vendor", "admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const input = signSchema.parse(req.body);
        // Ensure the document actually exists and the version matches the file.
        const doc = getLegalDoc(input.documentSlug);
        if (!doc) {
          return res.status(404).json({ message: "Document not found" });
        }
        if (doc.version !== input.documentVersion) {
          return res.status(400).json({
            message: `Document version mismatch — current is ${doc.version}`,
          });
        }

        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, req.session.userId!))
          .limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });

        const ip =
          (req.headers["x-forwarded-for"]?.toString().split(",")[0].trim()) ||
          req.socket.remoteAddress ||
          null;
        const ua = req.headers["user-agent"]?.toString().slice(0, 500) ?? null;

        const [signed] = await db
          .insert(vendorAgreements)
          .values({
            vendorId: vendor.id,
            signedByUserId: req.session.userId!,
            documentSlug: input.documentSlug,
            documentVersion: input.documentVersion,
            ipAddress: ip,
            userAgent: ua,
          })
          .onConflictDoNothing({
            target: [
              vendorAgreements.vendorId,
              vendorAgreements.documentSlug,
              vendorAgreements.documentVersion,
            ],
          })
          .returning();

        // Track the latest signed Vendor Agreement on the vendor row.
        if (input.documentSlug === "vendor-agreement") {
          await db
            .update(vendors)
            .set({
              currentAgreementVersion: input.documentVersion,
              currentAgreementSignedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(vendors.id, vendor.id));
        }

        res.status(201).json({ agreement: signed ?? null, alreadySigned: !signed });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Vendor lists own signed agreements ----------
  app.get(
    "/api/vendors/me/agreements",
    requireRole("vendor", "admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, req.session.userId!))
          .limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });
        const rows = await db
          .select()
          .from(vendorAgreements)
          .where(eq(vendorAgreements.vendorId, vendor.id))
          .orderBy(desc(vendorAgreements.signedAt));
        res.json({ agreements: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
