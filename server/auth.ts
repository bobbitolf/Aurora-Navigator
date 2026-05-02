import bcrypt from "bcryptjs";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import type { Request, Response, NextFunction, RequestHandler } from "express";
import { pool } from "./db";
import type { UserRole, PublicUser } from "@shared/schema";

const SALT_ROUNDS = 10;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

declare module "express-session" {
  interface SessionData {
    userId?: string;
    role?: UserRole;
  }
}

const PgStore = connectPgSimple(session);

export function buildSessionMiddleware(): RequestHandler {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set");
  }

  const isProd = process.env.NODE_ENV === "production";

  return session({
    store: new PgStore({
      pool,
      tableName: "sessions",
      createTableIfMissing: false,
    }),
    name: "pickrv.sid",
    secret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
    },
  });
}

/* ============================================================================
 * MIDDLEWARE
 * ========================================================================== */

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req, res, next) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (!req.session.role || !roles.includes(req.session.role)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    next();
  };
}

/* ============================================================================
 * HELPERS
 * ========================================================================== */

export function toPublicUser(
  user: PublicUser & { passwordHash?: string },
): PublicUser {
  const { passwordHash: _omit, ...rest } = user as PublicUser & { passwordHash?: string };
  return rest;
}
