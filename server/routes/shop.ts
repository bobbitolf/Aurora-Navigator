/**
 * Shop routes — Equipment Store + Per-State Print-on-Demand Merch.
 *
 * Endpoints:
 *   Public catalog:
 *     GET  /api/shop/products              ?category&saleType&q&featured&limit
 *     GET  /api/shop/products/featured
 *     GET  /api/shop/products/:id
 *     GET  /api/shop/merch/designs         ?state&theme&q&limit
 *     GET  /api/shop/merch/designs/:id
 *     GET  /api/shop/merch/states/:code
 *
 *   Orders (customer):
 *     POST /api/shop/orders                {checkout payload}
 *     POST /api/shop/orders/:id/payment-intent
 *     GET  /api/shop/orders/mine
 *     GET  /api/shop/orders/:id
 *
 *   Admin:
 *     GET  /api/admin/shop/products
 *     GET  /api/admin/shop/orders
 *     GET  /api/admin/shop/merch/designs
 *
 * Money fields throughout are integer cents.
 */
import crypto from "node:crypto";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { and, asc, desc, eq, ilike, inArray, or, sql as dsql } from "drizzle-orm";
import { db } from "../db";
import {
  products,
  merchDesigns,
  merchProducts,
  orders,
  orderItems,
  states,
  vendors,
  users,
  cartItemSchema,
  checkoutSchema,
  type CartItemInput,
  type Order,
  type OrderItem,
} from "@shared/schema";
import { requireAuth, requireRole } from "../auth";
import { getStripeClient } from "../services/stripe";

const TAX_RATE = 0.0825; // flat 8.25% sales tax for v1

/**
 * Guest order access token. Signed with SESSION_SECRET so we don't have to add
 * a column on `orders` and so the token is stateless. Returned at order
 * creation; mobile clients keep it in route params and pass it to follow-up
 * read / payment-intent / confirm-demo calls when the customer is a guest.
 */
function signGuestOrderToken(orderId: string, customerEmail: string): string {
  const secret = process.env.SESSION_SECRET ?? "pickrv-dev-session-secret";
  return crypto
    .createHmac("sha256", secret)
    .update(`${orderId}:${customerEmail.toLowerCase()}`)
    .digest("base64url")
    .slice(0, 32);
}

function getGuestToken(req: Request): string | null {
  const q = (req.query.token ?? req.query.t) as string | undefined;
  const h = req.header("x-order-token");
  return (q || h || null) || null;
}

function authorizeOrderAccess(req: Request, order: { id: string; customerId: string | null; customerEmail: string }) {
  const userId = req.session.userId;
  const role = req.session.role;
  const isAdmin = role === "admin" || role === "superadmin";
  const isOwner = !!userId && order.customerId === userId;
  if (isAdmin || isOwner) return { ok: true as const };
  const token = getGuestToken(req);
  if (token) {
    const expected = signGuestOrderToken(order.id, order.customerEmail);
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { ok: true as const };
    }
  }
  return { ok: false as const };
}

