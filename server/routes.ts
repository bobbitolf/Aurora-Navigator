import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { z } from "zod";
import { eq, and, or, desc, sql as dsql } from "drizzle-orm";
import { db } from "./db";
import {
  registerUserSchema,
  loginSchema,
  users,
  vendors,
  bookings,
  listings,
  type UserRole,
} from "@shared/schema";
import { storage, publicUser } from "./storage";
import {
  calculateQuote,
  diffDaysISO,
  ADDON_CATALOG,
  INSURANCE_CATALOG,
  isValidAddon,
  isValidInsurance,
  type AddonId,
  type InsuranceTier,
} from "@shared/pricing";
import {
  buildSessionMiddleware,
  hashPassword,
  verifyPassword,
  requireAuth,
  requireRole,
} from "./auth";
import { registerStripeConnectRoutes } from "./routes/stripe-connect";
import { registerPaymentRoutes } from "./routes/payments";
import { registerStripeWebhookRoutes } from "./routes/stripe-webhook";
import { registerLegalRoutes } from "./routes/legal";
import { registerComplianceRoutes } from "./routes/compliance";
import { registerInvoiceRoutes } from "./routes/invoices";
import { registerVendorPortalRoutes } from "./routes/vendor-portal";
import { registerAdminPortalRoutes } from "./routes/admin-portal";
import { registerAdminSuppliersRoutes } from "./routes/admin-suppliers";
import { registerAdminFleetRoutes } from "./routes/admin-fleet";
import { enqueueSupplierBookingJobForBooking } from "./services/supplier-sync";
import { registerMarketplaceRoutes, serializePublicListing } from "./routes/marketplace";
import { registerShopRoutes } from "./routes/shop";

const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  avatarUrl: z.string().url().optional().or(z.literal("")),
  phone: z.string().max(40).optional(),
  travelStyle: z.string().max(40).nullable().optional(),
  notificationsEnabled: z.boolean().optional(),
  useMetric: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
});

