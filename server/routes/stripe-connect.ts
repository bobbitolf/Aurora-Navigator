import type { Express, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import {
  vendors,
  vendorKyc,
  vendorAgreements,
  platformSettings,
} from "@shared/schema";
import { and } from "drizzle-orm";
import { requireRole } from "../auth";
import {
  getStripeClient,
  getPublicBaseUrl,
  isStripeConfigured,
  getStripePublishableKey,
} from "../services/stripe";

function handleError(res: Response, err: unknown) {
  const e = err as { message?: string; status?: number };
  console.error("[stripe-connect] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

export function registerStripeConnectRoutes(app: Express) {
  // ---------- Status ----------
  // Returns whether Stripe is configured at all (for client to decide UI flow).
  app.get("/api/stripe/config", async (_req: Request, res: Response) => {
    const configured = await isStripeConfigured();
    const publishableKey = configured ? await getStripePublishableKey() : null;
    res.json({
      configured,
      publishableKey: publishableKey ?? null,
    });
  });

  // ---------- Vendor's own KYC status (DB-backed) ----------
  app.get(
    "/api/vendors/me/stripe/status",
    requireRole("vendor", "admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, req.session.userId!))
          .limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });

        const [kyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, vendor.id))
          .limit(1);

        res.json({
          vendorId: vendor.id,
          kyc: kyc ?? {
            status: "not_started",
            stripeAccountId: null,
            stripeChargesEnabled: false,
            stripePayoutsEnabled: false,
            stripeDetailsSubmitted: false,
          },
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Start / refresh Connect Express onboarding ----------
  // Creates a Stripe Express account on first call, then returns an AccountLink URL.
  app.post(
    "/api/vendors/me/stripe/onboarding-link",
    requireRole("vendor", "admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const stripe = await getStripeClient();
        if (!stripe) {
          return res.status(503).json({
            message:
              "Stripe is not configured. Connect the Stripe integration in Replit or set STRIPE_SECRET_KEY.",
          });
        }

        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, req.session.userId!))
          .limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });

        // Compliance gate: refuse to start (or refresh) Connect onboarding
        // until the vendor has signed the current Vendor Agreement version.
        const [settings] = await db.select().from(platformSettings).limit(1);
        const requiredAgreementVersion =
          settings?.currentVendorAgreementVersion ?? "2026-05-01";
        if (vendor.currentAgreementVersion !== requiredAgreementVersion) {
          const [signed] = await db
            .select()
            .from(vendorAgreements)
            .where(
              and(
                eq(vendorAgreements.vendorId, vendor.id),
                eq(vendorAgreements.documentSlug, "vendor-agreement"),
                eq(vendorAgreements.documentVersion, requiredAgreementVersion),
              ),
            )
            .limit(1);
          if (!signed) {
            return res.status(412).json({
              message: `Sign Vendor Agreement v${requiredAgreementVersion} before starting Stripe onboarding.`,
              requiredAgreementVersion,
              signEndpoint: "/api/vendors/me/agreements",
            });
          }
        }

        const [existingKyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, vendor.id))
          .limit(1);

        let accountId = existingKyc?.stripeAccountId ?? null;

        if (!accountId) {
          const account = await stripe.accounts.create({
            type: "express",
            country: "US",
            email: vendor.contactEmail ?? undefined,
            business_type: vendor.businessType === "individual" ? "individual" : "company",
            capabilities: {
              card_payments: { requested: true },
              transfers: { requested: true },
            },
            metadata: {
              vendor_id: vendor.id,
              user_id: req.session.userId!,
              business_name: vendor.businessName,
            },
          });
          accountId = account.id;

          if (existingKyc) {
            await db
              .update(vendorKyc)
              .set({
                stripeAccountId: accountId,
                status: "in_progress",
                updatedAt: new Date(),
              })
              .where(eq(vendorKyc.id, existingKyc.id));
          } else {
            await db.insert(vendorKyc).values({
              vendorId: vendor.id,
              stripeAccountId: accountId,
              status: "in_progress",
            });
          }
        }

        const baseUrl = getPublicBaseUrl();
        const link = await stripe.accountLinks.create({
          account: accountId,
          refresh_url: `${baseUrl}/api/vendors/me/stripe/onboarding-link/refresh`,
          return_url: `${baseUrl}/api/vendors/me/stripe/onboarding/complete`,
          type: "account_onboarding",
        });

        await db
          .update(vendorKyc)
          .set({ stripeOnboardingUrl: link.url, updatedAt: new Date() })
          .where(eq(vendorKyc.vendorId, vendor.id));

        res.json({ url: link.url, expiresAt: link.expires_at });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // Refresh endpoint Stripe redirects to if the link expired before completion.
  app.get("/api/vendors/me/stripe/onboarding-link/refresh", async (_req, res) => {
    res.redirect("pickrv://stripe/onboarding-refresh");
  });

  // Return endpoint Stripe redirects to after completion. We optimistically
  // pull the latest account state; the source of truth is account.updated webhooks.
  app.get(
    "/api/vendors/me/stripe/onboarding/complete",
    async (req: Request, res: Response) => {
      try {
        if (!req.session.userId) {
          return res.redirect("pickrv://stripe/onboarding-complete?status=unauth");
        }
        const stripe = await getStripeClient();
        if (!stripe) {
          return res.redirect("pickrv://stripe/onboarding-complete?status=stripe_unconfigured");
        }
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, req.session.userId))
          .limit(1);
        if (!vendor) {
          return res.redirect("pickrv://stripe/onboarding-complete?status=no_vendor");
        }
        const [kyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, vendor.id))
          .limit(1);
        if (kyc?.stripeAccountId) {
          try {
            const acc = await stripe.accounts.retrieve(kyc.stripeAccountId);
            await db
              .update(vendorKyc)
              .set({
                stripeChargesEnabled: !!acc.charges_enabled,
                stripePayoutsEnabled: !!acc.payouts_enabled,
                stripeDetailsSubmitted: !!acc.details_submitted,
                status: acc.charges_enabled && acc.payouts_enabled ? "verified" : "submitted",
                verifiedAt: acc.charges_enabled && acc.payouts_enabled ? new Date() : kyc.verifiedAt,
                updatedAt: new Date(),
              })
              .where(eq(vendorKyc.id, kyc.id));
          } catch (err) {
            console.warn("[stripe-connect] account retrieve failed:", (err as Error).message);
          }
        }
        res.redirect("pickrv://stripe/onboarding-complete?status=ok");
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Express dashboard login link (for vendor self-service) ----------
  app.post(
    "/api/vendors/me/stripe/dashboard-link",
    requireRole("vendor", "admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const stripe = await getStripeClient();
        if (!stripe) return res.status(503).json({ message: "Stripe not configured" });

        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, req.session.userId!))
          .limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });

        const [kyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, vendor.id))
          .limit(1);
        if (!kyc?.stripeAccountId) {
          return res.status(400).json({ message: "Vendor has not completed Stripe onboarding" });
        }

        const link = await stripe.accounts.createLoginLink(kyc.stripeAccountId);
        res.json({ url: link.url });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