function handleError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    return res.status(400).json({ message: "Validation failed", errors: err.errors });
  }
  const e = err as { message?: string; status?: number };
  console.error("[shop error]", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

function generateOrderNumber(): string {
  const date = new Date();
  const yyyymmdd = date.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `PR-${yyyymmdd}-${rand}`;
}

/* -------------------------------------------------------------------------- */
/* Cart pricing                                                                */
/* -------------------------------------------------------------------------- */

interface PricedItem {
  itemType: "equipment" | "merch";
  productId?: string | null;
  merchProductId?: string | null;
  designId?: string | null;
  title: string;
  variantLabel: string | null;
  size: string | null;
  color: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  shipping: number;
  rentalDays: number | null;
}

async function priceCartItems(items: CartItemInput[]): Promise<PricedItem[]> {
  const productIds = items.filter((i) => i.itemType === "equipment").map((i) => i.productId);
  const merchIds = items.filter((i) => i.itemType === "merch").map((i) => i.merchProductId);

  const productRows = productIds.length
    ? await db.select().from(products).where(inArray(products.id, productIds))
    : [];
  const merchRows = merchIds.length
    ? await db.select().from(merchProducts).where(inArray(merchProducts.id, merchIds))
    : [];
  const designRows = merchRows.length
    ? await db
        .select()
        .from(merchDesigns)
        .where(inArray(merchDesigns.id, merchRows.map((r) => r.designId)))
    : [];

  const productMap = new Map(productRows.map((r) => [r.id, r]));
  const merchMap = new Map(merchRows.map((r) => [r.id, r]));
  const designMap = new Map(designRows.map((r) => [r.id, r]));

  const out: PricedItem[] = [];
  for (const item of items) {
    if (item.itemType === "equipment") {
      const p = productMap.get(item.productId);
      if (!p) throw Object.assign(new Error(`Product not found: ${item.productId}`), { status: 404 });
      if (!p.isActive) throw Object.assign(new Error(`Product unavailable: ${p.title}`), { status: 409 });

      const isRent = p.saleType === "rent" || (p.saleType === "both" && (item.rentalDays ?? 0) > 0);
      let unitPrice: number;
      let variantLabel: string | null;
      let rentalDays: number | null = null;

      if (isRent) {
        if (!p.pricePerDay) throw Object.assign(new Error(`Product is not rentable: ${p.title}`), { status: 409 });
        rentalDays = item.rentalDays ?? 1;
        unitPrice = p.pricePerDay * rentalDays;
        variantLabel = `Rental · ${rentalDays} day${rentalDays === 1 ? "" : "s"}`;
      } else {
        if (!p.price) throw Object.assign(new Error(`Product is not for sale: ${p.title}`), { status: 409 });
        unitPrice = p.price;
        variantLabel = "Buy";
      }

      out.push({
        itemType: "equipment",
        productId: p.id,
        merchProductId: null,
        designId: null,
        title: p.title,
        variantLabel,
        size: null,
        color: null,
        imageUrl: p.coverUrl,
        unitPrice,
        quantity: item.quantity,
        lineTotal: unitPrice * item.quantity,
        shipping: (p.shippingCost ?? 0) * item.quantity,
        rentalDays,
      });
    } else {
      const mp = merchMap.get(item.merchProductId);
      if (!mp) throw Object.assign(new Error(`Merch SKU not found: ${item.merchProductId}`), { status: 404 });
      if (!mp.isActive) throw Object.assign(new Error(`Merch unavailable`), { status: 409 });
      const design = designMap.get(mp.designId);
      const sizes = (mp.sizes ?? []) as string[];
      if (sizes.length && !sizes.includes(item.size)) {
        throw Object.assign(new Error(`Size ${item.size} not offered`), { status: 409 });
      }
      const title = design ? `${design.title} — ${mp.productType}` : mp.productType;
      out.push({
        itemType: "merch",
        productId: null,
        merchProductId: mp.id,
        designId: mp.designId,
        title,
        variantLabel: `${mp.color} · ${item.size}`,
        size: item.size,
        color: mp.color,
        imageUrl: mp.mockupUrl,
        unitPrice: mp.price,
        quantity: item.quantity,
        lineTotal: mp.price * item.quantity,
        shipping: mp.shippingCost * item.quantity,
        rentalDays: null,
      });
    }
  }
  return out;
}

function totalsFor(items: PricedItem[]) {
  const subtotal = items.reduce((s, it) => s + it.lineTotal, 0);
  const shipping = items.reduce((s, it) => s + it.shipping, 0);
  const tax = Math.round(subtotal * TAX_RATE);
  const total = subtotal + shipping + tax;
  return { subtotal, shipping, tax, total };
}

/* -------------------------------------------------------------------------- */

const productListSchema = z.object({
  category: z.string().min(1).max(40).optional(),
  saleType: z.enum(["rent", "buy", "both"]).optional(),
  q: z.string().trim().min(1).max(120).optional(),
  featured: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

const merchListSchema = z.object({
  state: z.string().length(2).optional(),
  theme: z.string().min(1).max(60).optional(),
  q: z.string().trim().min(1).max(120).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  global: z.coerce.boolean().optional(),
});

const cartPriceSchema = z.object({
  items: z.array(cartItemSchema).min(1).max(50),
});

export function registerShopRoutes(app: Express) {
  /* ---------------- Equipment products ---------------------------------- */

  app.get("/api/shop/products", async (req: Request, res: Response) => {
    try {
      const params = productListSchema.parse(req.query);
      const conds = [eq(products.isActive, true)];
      if (params.category) conds.push(eq(products.storeCategory, params.category as any));
      if (params.saleType) conds.push(eq(products.saleType, params.saleType));
      if (params.featured) conds.push(eq(products.isFeatured, true));
      if (params.q) {
        const like = `%${params.q}%`;
        conds.push(or(ilike(products.title, like), ilike(products.brand, like))!);
      }
      const rows = await db
        .select({
          id: products.id,
          vendorId: products.vendorId,
          storeCategory: products.storeCategory,
          saleType: products.saleType,
          title: products.title,
          slug: products.slug,
          brand: products.brand,
          pricePerDay: products.pricePerDay,
          price: products.price,
          deposit: products.deposit,
          shippingCost: products.shippingCost,
          stock: products.stock,
          coverUrl: products.coverUrl,
          rating: products.rating,
          reviewCount: products.reviewCount,
          isFeatured: products.isFeatured,
          iconName: products.iconName,
          accentColor: products.accentColor,
          vendorName: vendors.businessName,
        })
        .from(products)
        .leftJoin(vendors, eq(products.vendorId, vendors.id))
        .where(and(...conds))
        .orderBy(desc(products.isFeatured), asc(products.title))
        .limit(params.limit ?? 60);
      res.json({ products: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/shop/products/featured", async (_req: Request, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(products)
        .where(and(eq(products.isActive, true), eq(products.isFeatured, true)))
        .orderBy(asc(products.title))
        .limit(12);
      res.json({ products: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/shop/products/:id", async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const [row] = await db
        .select({
          product: products,
          vendorName: vendors.businessName,
          vendorSlug: vendors.slug,
        })
        .from(products)
        .leftJoin(vendors, eq(products.vendorId, vendors.id))
        .where(eq(products.id, id))
        .limit(1);
      if (!row) return res.status(404).json({ message: "Product not found" });
      res.json({ product: { ...row.product, vendorName: row.vendorName, vendorSlug: row.vendorSlug } });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ---------------- Merch designs --------------------------------------- */

  app.get("/api/shop/merch/designs", async (req: Request, res: Response) => {
    try {
      const params = merchListSchema.parse(req.query);
      const conds = [eq(merchDesigns.isActive, true)];
      if (params.state) conds.push(eq(merchDesigns.stateCode, params.state.toUpperCase()));
      if (params.global) conds.push(dsql`${merchDesigns.stateCode} IS NULL`);
      if (params.theme) conds.push(eq(merchDesigns.theme, params.theme));
      if (params.q) {
        const like = `%${params.q}%`;
        conds.push(or(ilike(merchDesigns.title, like), ilike(merchDesigns.theme, like))!);
      }
      const rows = await db
        .select({
          id: merchDesigns.id,
          stateCode: merchDesigns.stateCode,
          title: merchDesigns.title,
          slug: merchDesigns.slug,
          theme: merchDesigns.theme,
          description: merchDesigns.description,
          imageUrl: merchDesigns.imageUrl,
          backImageUrl: merchDesigns.backImageUrl,
          palette: merchDesigns.palette,
          tags: merchDesigns.tags,
          sortOrder: merchDesigns.sortOrder,
          stateName: states.name,
          stateAccentColor: states.accentColor,
        })
        .from(merchDesigns)
        .leftJoin(states, eq(merchDesigns.stateCode, states.code))
        .where(and(...conds))
        .orderBy(asc(merchDesigns.sortOrder), asc(merchDesigns.title))
        .limit(params.limit ?? 100);
      res.json({ designs: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/shop/merch/designs/:id", async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const [design] = await db
        .select({
          design: merchDesigns,
          stateName: states.name,
          stateAccentColor: states.accentColor,
        })
        .from(merchDesigns)
        .leftJoin(states, eq(merchDesigns.stateCode, states.code))
        .where(eq(merchDesigns.id, id))
        .limit(1);
      if (!design) return res.status(404).json({ message: "Design not found" });
      const variants = await db
        .select()
        .from(merchProducts)
        .where(and(eq(merchProducts.designId, id), eq(merchProducts.isActive, true)))
        .orderBy(asc(merchProducts.price));
      res.json({
        design: { ...design.design, stateName: design.stateName, stateAccentColor: design.stateAccentColor },
        variants,
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/shop/merch/states/:code", async (req: Request, res: Response) => {
    try {
      const code = req.params.code.toUpperCase();
      const [state] = await db.select().from(states).where(eq(states.code, code)).limit(1);
      if (!state) return res.status(404).json({ message: "State not found" });
      const designs = await db
        .select()
        .from(merchDesigns)
        .where(and(eq(merchDesigns.stateCode, code), eq(merchDesigns.isActive, true)))
        .orderBy(asc(merchDesigns.sortOrder));
      res.json({ state, designs });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ---------------- Cart pricing (preview, no persistence) -------------- */

  app.post("/api/shop/cart/price", async (req: Request, res: Response) => {
    try {
      const { items } = cartPriceSchema.parse(req.body);
      const priced = await priceCartItems(items);
      res.json({ items: priced, totals: totalsFor(priced) });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ---------------- Orders --------------------------------------------- */

  app.post("/api/shop/orders", async (req: Request, res: Response) => {
    try {
      const input = checkoutSchema.parse(req.body);
      const priced = await priceCartItems(input.items);
      const totals = totalsFor(priced);
      const orderNumber = generateOrderNumber();
      const customerId = req.session.userId ?? null;

      const [order] = await db
        .insert(orders)
        .values({
          orderNumber,
          customerId,
          customerEmail: input.customerEmail,
          customerName: input.customerName,
          customerPhone: input.customerPhone ?? null,
          subtotal: totals.subtotal,
          shipping: totals.shipping,
          tax: totals.tax,
          total: totals.total,
          shippingAddress: input.shippingAddress,
          notes: input.notes ?? null,
        })
        .returning();

      const itemRows = priced.map((it) => ({
        orderId: order.id,
        itemType: it.itemType,
        productId: it.productId ?? null,
        merchProductId: it.merchProductId ?? null,
        designId: it.designId ?? null,
        title: it.title,
        variantLabel: it.variantLabel,
        size: it.size,
        color: it.color,
        imageUrl: it.imageUrl,
        unitPrice: it.unitPrice,
        quantity: it.quantity,
        lineTotal: it.lineTotal,
        rentalDays: it.rentalDays,
      }));
      const inserted = await db.insert(orderItems).values(itemRows).returning();
      // For guest orders (no logged-in user), return a one-shot HMAC token the
      // client must present on subsequent reads/payment calls. Authenticated
      // customers don't need it — their session cookie proves ownership.
      const accessToken = customerId ? null : signGuestOrderToken(order.id, order.customerEmail);
      res.status(201).json({ order, items: inserted, totals, accessToken });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post("/api/shop/orders/:id/payment-intent", async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
      if (!order) return res.status(404).json({ message: "Order not found" });
      if (!authorizeOrderAccess(req, order).ok) {
        return res.status(403).json({ message: "Forbidden" });
      }
      if (order.status !== "pending") {
        return res.status(409).json({ message: `Order is ${order.status}` });
      }

      const stripe = await getStripeClient();
      if (!stripe) {
        // No Stripe configured — return a mock client secret so the mobile UI
        // can complete the demo flow. The webhook simulator below marks paid.
        const mockId = `pi_mock_${order.id.slice(0, 12)}`;
        const mockSecret = `${mockId}_secret_mock`;
        await db
          .update(orders)
          .set({ stripePaymentIntentId: mockId, stripeClientSecret: mockSecret, updatedAt: new Date() })
          .where(eq(orders.id, id));
        return res.json({
          paymentIntentId: mockId,
          clientSecret: mockSecret,
          publishableKey: null,
          mock: true,
        });
      }

      const pi = await stripe.paymentIntents.create({
        amount: order.total,
        currency: order.currency.toLowerCase(),
        automatic_payment_methods: { enabled: true },
        metadata: {
          order_id: order.id,
          order_number: order.orderNumber,
          source: "pickrv_shop",
        },
        description: `PickRV order ${order.orderNumber}`,
      });

      await db
        .update(orders)
        .set({
          stripePaymentIntentId: pi.id,
          stripeClientSecret: pi.client_secret ?? null,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id));

      res.json({
        paymentIntentId: pi.id,
        clientSecret: pi.client_secret,
        publishableKey: process.env.STRIPE_PUBLISHABLE_KEY ?? null,
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Demo confirm — only used when Stripe is not configured (mock flow).
   * Marks the order paid and triggers Printful submission. Idempotent.
   *
   * Disabled in production. Requires the same access token / ownership /
   * admin role as the rest of the order endpoints so mock orders cannot be
   * flipped to "paid" by a stranger guessing UUIDs.
   */
  app.post("/api/shop/orders/:id/confirm-demo", async (req: Request, res: Response) => {
    try {
      if (process.env.NODE_ENV === "production") {
        return res.status(404).json({ message: "Not found" });
      }
      const id = req.params.id;
      const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
      if (!order) return res.status(404).json({ message: "Order not found" });
      if (!authorizeOrderAccess(req, order).ok) {
        return res.status(403).json({ message: "Forbidden" });
      }
      if (order.stripePaymentIntentId && !order.stripePaymentIntentId.startsWith("pi_mock_")) {
        return res.status(409).json({ message: "Order is bound to a real Stripe PaymentIntent" });
      }
      if (order.status === "paid" || order.status === "processing") {
        return res.json({ order });
      }
      const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
      const { submitPrintfulOrder } = await import("../services/printful");
      const printfulRes = await submitPrintfulOrder(order, items);
      const [updated] = await db
        .update(orders)
        .set({
          status: "paid",
          paidAt: new Date(),
          fulfillmentStatus: printfulRes.status === "skipped" ? "ready_to_ship" : "submitted",
          fulfillmentRefs: { printfulOrderId: printfulRes.id },
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id))
        .returning();
      res.json({ order: updated, printful: printfulRes });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/shop/orders/mine", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const rows = await db
        .select()
        .from(orders)
        .where(eq(orders.customerId, userId))
        .orderBy(desc(orders.createdAt))
        .limit(100);
      res.json({ orders: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get("/api/shop/orders/:id", async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
      if (!order) return res.status(404).json({ message: "Order not found" });

      // Authorisation: owner (session), admin/superadmin, or guest presenting
      // the HMAC access token returned at order creation. The previous
      // open-while-pending path has been removed — UUIDs are not a credential.
      if (!authorizeOrderAccess(req, order).ok) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
      res.json({ order, items });
    } catch (err) {
      handleError(res, err);
    }
  });

  /* ---------------- Admin views ---------------------------------------- */

  app.get(
    "/api/admin/shop/products",
    requireAuth,
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select({
            id: products.id,
            title: products.title,
            slug: products.slug,
            storeCategory: products.storeCategory,
            saleType: products.saleType,
            price: products.price,
            pricePerDay: products.pricePerDay,
            stock: products.stock,
            isActive: products.isActive,
            isFeatured: products.isFeatured,
            createdAt: products.createdAt,
            vendorName: vendors.businessName,
          })
          .from(products)
          .leftJoin(vendors, eq(products.vendorId, vendors.id))
          .orderBy(desc(products.createdAt))
          .limit(500);
        res.json({ products: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.get(
    "/api/admin/shop/orders",
    requireAuth,
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select({
            id: orders.id,
            orderNumber: orders.orderNumber,
            customerEmail: orders.customerEmail,
            customerName: orders.customerName,
            status: orders.status,
            total: orders.total,
            currency: orders.currency,
            paidAt: orders.paidAt,
            createdAt: orders.createdAt,
            fulfillmentStatus: orders.fulfillmentStatus,
          })
          .from(orders)
          .orderBy(desc(orders.createdAt))
          .limit(500);
        res.json({ orders: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  app.get(
    "/api/admin/shop/merch/designs",
    requireAuth,
    requireRole("admin", "superadmin"),
    async (_req: Request, res: Response) => {
      try {
        const rows = await db
          .select({
            id: merchDesigns.id,
            stateCode: merchDesigns.stateCode,
            title: merchDesigns.title,
            theme: merchDesigns.theme,
            isPlaceholder: merchDesigns.isPlaceholder,
            isActive: merchDesigns.isActive,
            createdAt: merchDesigns.createdAt,
            stateName: states.name,
          })
          .from(merchDesigns)
          .leftJoin(states, eq(merchDesigns.stateCode, states.code))
          .orderBy(asc(merchDesigns.stateCode), asc(merchDesigns.title))
          .limit(1000);
        res.json({ designs: rows });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
