import { eq, and, desc, sql as dsql } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  vendors,
  vendorKyc,
  states,
  vehicleCategories,
  vehicleSubcategories,
  listings,
  listingMedia,
  bookings,
  type User,
  type InsertUser,
  type Vendor,
  type InsertVendor,
  type State,
  type Listing,
  type VehicleCategory,
  type PublicUser,
} from "@shared/schema";

export interface IStorage {
  // Users
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(input: InsertUser): Promise<User>;
  updateUser(id: string, patch: Partial<User>): Promise<User | undefined>;

  // States
  listStates(): Promise<State[]>;
  getStateByCode(code: string): Promise<State | undefined>;

  // Categories
  listCategories(): Promise<VehicleCategory[]>;

  // Vendors
  getVendorByUserId(userId: string): Promise<Vendor | undefined>;
  getVendorById(id: string): Promise<Vendor | undefined>;
  createVendor(input: InsertVendor): Promise<Vendor>;

  // Listings
  listListings(opts?: {
    stateCode?: string;
    categorySlug?: string;
    vendorId?: string;
    limit?: number;
  }): Promise<Listing[]>;
  getListingById(id: string): Promise<Listing | undefined>;
}

export class DbStorage implements IStorage {
  // ----- Users -----
  async getUserById(id: string): Promise<User | undefined> {
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return rows[0];
  }

  async createUser(input: InsertUser): Promise<User> {
    const [row] = await db
      .insert(users)
      .values({ ...input, email: input.email.toLowerCase() })
      .returning();
    return row;
  }

  async updateUser(id: string, patch: Partial<User>): Promise<User | undefined> {
    const [row] = await db
      .update(users)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return row;
  }

  // ----- States -----
  async listStates(): Promise<State[]> {
    return db
      .select()
      .from(states)
      .where(eq(states.isActive, true))
      .orderBy(states.name);
  }

  async getStateByCode(code: string): Promise<State | undefined> {
    const rows = await db
      .select()
      .from(states)
      .where(eq(states.code, code.toUpperCase()))
      .limit(1);
    return rows[0];
  }

  // ----- Categories -----
  async listCategories(): Promise<VehicleCategory[]> {
    return db
      .select()
      .from(vehicleCategories)
      .where(eq(vehicleCategories.isActive, true))
      .orderBy(vehicleCategories.sortOrder);
  }

  // ----- Vendors -----
  async getVendorByUserId(userId: string): Promise<Vendor | undefined> {
    const rows = await db
      .select()
      .from(vendors)
      .where(eq(vendors.userId, userId))
      .limit(1);
    return rows[0];
  }

  async getVendorById(id: string): Promise<Vendor | undefined> {
    const rows = await db.select().from(vendors).where(eq(vendors.id, id)).limit(1);
    return rows[0];
  }

  async createVendor(input: InsertVendor): Promise<Vendor> {
    const [row] = await db.insert(vendors).values(input).returning();
    return row;
  }

  // ----- Listings -----
  async listListings(opts: {
    stateCode?: string;
    categorySlug?: string;
    vendorId?: string;
    limit?: number;
  } = {}): Promise<Listing[]> {
    const conds = [eq(listings.status, "active" as const)];
    if (opts.stateCode) conds.push(eq(listings.stateCode, opts.stateCode.toUpperCase()));
    if (opts.vendorId) conds.push(eq(listings.vendorId, opts.vendorId));

    let q = db
      .select()
      .from(listings)
      .where(and(...conds))
      .orderBy(desc(listings.isFeatured), desc(listings.createdAt));

    if (opts.categorySlug) {
      const [cat] = await db
        .select({ id: vehicleCategories.id })
        .from(vehicleCategories)
        .where(eq(vehicleCategories.slug, opts.categorySlug))
        .limit(1);
      if (cat) {
        return db
          .select()
          .from(listings)
          .where(and(...conds, eq(listings.categoryId, cat.id)))
          .orderBy(desc(listings.isFeatured), desc(listings.createdAt))
          .limit(opts.limit ?? 100);
      }
    }

    if (opts.limit) {
      return q.limit(opts.limit);
    }
    return q;
  }

  async getListingById(id: string): Promise<Listing | undefined> {
    const rows = await db.select().from(listings).where(eq(listings.id, id)).limit(1);
    return rows[0];
  }

  // ----- Counts (for stats) -----
  async getStateListingCount(code: string): Promise<number> {
    const rows = await db
      .select({ c: dsql<number>`count(*)::int` })
      .from(listings)
      .where(and(eq(listings.stateCode, code), eq(listings.status, "active" as const)));
    return rows[0]?.c ?? 0;
  }
}

export const storage = new DbStorage();

export function publicUser(u: User): PublicUser {
  const { passwordHash: _omit, ...rest } = u;
  return rest;
}
