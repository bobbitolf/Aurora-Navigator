import type { Express, Request, Response } from "express";
import { desc, eq, sql as dsql } from "drizzle-orm";
import { db } from "../db";
import {
  vendors,
  vendorKyc,
  payouts,
  disputes,
  refunds,
  webhookEvents,
  vendorAgreements,
} from "@shared/schema";
import { requireRole } from "../auth";

function handleError(res: Response, err: unknown) {
  const e = err as { message?: string; status?: number };
  console.error("[compliance] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

export function registerComplianceRoutes(app: Express) {
  // ---------- Vendor KYC overview ----------
  app.get(
    "/api/admin/compliance/vendors",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select({
            vendorId: vendors.id,
            businessName: vendors.businessName,
            status: vendors.status,
            stateCode: vendors.stateCode,
            kycStatus: vendorKyc.status,
            stripeAccountId: vendorKyc.stripeAccountId,
            chargesEnabled: vendorKyc.stripeChargesEnabled,
            payoutsEnabled: vendorKyc.stripePayoutsEnabled,
            detailsSubmitted: vendorKyc.stripeDetailsSubmitted,
            verifiedAt: vendorKyc.verifiedAt,
            currentAgreementVersion: vendors.currentAgreementVersion,
            currentAgreementSignedAt: vendors.currentAgreementSignedAt,
          })
          .from(vendors)
          .leftJoin(vendorKyc, eq(vendorKyc.vendorId, vendors.id))
          .orderBy(desc(vendors.createdAt))
          .limit(500);
        res.json({ vendors: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Disputes ----------
  app.get(
    "/api/admin/compliance/disputes",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select()
          .from(disputes)
          .orderBy(desc(disputes.createdAt))
          .limit(200);
        res.json({ disputes: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Payouts ----------
  app.get(
    "/api/admin/compliance/payouts",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select()
          .from(payouts)
          .orderBy(desc(payouts.createdAt))
          .limit(200);
        res.json({ payouts: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Refunds ----------
  app.get(
    "/api/admin/compliance/refunds",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select()
          .from(refunds)
          .orderBy(desc(refunds.createdAt))
          .limit(200);
        res.json({ refunds: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Webhook event log ----------
  app.get(
    "/api/admin/compliance/webhook-events",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select({
            id: webhookEvents.id,
            type: webhookEvents.type,
            status: webhookEvents.status,
            errorMessage: webhookEvents.errorMessage,
            attemptCount: webhookEvents.attemptCount,
            receivedAt: webhookEvents.receivedAt,
            processedAt: webhookEvents.processedAt,
          })
          .from(webhookEvents)
          .orderBy(desc(webhookEvents.receivedAt))
          .limit(200);
        res.json({ events: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Signed vendor agreements ----------
  app.get(
    "/api/admin/compliance/agreements",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select()
          .from(vendorAgreements)
          .orderBy(desc(vendorAgreements.signedAt))
          .limit(500);
        res.json({ agreements: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- High-level summary tile ----------
  app.get(
    "/api/admin/compliance/summary",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const [vendorsByKyc] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            verified: dsql<number>`count(*) filter (where ${vendorKyc.status} = 'verified')::int`,
            inProgress: dsql<number>`count(*) filter (where ${vendorKyc.status} in ('in_progress','submitted'))::int`,
            notStarted: dsql<number>`count(*) filter (where ${vendorKyc.status} = 'not_started' or ${vendorKyc.status} is null)::int`,
          })
          .from(vendors)
          .leftJoin(vendorKyc, eq(vendorKyc.vendorId, vendors.id));

        const [openDisputes] = await db
          .select({ c: dsql<number>`count(*)::int` })
          .from(disputes)
          .where(dsql`${disputes.status} not in ('won','lost','warning_closed')`);

        const [failedWebhooks] = await db
          .select({ c: dsql<number>`count(*)::int` })
          .from(webhookEvents)
          .where(eq(webhookEvents.status, "failed"));

        res.json({
          vendors: vendorsByKyc ?? { total: 0, verified: 0, inProgress: 0, notStarted: 0 },
          openDisputes: openDisputes?.c ?? 0,
          failedWebhooks: failedWebhooks?.c ?? 0,
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
