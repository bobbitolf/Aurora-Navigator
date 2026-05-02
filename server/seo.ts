import type { Express, Request, Response } from "express";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "./db";
import { listings, states, vehicleCategories } from "../shared/schema";

/**
 * Server-side SEO surface. Built as a parallel track to the discovery/map UI
 * (Task #6) so search engines can crawl the marketplace without depending on
 * client-side rendering.
 *
 * Routes registered:
 *   GET /robots.txt
 *   GET /sitemap.xml            (sitemap index)
 *   GET /sitemap-static.xml     (landing, /vendor, /shop, /states)
 *   GET /sitemap-states.xml     (one entry per active state hub)
 *   GET /sitemap-categories.xml (one entry per vehicle category)
 *   GET /sitemap-listings.xml   (one entry per active listing, capped at 50k)
 *
 * All sitemaps are dynamically built from the live DB with short cache headers
 * so newly published listings get crawled within minutes.
 */

// Google sitemap protocol caps each sitemap file at 50k URLs / 50MB.
// We shard well below that so per-shard responses stay cheap.
const SITEMAP_SHARD_SIZE = 10_000;
const MAX_LISTING_SHARDS = 100; // Hard ceiling = 1M listings before we re-architect.
const CACHE_HEADER = "public, max-age=300, stale-while-revalidate=900";

// RFC-1123-ish hostname validation. Rejects anything that isn't a plain host
// (or host:port) — protects robots.txt / sitemap <loc> from header poisoning
// when EXPO_PUBLIC_DOMAIN isn't configured.
const HOSTNAME_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{2,5})?$/i;
const FALLBACK_HOST = "pickrv.com";

function getBaseUrl(req: Request): string {
  // 1) Explicit prod domain wins. Any value that looks like a URL is normalised.
  const envHost = process.env.EXPO_PUBLIC_DOMAIN?.trim();
  if (envHost) {
    const clean = envHost.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    if (HOSTNAME_RE.test(clean)) return `https://${clean}`;
  }

  // 2) Otherwise derive from forwarded headers (Cloudflare / Replit edge).
  //    Take only the FIRST value if a comma-list was injected.
  const rawProto =
    (req.headers["x-forwarded-proto"] as string | undefined) ??
    req.protocol ??
    "https";
  const proto = rawProto.split(",")[0]!.trim().toLowerCase();
  const safeProto = proto === "http" || proto === "https" ? proto : "https";

  const rawHost =
    (req.headers["x-forwarded-host"] as string | undefined) ??
    req.headers.host;
  const host = rawHost?.split(",")[0]?.trim().toLowerCase() ?? "";

  // 3) Final guard — never emit localhost / unsanitary host into a sitemap.
  if (host && HOSTNAME_RE.test(host) && !host.startsWith("localhost")) {
    return `${safeProto}://${host}`;
  }
  return `https://${FALLBACK_HOST}`;
}

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function urlEntry(opts: {
  loc: string;
  lastmod?: string | Date | null;
  changefreq?: "daily" | "weekly" | "monthly";
  priority?: number;
}): string {
  const parts = [`<loc>${xmlEscape(opts.loc)}</loc>`];
  if (opts.lastmod) {
    const iso =
      opts.lastmod instanceof Date
        ? opts.lastmod.toISOString()
        : new Date(opts.lastmod).toISOString();
    parts.push(`<lastmod>${iso}</lastmod>`);
  }
  if (opts.changefreq) parts.push(`<changefreq>${opts.changefreq}</changefreq>`);
  if (typeof opts.priority === "number") {
    parts.push(`<priority>${opts.priority.toFixed(1)}</priority>`);
  }
  return `<url>${parts.join("")}</url>`;
}

function sendXml(res: Response, body: string) {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", CACHE_HEADER);
  res.status(200).send(body);
}

/* ============================================================================
 * Public JSON-LD helpers (exported so per-page renderers can drop them in).
 * ========================================================================== */

export function organizationJsonLd(baseUrl: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "PickRV",
    legalName: "PickRV.com",
    url: baseUrl,
    logo: `${baseUrl}/assets/images/icon.png`,
    sameAs: [
      "https://www.instagram.com/pickrv",
      "https://twitter.com/pickrv",
      "https://www.facebook.com/pickrv",
    ],
    contactPoint: [
      {
        "@type": "ContactPoint",
        email: "hello@pickrv.com",
        contactType: "customer support",
        areaServed: "US",
        availableLanguage: ["en"],
      },
    ],
  };
}

