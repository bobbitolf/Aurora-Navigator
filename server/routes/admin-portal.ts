import type { Express, Request, Response } from "express";
import { z } from "zod";
import { eq, desc, sql as dsql, and, or, ilike } from "drizzle-orm";
import { db } from "../db";
import {
  users,
  vendors,
  vendorKyc,
  listings,
  bookings,
  payments,
  payouts,
  auditLog,
  vendorStatusEnum,
  listingStatusEnum,
} from "@shared/schema";
import { storage, publicUser } from "../storage";
import { requireRole } from "../auth";

function handleError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    return res
      .status(400)
      .json({ message: "Validation failed", errors: err.errors });
  }
  const e = err as { message?: string; status?: number };
  console.error("[admin-portal]", err);
  return res
    .status(e.status ?? 500)
    .json({ message: e.message ?? "Server error" });
}

async function logAdminAction(
  req: Request,
  action: string,
  entityType: string,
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
    console.error("[audit-log] write failed", err);
  }
}

const vendorStatusValues = vendorStatusEnum.enumValues as readonly [
  "pending",
  "review",
  "approved",
  "suspended",
  "rejected",
];
const listingStatusValues = listingStatusEnum.enumValues as readonly [
  "draft",
  "active",
  "paused",
  "archived",
];

export function registerAdminPortalRoutes(app: Express) {
  /* ----- admin: dashboard summary ----- */
  app.get(
    "/api/admin/stats",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const [userCounts] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            customers: dsql<number>`count(*) filter (where ${users.role} = 'customer')::int`,
            vendors: dsql<number>`count(*) filter (where ${users.role} = 'vendor')::int`,
            admins: dsql<number>`count(*) filter (where ${users.role} in ('admin','superadmin'))::int`,
          })
          .from(users);

        const [vendorCounts] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            pending: dsql<number>`count(*) filter (where ${vendors.status} = 'pending')::int`,
            review: dsql<number>`count(*) filter (where ${vendors.status} = 'review')::int`,
            approved: dsql<number>`count(*) filter (where ${vendors.status} = 'approved')::int`,
            suspended: dsql<number>`count(*) filter (where ${vendors.status} = 'suspended')::int`,
          })
          .from(vendors);

        const [listingCounts] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            active: dsql<number>`count(*) filter (where ${listings.status} = 'active')::int`,
            draft: dsql<number>`count(*) filter (where ${listings.status} = 'draft')::int`,
          })
          .from(listings);

        const [bookingCounts] = await db
          .select({
            total: dsql<number>`count(*)::int`,
            upcoming: dsql<number>`count(*) filter (where ${bookings.status} in ('pending','confirmed'))::int`,
            completed: dsql<number>`count(*) filter (where ${bookings.status} = 'completed')::int`,
            grossCents: dsql<number>`coalesce(sum(${bookings.totalPrice}) filter (where ${bookings.status} = 'completed'), 0)::int`,
            platformFeeCents: dsql<number>`coalesce(sum(${bookings.platformFee}) filter (where ${bookings.status} = 'completed'), 0)::int`,
          })
          .from(bookings);

        res.json({
          users: userCounts ?? { total: 0, customers: 0, vendors: 0, admins: 0 },
          vendors: vendorCounts ?? {
            total: 0,
            pending: 0,
            review: 0,
            approved: 0,
            suspended: 0,
          },
          listings: listingCounts ?? { total: 0, active: 0, draft: 0 },
          bookings: bookingCounts ?? {
            total: 0,
            upcoming: 0,
            completed: 0,
            grossCents: 0,
            platformFeeCents: 0,
          },
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: list users (with optional search) ----- */
  app.get(
    "/api/admin/users",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const limit = Math.min(
          parseInt(String(req.query.limit ?? "100"), 10) || 100,
          500,
        );
        const role = typeof req.query.role === "string" ? req.query.role : null;
        const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
        const conds = [] as Array<ReturnType<typeof eq>>;
        if (
          role &&
          (role === "customer" ||
            role === "vendor" ||
            role === "admin" ||
            role === "superadmin")
        ) {
          conds.push(eq(users.role, role));
        }
        const where = q
          ? and(
              conds.length ? and(...conds) : undefined,
              or(ilike(users.email, `%${q}%`), ilike(users.fullName, `%${q}%`)),
            )
          : conds.length
            ? and(...conds)
            : undefined;
        const rows = await db
          .select()
          .from(users)
          .where(where)
          .orderBy(desc(users.createdAt))
          .limit(limit);
        res.json({ users: rows.map(publicUser) });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: list vendors with KYC + counts ----- */
  app.get(
    "/api/admin/vendors",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const status =
          typeof req.query.status === "string" ? req.query.status : null;
        const conds = [] as Array<ReturnType<typeof eq>>;
        if (status && (vendorStatusValues as readonly string[]).includes(status)) {
          conds.push(eq(vendors.status, status as typeof vendorStatusValues[number]));
        }
        const rows = await db
          .select({
            id: vendors.id,
            userId: vendors.userId,
            businessName: vendors.businessName,
            slug: vendors.slug,
            status: vendors.status,
            stateCode: vendors.stateCode,
            city: vendors.city,
            contactEmail: vendors.contactEmail,
            contactPhone: vendors.contactPhone,
            isSystemVendor: vendors.isSystemVendor,
            tier: vendors.tier,
            createdAt: vendors.createdAt,
            kycStatus: vendorKyc.status,
            chargesEnabled: vendorKyc.stripeChargesEnabled,
            payoutsEnabled: vendorKyc.stripePayoutsEnabled,
            verifiedAt: vendorKyc.verifiedAt,
          })
          .from(vendors)
          .leftJoin(vendorKyc, eq(vendorKyc.vendorId, vendors.id))
          .where(conds.length ? and(...conds) : undefined)
          .orderBy(desc(vendors.createdAt))
          .limit(500);
        res.json({ vendors: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: vendor status change (approve / suspend / reject) ----- */
  const vendorStatusSchema = z.object({
    status: z.enum(vendorStatusValues),
    reason: z.string().max(500).optional(),
  });
  app.patch(
    "/api/admin/vendors/:id/status",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const id = String(req.params.id);
        const { status, reason } = vendorStatusSchema.parse(req.body);
        const [updated] = await db
          .update(vendors)
          .set({ status, updatedAt: new Date() })
          .where(eq(vendors.id, id))
          .returning();
        if (!updated) return res.status(404).json({ message: "Vendor not found" });
        await logAdminAction(req, "vendor.status_change", "vendor", id, {
          status,
          reason: reason ?? null,
        });
        res.json({ vendor: updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: list listings (moderation) ----- */
  app.get(
    "/api/admin/listings",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const status =
          typeof req.query.status === "string" ? req.query.status : null;
        const conds = [] as Array<ReturnType<typeof eq>>;
        if (status && (listingStatusValues as readonly string[]).includes(status)) {
          conds.push(eq(listings.status, status as typeof listingStatusValues[number]));
        }
        const rows = await db
          .select({
            id: listings.id,
            title: listings.title,
            slug: listings.slug,
            stateCode: listings.stateCode,
            categoryId: listings.categoryId,
            status: listings.status,
            isFeatured: listings.isFeatured,
            pricePerDay: listings.pricePerDay,
            rating: listings.rating,
            bookingsCount: listings.bookingsCount,
            viewCount: listings.viewCount,
            createdAt: listings.createdAt,
            vendorId: listings.vendorId,
            vendorBusinessName: vendors.businessName,
            vendorStatus: vendors.status,
          })
          .from(listings)
          .leftJoin(vendors, eq(vendors.id, listings.vendorId))
          .where(conds.length ? and(...conds) : undefined)
          .orderBy(desc(listings.createdAt))
          .limit(500);
        res.json({ listings: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: listing status change ----- */
  const listingStatusSchema = z.object({
    status: z.enum(listingStatusValues),
    isFeatured: z.boolean().optional(),
  });
  app.patch(
    "/api/admin/listings/:id/status",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const id = String(req.params.id);
        const input = listingStatusSchema.parse(req.body);
        const [updated] = await db
          .update(listings)
          .set({
            status: input.status,
            isFeatured:
              typeof input.isFeatured === "boolean" ? input.isFeatured : undefined,
            updatedAt: new Date(),
          })
          .where(eq(listings.id, id))
          .returning();
        if (!updated) return res.status(404).json({ message: "Listing not found" });
        await logAdminAction(req, "listing.status_change", "listing", id, input);
        res.json({ listing: updated });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: bookings list ----- */
  app.get(
    "/api/admin/bookings",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const limit = Math.min(
          parseInt(String(req.query.limit ?? "200"), 10) || 200,
          500,
        );
        const status =
          typeof req.query.status === "string" ? req.query.status : null;
        const conds = [] as Array<ReturnType<typeof eq>>;
        if (status) {
          conds.push(eq(bookings.status, status as never));
        }
        const rows = await db
          .select({
            id: bookings.id,
            confirmationCode: bookings.confirmationCode,
            status: bookings.status,
            startDate: bookings.startDate,
            endDate: bookings.endDate,
            subtotal: bookings.subtotal,
            cleaningFee: bookings.cleaningFee,
            securityDeposit: bookings.securityDeposit,
            serviceFee: bookings.serviceFee,
            taxes: bookings.taxes,
            totalPrice: bookings.totalPrice,
            platformFee: bookings.platformFee,
            vendorPayout: bookings.vendorPayout,
            daysCount: bookings.daysCount,
            createdAt: bookings.createdAt,
            customerId: bookings.customerId,
            vendorId: bookings.vendorId,
            listingId: bookings.listingId,
            customerEmail: users.email,
            customerName: users.fullName,
            vendorBusinessName: vendors.businessName,
            listingTitle: listings.title,
          })
          .from(bookings)
          .leftJoin(users, eq(users.id, bookings.customerId))
          .leftJoin(vendors, eq(vendors.id, bookings.vendorId))
          .leftJoin(listings, eq(listings.id, bookings.listingId))
          .where(conds.length ? and(...conds) : undefined)
          .orderBy(desc(bookings.createdAt))
          .limit(limit);
        res.json({ bookings: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: payments / transactions list ----- */
  app.get(
    "/api/admin/payments",
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select()
          .from(payments)
          .orderBy(desc(payments.createdAt))
          .limit(300);
        res.json({ payments: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: audit log ----- */
  app.get(
    "/api/admin/audit-log",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const limit = Math.min(
          parseInt(String(req.query.limit ?? "200"), 10) || 200,
          500,
        );
        const rows = await db
          .select()
          .from(auditLog)
          .orderBy(desc(auditLog.createdAt))
          .limit(limit);
        res.json({ events: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----- admin: user role change (superadmin only) ----- */
  const roleSchema = z.object({
    role: z.enum(["customer", "vendor", "admin", "superadmin"]),
  });
  app.patch(
    "/api/admin/users/:id/role",
    requireRole("superadmin"),
    async (req: Request, res: Response) => {
      try {
        const id = String(req.params.id);
        if (id === req.session.userId) {
          return res.status(400).json({ message: "Cannot change your own role" });
        }
        const { role } = roleSchema.parse(req.body);
        const u = await storage.getUserById(id);
        if (!u) return res.status(404).json({ message: "User not found" });
        const updated = await storage.updateUser(id, { role });
        await logAdminAction(req, "user.role_change", "user", id, {
          fromRole: u.role,
          toRole: role,
        });
        res.json({ user: updated ? publicUser(updated) : null });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
