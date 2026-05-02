import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "./db";
import {
  registerUserSchema,
  loginSchema,
  vendors,
  type UserRole,
} from "@shared/schema";
import { storage, publicUser } from "./storage";
import {
  buildSessionMiddleware,
  hashPassword,
  verifyPassword,
  requireAuth,
  requireRole,
} from "./auth";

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

      // Auto-create empty vendor record for vendor signups
      if (role === "vendor") {
        await db.insert(vendors).values({
          userId: user.id,
          businessName: input.fullName ?? input.email.split("@")[0],
          slug: `vendor-${user.id.slice(0, 8)}`,
          contactEmail: input.email,
        });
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
      res.json({ listings: list });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/listings/:id", async (req: Request, res: Response) => {
    try {
      const listing = await storage.getListingById(String(req.params.id));
      if (!listing) return res.status(404).json({ message: "Listing not found" });
      res.json({ listing });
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

  /* ------------------------ Health (debug) ----------------------------- */

  app.get("/api/health", async (_req, res) => {
    try {
      const result = await db.execute<{ ok: number }>("select 1 as ok" as any);
      res.json({ ok: true, db: result.rows?.[0]?.ok === 1 });
    } catch (e) {
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
