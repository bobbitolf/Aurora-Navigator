import type { Express, Request, Response } from "express";
import { z } from "zod";
import { eq, and, desc, sql as dsql } from "drizzle-orm";
import { db } from "../db";
import {
  listings,
  bookings,
  payouts,
  vendors,
  vendorKyc,
  reviews,
  insertListingSchema,
} from "@shared/schema";
import { storage } from "../storage";
import { requireRole } from "../auth";

function handleError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    return res
      .status(400)
      .json({ message: "Validation failed", errors: err.errors });
  }
  const e = err as { message?: string; status?: number };
  console.error("[vendor-portal]", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

async function getOwnVendor(req: Request) {
  const role = req.session.role;
  if (role === "admin" || role === "superadmin") return null; // admins don't have a vendor record
  return storage.getVendorByUserId(req.session.userId!);
}

const updateVendorSchema = z.object({
  businessName: z.string().min(1).max(200).optional(),
  legalName: z.string().max(200).nullable().optional(),
  description: z.string().max(4000).nullable().optional(),
  logoUrl: z.string().url().nullable().optional().or(z.literal("")),
  coverImageUrl: z.string().url().nullable().optional().or(z.literal("")),
  websiteUrl: z.string().url().nullable().optional().or(z.literal("")),
  contactEmail: z.string().email().nullable().optional(),
  contactPhone: z.string().max(40).nullable().optional(),
  addressLine1: z.string().max(240).nullable().optional(),
  addressLine2: z.string().max(240).nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  stateCode: z.string().length(2).nullable().optional(),
  postalCode: z.string().max(20).nullable().optional(),
});

// Vendors are NEVER allowed to set moderation fields themselves
// (status/isFeatured/rating/counts/vendorId). Those are admin-only.
const VENDOR_FORBIDDEN_LISTING_FIELDS = {
  vendorId: true,
  status: true,
  isFeatured: true,
} as const;

const listingPatchSchema = insertListingSchema
  .omit(VENDOR_FORBIDDEN_LISTING_FIELDS)
  .partial();

const newListingSchema = insertListingSchema.omit(
  VENDOR_FORBIDDEN_LISTING_FIELDS,
);

export function registerVendorPortalRoutes(app: Express) {
  /* ----- vendor: profile update ----- */
  app.patch(
    "/api/vendors/me",
    requireRole("vendor"),
    async (req: Request, res: Response) => {
      try {
        const v = await getOwnVendor(req);
        if (!v) return res.status(404).json({ message: "Vendor profile not found" });
        const input = updateVendorSchema.parse(req.body);
        const [updated] = await db
          .update(vendors)
          .set({ ...input, updatedAt: new Date() })
          .where(eq(vendors.id, v.id))
          .returning();
        res.json({ vendor: updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- vendor: dashboard stats summary ----- */
  app.get(
    "/api/vendors/me/stats",
    requireRole("vendor"),
    async (req: Request, res: Response) => {
      try {
        const v = await getOwnVendor(req);
        if (!v) return res.status(404).json({ message: "Vendor profile not found" });

        const [listingCounts] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            active: dsql<number>`count(*) filter (where ${listings.status} = 'active')::int`,
            draft: dsql<number>`count(*) filter (where ${listings.status} = 'draft')::int`,
          })
          .from(listings)
          .where(eq(listings.vendorId, v.id));

        const [bookingCounts] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            upcoming: dsql<number>`count(*) filter (where ${bookings.status} in ('pending','confirmed'))::int`,
            inFlight: dsql<number>`count(*) filter (where ${bookings.status} in ('pickup','on_road','return'))::int`,
            completed: dsql<number>`count(*) filter (where ${bookings.status} = 'completed')::int`,
            cancelled: dsql<number>`count(*) filter (where ${bookings.status} in ('cancelled','refunded'))::int`,
            grossCents: dsql<number>`coalesce(sum(${bookings.totalPrice}) filter (where ${bookings.status} = 'completed'), 0)::int`,
            payoutCents: dsql<number>`coalesce(sum(${bookings.vendorPayout}) filter (where ${bookings.status} = 'completed'), 0)::int`,
          })
          .from(bookings)
          .where(eq(bookings.vendorId, v.id));

        const [payoutTotals] = await db
          .select({
            paidCents: dsql<number>`coalesce(sum(${payouts.amount}) filter (where ${payouts.status} = 'paid'), 0)::int`,
            pendingCents: dsql<number>`coalesce(sum(${payouts.amount}) filter (where ${payouts.status} in ('pending','in_transit')), 0)::int`,
          })
          .from(payouts)
          .where(eq(payouts.vendorId, v.id));

        const [kyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, v.id))
          .limit(1);

        const [ratingAgg] = await db
          .select({
            avg: dsql<number>`coalesce(avg(${reviews.rating}), 0)::float`,
            count: dsql<number>`count(*)::int`,
          })
          .from(reviews)
          .where(eq(reviews.vendorId, v.id));

        res.json({
          vendor: { id: v.id, status: v.status, businessName: v.businessName },
          listings: listingCounts ?? { total: 0, active: 0, draft: 0 },
          bookings: bookingCounts ?? {
            total: 0,
            upcoming: 0,
            inFlight: 0,
            completed: 0,
            cancelled: 0,
            grossCents: 0,
            payoutCents: 0,
          },
          payouts: payoutTotals ?? { paidCents: 0, pendingCents: 0 },
          rating: ratingAgg ?? { avg: 0, count: 0 },
          kyc: kyc
            ? {
                status: kyc.status,
                chargesEnabled: kyc.stripeChargesEnabled,
                payoutsEnabled: kyc.stripePayoutsEnabled,
                detailsSubmitted: kyc.stripeDetailsSubmitted,
              }
            : null,
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- vendor: listings list / create ----- */
  app.get(
    "/api/vendors/me/listings",
    requireRole("vendor"),
    async (req: Request, res: Response) => {
      try {
        const v = await getOwnVendor(req);
        if (!v) return res.status(404).json({ message: "Vendor profile not found" });
        const rows = await db
          .select()
          .from(listings)
          .where(eq(listings.vendorId, v.id))
          .orderBy(desc(listings.updatedAt));
        res.json({ listings: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.post(
    "/api/vendors/me/listings",
    requireRole("vendor"),
    async (req: Request, res: Response) => {
      try {
        const v = await getOwnVendor(req);
        if (!v) return res.status(404).json({ message: "Vendor profile not found" });
        const input = newListingSchema.parse(req.body);
        const slug =
          (input.slug ?? input.title ?? "listing")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 80) || `listing-${Date.now().toString(36)}`;
        const [created] = await db
          .insert(listings)
          .values({
            ...input,
            slug,
            vendorId: v.id,
            // Force-server controlled moderation fields
            status: "draft",
            isFeatured: false,
          })
          .returning();
        res.status(201).json({ listing: created });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- vendor: listing patch (own only) ----- */
  app.patch(
    "/api/vendors/me/listings/:id",
    requireRole("vendor"),
    async (req: Request, res: Response) => {
      try {
        const v = await getOwnVendor(req);
        if (!v) return res.status(404).json({ message: "Vendor profile not found" });
        const id = String(req.params.id);
        const patch = listingPatchSchema.parse(req.body);
        // Atomic ownership check + update: only matches if this vendor owns the listing
        const [updated] = await db
          .update(listings)
          .set({ ...patch, updatedAt: new Date() })
          .where(and(eq(listings.id, id), eq(listings.vendorId, v.id)))
          .returning();
        if (!updated) {
          // Either the listing doesn't exist or it belongs to another vendor; we
          // intentionally return 404 in both cases to avoid leaking ownership info.
          return res.status(404).json({ message: "Listing not found" });
        }
        res.json({ listing: updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- vendor: bookings list ----- */
  app.get(
    "/api/vendors/me/bookings",
    requireRole("vendor"),
    async (req: Request, res: Response) => {
      try {
        const v = await getOwnVendor(req);
        if (!v) return res.status(404).json({ message: "Vendor profile not found" });
        const limit = req.query.limit
          ? Math.min(parseInt(String(req.query.limit), 10) || 100, 500)
          : 100;
        const rows = await db
          .select()
          .from(bookings)
          .where(eq(bookings.vendorId, v.id))
          .orderBy(desc(bookings.createdAt))
          .limit(limit);
        res.json({ bookings: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- vendor: payouts list ----- */
  app.get(
    "/api/vendors/me/payouts",
    requireRole("vendor"),
    async (req: Request, res: Response) => {
      try {
        const v = await getOwnVendor(req);
        if (!v) return res.status(404).json({ message: "Vendor profile not found" });
        const rows = await db
          .select()
          .from(payouts)
          .where(eq(payouts.vendorId, v.id))
          .orderBy(desc(payouts.createdAt))
          .limit(200);
        res.json({ payouts: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- vendor: reviews list ----- */
  app.get(
    "/api/vendors/me/reviews",
    requireRole("vendor"),
    async (req: Request, res: Response) => {
      try {
        const v = await getOwnVendor(req);
        if (!v) return res.status(404).json({ message: "Vendor profile not found" });
        const rows = await db
          .select()
          .from(reviews)
          .where(eq(reviews.vendorId, v.id))
          .orderBy(desc(reviews.createdAt))
          .limit(200);
        res.json({ reviews: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