export function websiteJsonLd(baseUrl: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PickRV",
    url: baseUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${baseUrl}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function listingJsonLd(opts: {
  baseUrl: string;
  listing: {
    id: string;
    slug: string;
    stateCode: string;
    title: string;
    description?: string | null;
    pricePerDay: number;
    rating?: string | number | null;
    reviewCount?: number | null;
    pickupCity?: string | null;
  };
}): Record<string, unknown> {
  const { baseUrl, listing } = opts;
  const url = `${baseUrl}/${listing.stateCode.toLowerCase()}/rv/${listing.slug}`;
  const ratingNum =
    typeof listing.rating === "string"
      ? parseFloat(listing.rating)
      : (listing.rating ?? 0);
  const node: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.description ?? listing.title,
    url,
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: (listing.pricePerDay / 100).toFixed(2),
      priceValidUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)
        .toISOString()
        .slice(0, 10),
      availability: "https://schema.org/InStock",
      url,
    },
  };
  if (ratingNum && listing.reviewCount && listing.reviewCount > 0) {
    node.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: ratingNum.toFixed(1),
      reviewCount: listing.reviewCount,
      bestRating: "5",
      worstRating: "1",
    };
  }
  if (listing.pickupCity) {
    node.brand = {
      "@type": "Brand",
      name: `PickRV ${listing.pickupCity}`,
    };
  }
  return node;
}

export function breadcrumbJsonLd(
  baseUrl: string,
  trail: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((step, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: step.name,
      item: `${baseUrl}${step.path.startsWith("/") ? step.path : `/${step.path}`}`,
    })),
  };
}

/* ============================================================================
 * Route registration
 * ========================================================================== */

