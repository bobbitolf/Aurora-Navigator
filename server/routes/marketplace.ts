import type { Express, Request, Response } from "express";
import { z } from "zod";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql as dsql } from "drizzle-orm";
import { db } from "../db";
import {
  bookings,
  favorites,
  listingMedia,
  listings,
  messages,
  reviews,
  states,
  vehicleCategories,
  vendors,
  users,
  type Listing,
} from "@shared/schema";
import { requireAuth } from "../auth";

function handleError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    return res.status(400).json({ message: "Validation failed", errors: err.errors });
  }
  const e = err as { message?: string; status?: number };
  console.error("[marketplace error]", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

/* -------------------------------------------------------------------------- */
/* Listings — search + filter + sort + featured + detail                      */
/* -------------------------------------------------------------------------- */

const listingSearchSchema = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  state: z.string().length(2).optional(),
  category: z.string().min(1).max(40).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  featured: z.coerce.boolean().optional(),
  sort: z.enum(["price_asc", "price_desc", "rating", "newest"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export function registerMarketplaceRoutes(app: Express) {
  /* ---------- Listings: search & filters --------------------------------- */
  app.get("/api/listings/search", async (req: Request, res: Response) => {
    try {
      const params = listingSearchSchema.parse(req.query);
      const conds = [eq(listings.status, "active" as const)];

      if (params.state) conds.push(eq(listings.stateCode, params.state.toUpperCase()));
      if (params.category) {
        const [cat] = await db
          .select({ id: vehicleCategories.id })
          .from(vehicleCategories)
          .where(eq(vehicleCategories.slug, params.category))
          .limit(1);
        if (!cat) return res.json({ listings: [] });
        conds.push(eq(listings.categoryId, cat.id));
      }
      if (params.minPrice !== undefined) {
        conds.push(gte(listings.pricePerDay, params.minPrice * 100));
      }
      if (params.maxPrice !== undefined) {
        conds.push(lte(listings.pricePerDay, params.maxPrice * 100));
      }
      if (params.minRating !== undefined) {
        conds.push(gte(listings.rating, String(params.minRating)));
      }
      if (params.featured) conds.push(eq(listings.isFeatured, true));
      if (params.q) {
        const like = `%${params.q}%`;
        conds.push(
          or(
            ilike(listings.title, like),
            ilike(listings.make, like),
            ilike(listings.model, like),
            ilike(listings.pickupCity, like),
          )!,
        );
      }

      let orderBy;
      switch (params.sort) {
        case "price_asc":
          orderBy = [asc(listings.pricePerDay)];
          break;
        case "price_desc":
          orderBy = [desc(listings.pricePerDay)];
          break;
        case "rating":
          orderBy = [desc(listings.rating), desc(listings.reviewCount)];
          break;
        case "newest":
          orderBy = [desc(listings.createdAt)];
          break;
        default:
          orderBy = [desc(listings.isFeatured), desc(listings.rating), desc(listings.createdAt)];
      }

      const rows = await db
        .select({
          listing: listings,
          coverUrl: dsql<string | null>`(
            SELECT url FROM ${listingMedia}
            WHERE ${listingMedia.listingId} = ${listings.id} AND ${listingMedia.isCover} = true
            ORDER BY ${listingMedia.sortOrder} ASC LIMIT 1
          )`,
          vendorName: vendors.businessName,
          stateName: states.name,
          stateAccentColor: states.accentColor,
          categorySlug: vehicleCategories.slug,
          categoryName: vehicleCategories.name,
        })
        .from(listings)
        .leftJoin(vendors, eq(vendors.id, listings.vendorId))
        .leftJoin(states, eq(states.code, listings.stateCode))
        .leftJoin(vehicleCategories, eq(vehicleCategories.id, listings.categoryId))
        .where(and(...conds))
        .orderBy(...orderBy)
        .limit(params.limit ?? 60);

      res.json({ listings: rows.map(serializeListingRow) });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ---------- Listings: featured ----------------------------------------- */
  app.get("/api/listings/featured", async (_req: Request, res: Response) => {
    try {
      const rows = await db
        .select({
          listing: listings,
          coverUrl: dsql<string | null>`(
            SELECT url FROM ${listingMedia}
            WHERE ${listingMedia.listingId} = ${listings.id} AND ${listingMedia.isCover} = true
            ORDER BY ${listingMedia.sortOrder} ASC LIMIT 1
          )`,
          vendorName: vendors.businessName,
          stateName: states.name,
          stateAccentColor: states.accentColor,
          categorySlug: vehicleCategories.slug,
          categoryName: vehicleCategories.name,
        })
        .from(listings)
        .leftJoin(vendors, eq(vendors.id, listings.vendorId))
        .leftJoin(states, eq(states.code, listings.stateCode))
        .leftJoin(vehicleCategories, eq(vehicleCategories.id, listings.categoryId))
        .where(and(eq(listings.status, "active" as const), eq(listings.isFeatured, true)))
        .orderBy(desc(listings.rating), desc(listings.createdAt))
        .limit(12);
      res.json({ listings: rows.map(serializeListingRow) });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ---------- Listings: detail (with media + vendor + reviews + state) --- */
  app.get("/api/listings/:id/detail", async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const [row] = await db
        .select({
          listing: listings,
          vendorId: vendors.id,
          vendorName: vendors.businessName,
          vendorSlug: vendors.slug,
          vendorRating: vendors.rating,
          vendorReviewCount: vendors.reviewCount,
          vendorLogoUrl: vendors.logoUrl,
          vendorCity: vendors.city,
          stateCode: states.code,
          stateName: states.name,
          stateAccentColor: states.accentColor,
          categorySlug: vehicleCategories.slug,
          categoryName: vehicleCategories.name,
          categoryAccentColor: vehicleCategories.accentColor,
          categoryIcon: vehicleCategories.iconName,
        })
        .from(listings)
        .leftJoin(vendors, eq(vendors.id, listings.vendorId))
        .leftJoin(states, eq(states.code, listings.stateCode))
        .leftJoin(vehicleCategories, eq(vehicleCategories.id, listings.categoryId))
        .where(eq(listings.id, id))
        .limit(1);

      if (!row) return res.status(404).json({ message: "Listing not found" });

      const [media, reviewRows] = await Promise.all([
        db
          .select()
          .from(listingMedia)
          .where(eq(listingMedia.listingId, id))
          .orderBy(desc(listingMedia.isCover), asc(listingMedia.sortOrder)),
        db
          .select({
            id: reviews.id,
            rating: reviews.rating,
            title: reviews.title,
            body: reviews.body,
            vendorReply: reviews.vendorReply,
            createdAt: reviews.createdAt,
            customerId: reviews.customerId,
            customerName: users.fullName,
            customerAvatar: users.avatarUrl,
          })
          .from(reviews)
          .leftJoin(users, eq(users.id, reviews.customerId))
          .where(and(eq(reviews.listingId, id), eq(reviews.isPublished, true)))
          .orderBy(desc(reviews.createdAt))
          .limit(20),
      ]);

      // increment view count (fire & forget)
      db.update(listings).set({ viewCount: dsql`${listings.viewCount} + 1` }).where(eq(listings.id, id)).execute().catch(() => {});

      res.json({
        listing: serializePublicListing(row.listing),
        media,
        vendor: {
          id: row.vendorId,
          name: row.vendorName,
          slug: row.vendorSlug,
          rating: row.vendorRating,
          reviewCount: row.vendorReviewCount,
          logoUrl: row.vendorLogoUrl,
          city: row.vendorCity,
        },
        state: row.stateCode
          ? { code: row.stateCode, name: row.stateName, accentColor: row.stateAccentColor }
          : null,
        category: row.categorySlug
          ? {
              slug: row.categorySlug,
              name: row.categoryName,
              accentColor: row.categoryAccentColor,
              iconName: row.categoryIcon,
            }
          : null,
        reviews: reviewRows,
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* -------------------------------------------------------------------------- */
  /* Featured states                                                            */
  /* -------------------------------------------------------------------------- */
  app.get("/api/states/featured", async (_req: Request, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(states)
        .where(and(eq(states.isActive, true), gte(states.listingsCount, 1)))
        .orderBy(desc(states.listingsCount))
        .limit(12);
      res.json({ states: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* -------------------------------------------------------------------------- */
  /* Favorites (customer only — but allow any auth user)                        */
  /* -------------------------------------------------------------------------- */
  app.get("/api/favorites", requireAuth, async (req: Request, res: Response) => {
    try {
      const rows = await db
        .select({
          favorite: favorites,
          listing: listings,
          coverUrl: dsql<string | null>`(
            SELECT url FROM ${listingMedia}
            WHERE ${listingMedia.listingId} = ${listings.id} AND ${listingMedia.isCover} = true
            ORDER BY ${listingMedia.sortOrder} ASC LIMIT 1
          )`,
          vendorName: vendors.businessName,
          stateName: states.name,
          stateAccentColor: states.accentColor,
          categorySlug: vehicleCategories.slug,
          categoryName: vehicleCategories.name,
        })
        .from(favorites)
        .innerJoin(listings, eq(listings.id, favorites.listingId))
        .leftJoin(vendors, eq(vendors.id, listings.vendorId))
        .leftJoin(states, eq(states.code, listings.stateCode))
        .leftJoin(vehicleCategories, eq(vehicleCategories.id, listings.categoryId))
        .where(eq(favorites.userId, req.session.userId!))
        .orderBy(desc(favorites.createdAt));
      res.json({ favorites: rows.map((r) => serializeListingRow(r)) });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post("/api/favorites/:listingId", requireAuth, async (req: Request, res: Response) => {
    try {
      const listingId = String(req.params.listingId);
      const [exists] = await db.select().from(listings).where(eq(listings.id, listingId)).limit(1);
      if (!exists) return res.status(404).json({ message: "Listing not found" });
      await db
        .insert(favorites)
        .values({ userId: req.session.userId!, listingId })
        .onConflictDoNothing();
      res.json({ ok: true });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.delete("/api/favorites/:listingId", requireAuth, async (req: Request, res: Response) => {
    try {
      const listingId = String(req.params.listingId);
      await db
        .delete(favorites)
        .where(and(eq(favorites.userId, req.session.userId!), eq(favorites.listingId, listingId)));
      res.json({ ok: true });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* -------------------------------------------------------------------------- */
  /* Reviews                                                                     */
  /* -------------------------------------------------------------------------- */
  app.get("/api/listings/:id/reviews", async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const rows = await db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          title: reviews.title,
          body: reviews.body,
          vendorReply: reviews.vendorReply,
          createdAt: reviews.createdAt,
          customerName: users.fullName,
          customerAvatar: users.avatarUrl,
        })
        .from(reviews)
        .leftJoin(users, eq(users.id, reviews.customerId))
        .where(and(eq(reviews.listingId, id), eq(reviews.isPublished, true)))
        .orderBy(desc(reviews.createdAt))
        .limit(50);
      res.json({ reviews: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  const createReviewSchema = z.object({
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().max(120).optional(),
    body: z.string().trim().max(2000).optional(),
  });

  app.post("/api/bookings/:id/review", requireAuth, async (req: Request, res: Response) => {
    try {
      const bookingId = String(req.params.id);
      const input = createReviewSchema.parse(req.body);
      const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
      if (!booking) return res.status(404).json({ message: "Booking not found" });
      if (booking.customerId !== req.session.userId) {
        return res.status(403).json({ message: "Only the customer can review this booking" });
      }
      if (!["completed", "return"].includes(booking.status)) {
        return res.status(400).json({ message: "Booking must be completed before reviewing" });
      }
      const existing = await db
        .select()
        .from(reviews)
        .where(eq(reviews.bookingId, bookingId))
        .limit(1);
      if (existing.length > 0) {
        return res.status(409).json({ message: "Review already submitted for this booking" });
      }
      const [created] = await db
        .insert(reviews)
        .values({
          bookingId,
          listingId: booking.listingId,
          vendorId: booking.vendorId,
          customerId: booking.customerId,
          rating: input.rating,
          title: input.title ?? null,
          body: input.body ?? null,
        })
        .returning();

      // Update aggregate listing rating
      const [agg] = await db
        .select({
          avg: dsql<number>`COALESCE(AVG(${reviews.rating})::numeric, 0)`,
          cnt: dsql<number>`COUNT(*)::int`,
        })
        .from(reviews)
        .where(and(eq(reviews.listingId, booking.listingId), eq(reviews.isPublished, true)));
      await db
        .update(listings)
        .set({ rating: String(Number(agg?.avg ?? 0).toFixed(2)), reviewCount: agg?.cnt ?? 0 })
        .where(eq(listings.id, booking.listingId));
      res.status(201).json({ review: created });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/reviews/mine", requireAuth, async (req: Request, res: Response) => {
    try {
      const rows = await db
        .select({
          review: reviews,
          listingId: listings.id,
          listingTitle: listings.title,
          listingCover: dsql<string | null>`(
            SELECT url FROM ${listingMedia}
            WHERE ${listingMedia.listingId} = ${listings.id} AND ${listingMedia.isCover} = true
            ORDER BY ${listingMedia.sortOrder} ASC LIMIT 1
          )`,
          vendorName: vendors.businessName,
        })
        .from(reviews)
        .leftJoin(listings, eq(listings.id, reviews.listingId))
        .leftJoin(vendors, eq(vendors.id, reviews.vendorId))
        .where(eq(reviews.customerId, req.session.userId!))
        .orderBy(desc(reviews.createdAt))
        .limit(60);
      res.json({ reviews: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* -------------------------------------------------------------------------- */
  /* Messages — polling-based chat                                              */
  /* -------------------------------------------------------------------------- */
  app.get("/api/messages/threads", requireAuth, async (req: Request, res: Response) => {
    try {
      const uid = req.session.userId!;
      // Find latest message per counterparty for current user
      const rows = await db.execute<{
        other_user_id: string;
        other_user_name: string | null;
        other_user_avatar: string | null;
        last_body: string;
        last_at: Date;
        unread_count: number;
      }>(dsql`
        WITH msg AS (
          SELECT
            CASE WHEN m.from_user_id = ${uid} THEN m.to_user_id ELSE m.from_user_id END AS other_user_id,
            m.body AS last_body,
            m.created_at AS last_at,
            ROW_NUMBER() OVER (
              PARTITION BY CASE WHEN m.from_user_id = ${uid} THEN m.to_user_id ELSE m.from_user_id END
              ORDER BY m.created_at DESC
            ) AS rn
          FROM messages m
          WHERE m.from_user_id = ${uid} OR m.to_user_id = ${uid}
        ),
        unread AS (
          SELECT m.from_user_id AS other_user_id, COUNT(*)::int AS unread_count
          FROM messages m
          WHERE m.to_user_id = ${uid} AND m.read_at IS NULL
          GROUP BY m.from_user_id
        )
        SELECT msg.other_user_id, u.full_name AS other_user_name, u.avatar_url AS other_user_avatar,
               msg.last_body, msg.last_at, COALESCE(unread.unread_count, 0) AS unread_count
        FROM msg
        LEFT JOIN users u ON u.id = msg.other_user_id
        LEFT JOIN unread ON unread.other_user_id = msg.other_user_id
        WHERE msg.rn = 1
        ORDER BY msg.last_at DESC
        LIMIT 50
      `);
      res.json({
        threads: rows.rows.map((r) => ({
          otherUserId: r.other_user_id,
          otherUserName: r.other_user_name,
          otherUserAvatar: r.other_user_avatar,
          lastBody: r.last_body,
          lastAt: r.last_at,
          unreadCount: Number(r.unread_count ?? 0),
        })),
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/messages/with/:userId", requireAuth, async (req: Request, res: Response) => {
    try {
      const otherId = String(req.params.userId);
      const uid = req.session.userId!;
      const rows = await db
        .select()
        .from(messages)
        .where(
          or(
            and(eq(messages.fromUserId, uid), eq(messages.toUserId, otherId)),
            and(eq(messages.fromUserId, otherId), eq(messages.toUserId, uid)),
          ),
        )
        .orderBy(asc(messages.createdAt))
        .limit(200);

      // Mark inbound messages as read
      await db
        .update(messages)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(messages.fromUserId, otherId),
            eq(messages.toUserId, uid),
            dsql`${messages.readAt} IS NULL`,
          ),
        );

      res.json({ messages: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  const sendMessageSchema = z.object({
    toUserId: z.string().min(1),
    body: z.string().trim().min(1).max(2000),
    bookingId: z.string().optional(),
  });

  app.post("/api/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const input = sendMessageSchema.parse(req.body);
      const [target] = await db.select().from(users).where(eq(users.id, input.toUserId)).limit(1);
      if (!target) return res.status(404).json({ message: "Recipient not found" });
      const [created] = await db
        .insert(messages)
        .values({
          fromUserId: req.session.userId!,
          toUserId: input.toUserId,
          body: input.body,
          bookingId: input.bookingId ?? null,
        })
        .returning();
      res.status(201).json({ message: created });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* -------------------------------------------------------------------------- */
  /* Vendor public profile                                                      */
  /* -------------------------------------------------------------------------- */
  app.get("/api/vendors/:id/public", async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const [vendor] = await db
        .select({
          id: vendors.id,
          name: vendors.businessName,
          slug: vendors.slug,
          description: vendors.description,
          city: vendors.city,
          stateCode: vendors.stateCode,
          rating: vendors.rating,
          reviewCount: vendors.reviewCount,
          listingsCount: vendors.listingsCount,
          logoUrl: vendors.logoUrl,
          coverImageUrl: vendors.coverImageUrl,
        })
        .from(vendors)
        .where(eq(vendors.id, id))
        .limit(1);
      if (!vendor) return res.status(404).json({ message: "Vendor not found" });

      const list = await db
        .select({
          listing: listings,
          coverUrl: dsql<string | null>`(
            SELECT url FROM ${listingMedia}
            WHERE ${listingMedia.listingId} = ${listings.id} AND ${listingMedia.isCover} = true
            ORDER BY ${listingMedia.sortOrder} ASC LIMIT 1
          )`,
          vendorName: vendors.businessName,
          stateName: states.name,
          stateAccentColor: states.accentColor,
          categorySlug: vehicleCategories.slug,
          categoryName: vehicleCategories.name,
        })
        .from(listings)
        .leftJoin(vendors, eq(vendors.id, listings.vendorId))
        .leftJoin(states, eq(states.code, listings.stateCode))
        .leftJoin(vehicleCategories, eq(vehicleCategories.id, listings.categoryId))
        .where(and(eq(listings.vendorId, id), eq(listings.status, "active" as const)))
        .orderBy(desc(listings.isFeatured), desc(listings.rating))
        .limit(20);

      res.json({ vendor, listings: list.map(serializeListingRow) });
    } catch (err) {
      handleError(res, err);
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Serializers                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Public-facing listing DTO. The shape is the explicit subset of `Listing`
 * fields that customers and unauthenticated visitors are allowed to see.
 *
 * Internal columns deliberately omitted — these are operational details that
 * leak business model information to competitors and have no consumer value:
 *   - `tier` (self_service | api_partner | pickrv_owned)
 *   - `externalSource` / `externalId` (third-party feed identifiers)
 *   - `fleetAssetId` (link to PickRV-owned `fleet_assets` row)
 */
export type PublicListing = Pick<
  Listing,
  | "id"
  | "vendorId"
  | "stateCode"
  | "categoryId"
  | "subcategoryId"
  | "title"
  | "slug"
  | "description"
  | "year"
  | "make"
  | "model"
  | "pricePerDay"
  | "pricePerWeek"
  | "pricePerMonth"
  | "cleaningFee"
  | "securityDeposit"
  | "mileageIncluded"
  | "extraMileRate"
  | "minRentalDays"
  | "maxRentalDays"
  | "pickupCity"
  | "pickupAddress"
  | "pickupLatitude"
  | "pickupLongitude"
  | "amenities"
  | "specs"
  | "status"
  | "isFeatured"
  | "rating"
  | "reviewCount"
  | "bookingsCount"
  | "viewCount"
  | "createdAt"
  | "updatedAt"
>;

export function serializePublicListing(listing: Listing): PublicListing;
export function serializePublicListing(listing: null | undefined): null;
export function serializePublicListing(
  listing: Listing | null | undefined,
): PublicListing | null;
export function serializePublicListing(
  listing: Listing | null | undefined,
): PublicListing | null {
  if (!listing) return null;
  return {
    id: listing.id,
    vendorId: listing.vendorId,
    stateCode: listing.stateCode,
    categoryId: listing.categoryId,
    subcategoryId: listing.subcategoryId,
    title: listing.title,
    slug: listing.slug,
    description: listing.description,
    year: listing.year,
    make: listing.make,
    model: listing.model,
    pricePerDay: listing.pricePerDay,
    pricePerWeek: listing.pricePerWeek,
    pricePerMonth: listing.pricePerMonth,
    cleaningFee: listing.cleaningFee,
    securityDeposit: listing.securityDeposit,
    mileageIncluded: listing.mileageIncluded,
    extraMileRate: listing.extraMileRate,
    minRentalDays: listing.minRentalDays,
    maxRentalDays: listing.maxRentalDays,
    pickupCity: listing.pickupCity,
    pickupAddress: listing.pickupAddress,
    pickupLatitude: listing.pickupLatitude,
    pickupLongitude: listing.pickupLongitude,
    amenities: listing.amenities,
    specs: listing.specs,
    status: listing.status,
    isFeatured: listing.isFeatured,
    rating: listing.rating,
    reviewCount: listing.reviewCount,
    bookingsCount: listing.bookingsCount,
    viewCount: listing.viewCount,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
  };
}

interface ListingRowJoin {
  listing: Listing;
  coverUrl?: string | null;
  vendorName?: string | null;
  stateName?: string | null;
  stateAccentColor?: string | null;
  categorySlug?: string | null;
  categoryName?: string | null;
}

function serializeListingRow(row: ListingRowJoin) {
  return {
    ...serializePublicListing(row.listing),
    coverUrl: row.coverUrl ?? null,
    vendorName: row.vendorName ?? null,
    stateName: row.stateName ?? null,
    stateAccentColor: row.stateAccentColor ?? null,
    categorySlug: row.categorySlug ?? null,
    categoryName: row.categoryName ?? null,
  };
}