function handleError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    return res.status(400).json({ message: "Validation failed", errors: err.errors });
  }
  const e = err as { message?: string; status?: number };
  console.error("[api error]", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Mount session middleware before any /api route
  app.use(buildSessionMiddleware());

  // Marketplace routes (search/featured/detail/favorites/reviews/messages)
  // — registered first so /api/listings/featured & /api/listings/search are
  // matched before the catch-all /api/listings/:id legacy handler below.
  registerMarketplaceRoutes(app);

  // Shop routes (equipment store + per-state print-on-demand merch + orders).
  registerShopRoutes(app);

  /* ----------------------------- Auth ---------------------------------- */

  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const input = registerUserSchema.parse(req.body);
      const existing = await storage.getUserByEmail(input.email);
      if (existing) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }
      const passwordHash = await hashPassword(input.password);
      const role: UserRole = input.role === "vendor" ? "vendor" : "customer";
      const user = await storage.createUser({
        email: input.email,
        passwordHash,
        fullName: input.fullName ?? null,
        role,
      });

      // Auto-create empty vendor record for vendor signups (status defaults to "pending")
      if (role === "vendor") {
        const businessName =
          input.businessName ?? input.fullName ?? input.email.split("@")[0];
        const baseSlug = (businessName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 40)) || `vendor-${user.id.slice(0, 8)}`;
        // Retry on unique-slug collision: append progressively longer userId suffix
        let inserted = false;
        let lastErr: unknown = null;
        for (const suffixLen of [6, 8, 12, 36]) {
          const slug = `${baseSlug}-${user.id.slice(0, suffixLen)}`;
          try {
            await db.insert(vendors).values({
              userId: user.id,
              businessName,
              slug,
              contactEmail: input.email,
            });
            inserted = true;
            break;
          } catch (e: any) {
            lastErr = e;
            // Postgres unique violation
            if (e?.code !== "23505") throw e;
          }
        }
        if (!inserted) throw lastErr;
      }

      // Rotate session ID on auth boundary to prevent fixation
      req.session.regenerate((regenErr) => {
        if (regenErr) return handleError(res, regenErr);
        req.session.userId = user.id;
        req.session.role = user.role;
        req.session.save((saveErr) => {
          if (saveErr) return handleError(res, saveErr);
          res.status(201).json({ user: publicUser(user) });
        });
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const input = loginSchema.parse(req.body);
      const user = await storage.getUserByEmail(input.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      const ok = await verifyPassword(input.password, user.passwordHash);
      if (!ok) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      // Rotate session ID on auth boundary to prevent fixation
      req.session.regenerate((regenErr) => {
        if (regenErr) return handleError(res, regenErr);
        req.session.userId = user.id;
        req.session.role = user.role;
        req.session.save((saveErr) => {
          if (saveErr) return handleError(res, saveErr);
          res.json({ user: publicUser(user) });
        });
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("[logout error]", err);
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.clearCookie("pickrv.sid");
      res.json({ ok: true });
    });
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    const user = await storage.getUserById(req.session.userId);
    if (!user) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: "User not found" });
    }
    res.json({ user: publicUser(user) });
  });

  app.patch("/api/auth/me", requireAuth, async (req: Request, res: Response) => {
    try {
      const input = updateProfileSchema.parse(req.body);
      const updated = await storage.updateUser(req.session.userId!, input);
      if (!updated) return res.status(404).json({ message: "User not found" });
      res.json({ user: publicUser(updated) });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* --------------------------- Geography ------------------------------- */

  app.get("/api/states", async (_req: Request, res: Response) => {
    try {
      const list = await storage.listStates();
      res.json({ states: list });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/states/:code", async (req: Request, res: Response) => {
    try {
      const state = await storage.getStateByCode(String(req.params.code));
      if (!state) return res.status(404).json({ message: "State not found" });
      res.json({ state });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* --------------------------- Categories ------------------------------ */

  app.get("/api/categories", async (_req: Request, res: Response) => {
    try {
      const list = await storage.listCategories();
      res.json({ categories: list });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ---------------------------- Listings ------------------------------- */

  app.get("/api/listings", async (req: Request, res: Response) => {
    try {
      const stateCode = typeof req.query.state === "string" ? req.query.state : undefined;
      const categorySlug = typeof req.query.category === "string" ? req.query.category : undefined;
      const limit = req.query.limit ? Math.min(parseInt(String(req.query.limit), 10) || 50, 200) : 50;

      const list = await storage.listListings({ stateCode, categorySlug, limit });
      // Strip internal-only columns (tier / external provenance / fleet linkage)
      // before returning to public consumers — see serializePublicListing.
      res.json({ listings: list.map(serializePublicListing) });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/listings/:id", async (req: Request, res: Response) => {
    try {
      const listing = await storage.getListingById(String(req.params.id));
      if (!listing) return res.status(404).json({ message: "Listing not found" });
      res.json({ listing: serializePublicListing(listing) });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ------------------------- Vendor self ------------------------------- */

  app.get("/api/vendors/me", requireRole("vendor", "admin", "superadmin"), async (req: Request, res: Response) => {
    try {
      const vendor = await storage.getVendorByUserId(req.session.userId!);
      if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });
      res.json({ vendor });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ------------------------------ Users -------------------------------- */

  const userListQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(200).optional(),
    role: z.enum(["customer", "vendor", "admin", "superadmin"]).optional(),
  });

  // Admin / superadmin: list users (paginated by simple limit)
  app.get(
    "/api/users",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const { limit = 50, role } = userListQuerySchema.parse(req.query);
        const conds = role ? [eq(users.role, role)] : [];
        const rows = await db
          .select()
          .from(users)
          .where(conds.length ? and(...conds) : undefined)
          .orderBy(desc(users.createdAt))
          .limit(limit);
        res.json({ users: rows.map(publicUser) });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // Admin / superadmin: get one user
  app.get(
    "/api/users/:id",
    requireRole("admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const u = await storage.getUserById(String(req.params.id));
        if (!u) return res.status(404).json({ message: "User not found" });
        res.json({ user: publicUser(u) });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /* ----------------------------- Bookings ------------------------------ */

  const addonsSchema = z
    .array(z.string().refine((s) => isValidAddon(s), "unknown_addon"))
    .max(20)
    .optional();
  const insuranceSchema = z
    .string()
    .refine((s) => isValidInsurance(s), "unknown_insurance")
    .nullable()
    .optional();

  const createBookingSchema = z.object({
    listingId: z.string().min(1),
    startDate: z.string().datetime().or(z.string().min(8)),
    endDate: z.string().datetime().or(z.string().min(8)),
    pickupLocation: z.string().max(240).optional(),
    dropoffLocation: z.string().max(240).optional(),
    notes: z.string().max(2000).optional(),
    addons: addonsSchema,
    insurance: insuranceSchema,
  });

  const quoteBookingSchema = z.object({
    listingId: z.string().min(1),
    startDate: z.string().min(8),
    endDate: z.string().min(8),
    addons: addonsSchema,
    insurance: insuranceSchema,
  });

  // Server-authoritative price quote. Auth optional so the wizard can
  // preview prices before sign-in. Always recomputed from the live
  // listing row — never trust client-provided money.
  app.post("/api/bookings/quote", async (req: Request, res: Response) => {
    try {
      const input = quoteBookingSchema.parse(req.body);
      const days = diffDaysISO(input.startDate, input.endDate);
      if (days < 1) {
        return res.status(400).json({ message: "End date must be after start date" });
      }
      const [listing] = await db
        .select()
        .from(listings)
        .where(eq(listings.id, input.listingId))
        .limit(1);
      if (!listing || listing.status !== "active") {
        return res.status(404).json({ message: "Listing not available" });
      }
      if (listing.minRentalDays && days < listing.minRentalDays) {
        return res.status(400).json({
          message: `Minimum rental is ${listing.minRentalDays} day(s) for this listing`,
        });
      }
      if (listing.maxRentalDays && days > listing.maxRentalDays) {
        return res.status(400).json({
          message: `Maximum rental is ${listing.maxRentalDays} day(s) for this listing`,
        });
      }
      const quote = calculateQuote(
        {
          pricePerDay: listing.pricePerDay,
          pricePerWeek: listing.pricePerWeek ?? null,
          pricePerMonth: listing.pricePerMonth ?? null,
          cleaningFee: listing.cleaningFee ?? null,
          securityDeposit: listing.securityDeposit ?? null,
          stateCode: listing.stateCode,
        },
        {
          days,
          addons: (input.addons ?? []) as AddonId[],
          insurance: (input.insurance ?? null) as InsuranceTier | null,
        },
      );
      res.json({
        quote,
        catalog: { addons: ADDON_CATALOG, insurance: INSURANCE_CATALOG },
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  // Customer's own bookings
  app.get("/api/bookings/mine", requireAuth, async (req: Request, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(bookings)
        .where(eq(bookings.customerId, req.session.userId!))
        .orderBy(desc(bookings.createdAt))
        .limit(100);
      res.json({ bookings: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  // Get single booking — customer (own), vendor (own), or admin
  app.get("/api/bookings/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const [row] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
      if (!row) return res.status(404).json({ message: "Booking not found" });
      const role = req.session.role;
      const isOwnerCustomer = row.customerId === req.session.userId;
      const isAdmin = role === "admin" || role === "superadmin";
      let isOwnerVendor = false;
      if (role === "vendor") {
        const v = await storage.getVendorByUserId(req.session.userId!);
        isOwnerVendor = !!v && v.id === row.vendorId;
      }
      if (!isOwnerCustomer && !isOwnerVendor && !isAdmin) {
        return res.status(403).json({ message: "Forbidden" });
      }
      res.json({ booking: row });
    } catch (err) {
      handleError(res, err);
    }
  });

  // Create a pending booking (customer only)
  app.post(
    "/api/bookings",
    requireRole("customer", "admin", "superadmin"),
    async (req: Request, res: Response) => {
      try {
        const input = createBookingSchema.parse(req.body);
        const start = new Date(input.startDate);
        const end = new Date(input.endDate);
        if (isNaN(+start) || isNaN(+end) || end <= start) {
          return res.status(400).json({ message: "Invalid date range" });
        }
        const [listing] = await db
          .select()
          .from(listings)
          .where(eq(listings.id, input.listingId))
          .limit(1);
        if (!listing || listing.status !== "active") {
          return res.status(404).json({ message: "Listing not available" });
        }

        const days = Math.max(1, Math.ceil((+end - +start) / 86400000));
        if (listing.minRentalDays && days < listing.minRentalDays) {
          return res.status(400).json({
            message: `Minimum rental is ${listing.minRentalDays} day(s) for this listing`,
          });
        }
        if (listing.maxRentalDays && days > listing.maxRentalDays) {
          return res.status(400).json({
            message: `Maximum rental is ${listing.maxRentalDays} day(s) for this listing`,
          });
        }

        // Server-authoritative price computation. NEVER trust client money.
        const quote = calculateQuote(
          {
            pricePerDay: listing.pricePerDay,
            pricePerWeek: listing.pricePerWeek ?? null,
            pricePerMonth: listing.pricePerMonth ?? null,
            cleaningFee: listing.cleaningFee ?? null,
            securityDeposit: listing.securityDeposit ?? null,
            stateCode: listing.stateCode,
          },
          {
            days,
            addons: (input.addons ?? []) as AddonId[],
            insurance: (input.insurance ?? null) as InsuranceTier | null,
          },
        );

        const confirmationCode = `PR-${Date.now().toString(36).toUpperCase()}`;
        const [created] = await db
          .insert(bookings)
          .values({
            customerId: req.session.userId!,
            vendorId: listing.vendorId,
            listingId: listing.id,
            status: "pending",
            startDate: start,
            endDate: end,
            pickupLocation: input.pickupLocation ?? listing.pickupCity ?? null,
            dropoffLocation: input.dropoffLocation ?? listing.pickupCity ?? null,
            // Daily rate that was actually charged — uses the effective rate
            // after weekly/monthly tier discounts kicked in. daysCount × this
            // == subtotal so historical receipts stay consistent.
            pricePerDay: quote.effectiveDailyRate,
            daysCount: days,
            subtotal: quote.rentalSubtotal,
            cleaningFee: quote.cleaningFee,
            securityDeposit: quote.securityDeposit,
            serviceFee: quote.serviceFee,
            taxes: quote.taxes,
            totalPrice: quote.total,
            platformFee: quote.platformFee,
            vendorPayout: quote.vendorPayout,
            notes: input.notes ?? null,
            confirmationCode,
            metadata: {
              addons: quote.addons,
              addonsSubtotal: quote.addonsSubtotal,
              insurance: quote.insurance,
              insuranceSubtotal: quote.insuranceSubtotal,
              taxRateBps: quote.taxRateBps,
              effectiveDailyRate: quote.effectiveDailyRate,
              postedDailyRate: listing.pricePerDay,
            },
          })
          .returning();
        res.status(201).json({ booking: created, quote });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // Update booking status — customer can cancel; vendor/admin can advance
  const statusSchema = z.object({
    status: z.enum([
      "pending",
      "confirmed",
      "pickup",
      "on_road",
      "return",
      "completed",
      "cancelled",
      "refunded",
    ]),
  });
  app.patch("/api/bookings/:id/status", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const { status } = statusSchema.parse(req.body);
      const [row] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
      if (!row) return res.status(404).json({ message: "Booking not found" });
      const role = req.session.role;
      const isOwnerCustomer = row.customerId === req.session.userId;
      const isAdmin = role === "admin" || role === "superadmin";
      let isOwnerVendor = false;
      if (role === "vendor") {
        const v = await storage.getVendorByUserId(req.session.userId!);
        isOwnerVendor = !!v && v.id === row.vendorId;
      }
      // Customers can only cancel their own
      if (isOwnerCustomer && !isOwnerVendor && !isAdmin && status !== "cancelled") {
        return res.status(403).json({ message: "Customers may only cancel their booking" });
      }
      if (!isOwnerCustomer && !isOwnerVendor && !isAdmin) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const [updated] = await db
        .update(bookings)
        .set({
          status,
          cancelledAt: status === "cancelled" ? new Date() : row.cancelledAt,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, id))
        .returning();

      // Push cancellation upstream IF this is an api_partner listing.
      // Self-service / pickrv_owned bookings are no-ops. We swallow
      // enqueue failures so the API still returns success — the worker
      // retries via the job queue.
      if (status === "cancelled" && row.status !== "cancelled") {
        try {
          const result = await enqueueSupplierBookingJobForBooking(
            id,
            "booking_cancel",
          );
          if (result.enqueued) {
            console.log(
              `[bookings] ${id} cancelled → supplier booking_cancel enqueued`,
            );
          }
        } catch (err) {
          console.error(
            `[bookings] failed to enqueue booking_cancel for ${id}:`,
            err,
          );
        }
      }

      res.json({ booking: updated });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ------------------- Stripe Connect & marketplace -------------------- */

  registerStripeConnectRoutes(app);
  registerPaymentRoutes(app);
  registerStripeWebhookRoutes(app);
  registerInvoiceRoutes(app);
  registerLegalRoutes(app);
  registerComplianceRoutes(app);
  registerVendorPortalRoutes(app);
  registerAdminPortalRoutes(app);
  registerAdminSuppliersRoutes(app);
  registerAdminFleetRoutes(app);

  /* ------------------------ Health (debug) ----------------------------- */

  app.get("/api/health", async (_req, res) => {
    try {
      const result = await db.execute<{ ok: number }>(dsql`select 1 as ok`);
      res.json({ ok: true, db: result.rows?.[0]?.ok === 1 });
    } catch (e) {
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