export function registerSeoRoutes(app: Express) {
  app.get("/robots.txt", (req, res) => {
    const base = getBaseUrl(req);
    const lines = [
      "User-agent: *",
      "Allow: /",
      "Disallow: /api/",
      "Disallow: /admin",
      "Disallow: /vendor",
      "Disallow: /auth",
      "Disallow: /booking/",
      "Disallow: /shop/orders",
      "",
      `Sitemap: ${base}/sitemap.xml`,
      "",
    ];
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", CACHE_HEADER);
    res.status(200).send(lines.join("\n"));
  });

  app.get("/sitemap.xml", async (req, res) => {
    try {
      const base = getBaseUrl(req);
      const now = new Date().toISOString();
      // Count active listings to compute how many listing-shard sitemaps we
      // need to advertise in the index. A single-row count() on an indexed
      // status column is cheap enough to run per request, and the sitemap
      // index itself sits behind a 5-minute cache.
      const [{ n }] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(listings)
        .where(eq(listings.status, "active"));
      const totalShards = Math.min(
        MAX_LISTING_SHARDS,
        Math.max(1, Math.ceil((n ?? 0) / SITEMAP_SHARD_SIZE)),
      );
      const children: string[] = [
        `${base}/sitemap-static.xml`,
        `${base}/sitemap-states.xml`,
        `${base}/sitemap-categories.xml`,
      ];
      for (let i = 1; i <= totalShards; i++) {
        children.push(`${base}/sitemap-listings-${i}.xml`);
      }
      const body =
        `<?xml version="1.0" encoding="UTF-8"?>` +
        `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
        children
          .map(
            (loc) =>
              `<sitemap><loc>${xmlEscape(loc)}</loc><lastmod>${now}</lastmod></sitemap>`,
          )
          .join("") +
        `</sitemapindex>`;
      sendXml(res, body);
    } catch (err) {
      console.error("[seo] sitemap index error", err);
      res.status(500).send("Internal sitemap error");
    }
  });

  app.get("/sitemap-static.xml", (req, res) => {
    const base = getBaseUrl(req);
    // Only routes that actually resolve in the public app belong here.
    // /vendor-pending is the canonical host onboarding entry; there is no
    // standalone /host page yet — adding one would force a 404 for crawlers.
    const staticUrls: Array<{ path: string; priority: number; cf: "weekly" | "monthly" }> = [
      { path: "/", priority: 1.0, cf: "weekly" },
      { path: "/states", priority: 0.9, cf: "weekly" },
      { path: "/shop", priority: 0.7, cf: "weekly" },
      { path: "/about", priority: 0.4, cf: "monthly" },
      { path: "/legal/terms", priority: 0.2, cf: "monthly" },
      { path: "/legal/privacy", priority: 0.2, cf: "monthly" },
    ];
    const body =
      `<?xml version="1.0" encoding="UTF-8"?>` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
      staticUrls
        .map((u) =>
          urlEntry({
            loc: `${base}${u.path}`,
            changefreq: u.cf,
            priority: u.priority,
          }),
        )
        .join("") +
      `</urlset>`;
    sendXml(res, body);
  });

  app.get("/sitemap-states.xml", async (req, res) => {
    try {
      const base = getBaseUrl(req);
      const rows = await db
        .select({
          slug: states.slug,
          code: states.code,
          listingsCount: states.listingsCount,
        })
        .from(states)
        .where(eq(states.isActive, true));
      const body =
        `<?xml version="1.0" encoding="UTF-8"?>` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
        rows
          .map((s) => {
            // States with real inventory get higher priority + faster refresh.
            const hasInventory = (s.listingsCount ?? 0) > 0;
            return (
              urlEntry({
                loc: `${base}/states/${s.slug}`,
                changefreq: hasInventory ? "weekly" : "monthly",
                priority: hasInventory ? 0.9 : 0.5,
              }) +
              // Mirror short path /<code> too — many state hubs link both ways.
              urlEntry({
                loc: `${base}/${s.code.toLowerCase()}`,
                changefreq: hasInventory ? "weekly" : "monthly",
                priority: hasInventory ? 0.8 : 0.4,
              })
            );
          })
          .join("") +
        `</urlset>`;
      sendXml(res, body);
    } catch (err) {
      console.error("[seo] sitemap-states error", err);
      res.status(500).send("Internal sitemap error");
    }
  });

  app.get("/sitemap-categories.xml", async (req, res) => {
    try {
      const base = getBaseUrl(req);
      const rows = await db
        .select({ slug: vehicleCategories.slug })
        .from(vehicleCategories);
      const body =
        `<?xml version="1.0" encoding="UTF-8"?>` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
        rows
          .map((c) =>
            urlEntry({
              loc: `${base}/category/${c.slug}`,
              changefreq: "weekly",
              priority: 0.7,
            }),
          )
          .join("") +
        `</urlset>`;
      sendXml(res, body);
    } catch (err) {
      console.error("[seo] sitemap-categories error", err);
      res.status(500).send("Internal sitemap error");
    }
  });

  // Paginated listing sitemap. Shard size = 10k, hard ceiling = 100 shards
  // (= 1M active listings) before the architecture has to evolve. Crawlers
  // discover all shards via the /sitemap.xml index. We use a deterministic
  // ORDER BY (createdAt, id) so the same listing always lands in the same
  // shard between requests — that keeps `lastmod` semantics meaningful for
  // search engines doing incremental refresh.
  app.get(/^\/sitemap-listings-(\d+)\.xml$/, async (req, res) => {
    try {
      const shard = parseInt(req.params[0] ?? "0", 10);
      if (!shard || shard < 1 || shard > MAX_LISTING_SHARDS) {
        return res.status(404).send("Not found");
      }
      const base = getBaseUrl(req);
      const offset = (shard - 1) * SITEMAP_SHARD_SIZE;
      const rows = await db
        .select({
          slug: listings.slug,
          stateCode: listings.stateCode,
          updatedAt: listings.updatedAt,
          createdAt: listings.createdAt,
          id: listings.id,
        })
        .from(listings)
        .where(and(eq(listings.status, "active"), isNotNull(listings.slug)))
        .orderBy(listings.createdAt, listings.id)
        .limit(SITEMAP_SHARD_SIZE)
        .offset(offset);
      // Empty shard = 404 (avoids polluting the index with empty urlsets if
      // listings were deleted between count and fetch).
      if (rows.length === 0) {
        return res.status(404).send("Not found");
      }
      const body =
        `<?xml version="1.0" encoding="UTF-8"?>` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
        rows
          .map((l) =>
            urlEntry({
              loc: `${base}/${l.stateCode.toLowerCase()}/rv/${l.slug}`,
              lastmod: l.updatedAt,
              changefreq: "weekly",
              priority: 0.6,
            }),
          )
          .join("") +
        `</urlset>`;
      sendXml(res, body);
    } catch (err) {
      console.error("[seo] sitemap-listings shard error", err);
      res.status(500).send("Internal sitemap error");
    }
  });
}
