# PickRV.com

US-wide multi-vendor rental marketplace. Customers rent RVs, motorhomes, cars/pickups/SUVs, boats/yachts, jet skis, snowmobiles, jeeps/off-road, equipment, and trailers from local vendors in all 50 states. The platform also hosts an equipment store and per-state print-on-demand merch (later phases).

This repo currently ships:

- **Mobile** customer app (Expo SDK 54, React Native, Expo Router) — port `8081`
- **Backend** API + landing (Express + TypeScript) — port `5000`
- **Database**: Replit-managed PostgreSQL with Drizzle ORM
- **Web vendor/admin portal** (Next.js): planned in Foundation Task #3

The product was rebranded from "Alaska RV Rent" — Alaska is now state code `AK` in the marketplace (system vendor `PickRV Alaska Fleet`), and all legacy fleet/route/campground UI is repurposed as the Alaska state experience until the multi-state vendor flow is wired up.

## Tech Stack

- Expo SDK 54, React Native (new arch), Expo Router (file-based)
- Express 5 + TypeScript on Node 22
- PostgreSQL + Drizzle ORM (`drizzle-orm`, `drizzle-zod`, `drizzle-kit`)
- Sessions: `express-session` + `connect-pg-simple` (cookie `pickrv.sid`)
- Auth: `bcryptjs` (pure JS, no native build), session-based, 4 roles
- React Query (`@tanstack/react-query`) for server-state on the client
- Stripe Connect (Foundation Task #2 — not yet wired)

## Architecture (current)

```
shared/
  schema.ts            # Drizzle schema (single source of truth) + zod schemas

server/
  index.ts             # Express bootstrap (CORS, body, logging, landing+routes)
  db.ts                # pg.Pool + drizzle client
  auth.ts              # session middleware, bcrypt hashing, requireAuth/requireRole
  storage.ts           # DbStorage (Drizzle-backed implementation of IStorage)
  routes.ts            # /api/* endpoints (auth, states, categories, listings, vendors)
  templates/           # landing-page.html

scripts/
  seed.ts              # Seeds 50 states, 8 categories, super-admin, AK fleet vendor + 4 listings

contexts/
  AuthContext.tsx      # /api/auth/* via React Query (cookie-session); guest mode local
  BookingContext.tsx   # legacy demo bookings (AsyncStorage-backed; replaced in Task #4)

app/                   # Expo Router screens
  _layout.tsx          # Providers (Query, Auth, Booking, Keyboard, ErrorBoundary)
  index.tsx            # Auth router → onboarding | auth | tabs
  onboarding.tsx       # 5-slide horizontal onboarding (PickRV brand)
  auth.tsx             # Sign up / Sign in (PickRV brand)
  (tabs)/              # 5-tab navigation (Home, Explore, Planner, Events, Profile)

constants/
  colors.ts            # Aurora palette + per-category accents (CategoryColors) + RegionColors
```

## Database Schema (Drizzle / Postgres)

**Auth & users**
- `users` — id, email (unique), password_hash, **role** enum, profile fields, onboarding flags
- `sessions` — connect-pg-simple session store (`sid`, `sess`, `expire`)

**Geography**
- `states` — 2-letter code PK, name, slug, region, accent_color, secondary_color, tagline, listings_count

**Catalog**
- `vehicle_categories` — slug PK, name, icon, accent_color, sort_order
- `vehicle_subcategories` — categoryId + slug

**Vendors**
- `vendors` — userId (1:1 with users), business_name, slug, address, status (pending/review/approved/suspended/rejected), is_system_vendor
- `vendor_kyc` — Stripe Connect account ID, charges/payouts/details flags, EIN/SSN last4, verification timestamps

**Listings**
- `listings` — vendorId, stateCode, categoryId, subcategoryId, title, slug, year/make/model, prices (day/week/month), deposit, mileage, pickup location, amenities (jsonb), specs (jsonb), status (draft/active/paused/archived), is_featured, rating, view_count
- `listing_media` — listingId, url, type, is_cover
- `availability` — listingId, start/end, is_blocked

**Transactions**
- `bookings` — customerId, vendorId, listingId, status (pending → confirmed → pickup → on_road → return → completed | cancelled | refunded), price breakdown (subtotal/cleaning/deposit/serviceFee/taxes/total/platformFee/vendorPayout)
- `payments` — bookingId, stripe_payment_intent_id, stripe_charge_id, amount, status, refundedAmount
- `payouts` — vendorId, bookingId, stripe_transfer_id, stripe_payout_id, amount, arrival_date

**Engagement**
- `reviews` — bookingId (1:1), listingId, vendorId, customerId, rating 1–5, body, vendor_reply
- `messages` — bookingId, fromUserId, toUserId, body, read_at
- `favorites` — composite PK (userId, listingId)

**Compliance**
- `audit_log` — actor user/role, action, entity_type/id, metadata, ip, user_agent

Drizzle relations cover users↔vendor↔listings↔bookings↔payments↔reviews. drizzle-zod insert schemas exposed for every table; `registerUserSchema` and `loginSchema` are hand-rolled for input validation.

## Authentication

- Cookie session (`pickrv.sid`, httpOnly, sameSite=lax dev / none+secure prod, 30 days, rolling)
- Passwords hashed with `bcryptjs` (10 rounds)
- 4 roles: `customer` | `vendor` | `admin` | `superadmin`
- `requireAuth` / `requireRole(...)` middleware in `server/auth.ts`
- Vendor signup auto-creates an empty `vendors` row (status `pending`)
- Default super-admin seeded: `admin@pickrv.com` / `ChangeMe!2026` (override via `PICKRV_SUPERADMIN_EMAIL` / `PICKRV_SUPERADMIN_PASSWORD` env vars)

## API Surface (current)

```
POST   /api/auth/register      { email, password, fullName?, role? }
POST   /api/auth/login         { email, password }
POST   /api/auth/logout
GET    /api/auth/me
PATCH  /api/auth/me            (requires session)

GET    /api/states
GET    /api/states/:code
GET    /api/categories

GET    /api/listings?state=&category=&limit=
GET    /api/listings/:id

GET    /api/vendors/me         (requires session)
GET    /api/health
```

## Brand: "PickRV Aurora"

- Dark base (Alaska Aurora): midnight `#0B1120`, glacier `#1E3A5F`, snow `#F8FAFC`
- Brand primary: `#00E89D` (aurora green)
- Per-category accents (`CategoryColors` in `constants/colors.ts`):
  - rv → green, motor → red, boat → blue, jet_ski → cyan, snowmobile → ice cyan, jeep → orange, equipment → amber, trailer → purple
- Per-state accents stored in DB (`states.accent_color` / `secondary_color`) so each state page tints its hero / chips with state colors

## Workflows

- `Start Backend` — `npm run server:dev` (Express on `:5000`)
- `Start Frontend` — `npm run expo:dev` (Expo on `:8081`)
- Schema migrations: `npm run db:push` (drizzle-kit, force mode for non-destructive sync)
- Seed: `tsx scripts/seed.ts` — idempotent

## Foundation Roadmap

| # | Task | Status |
|---|------|--------|
| 1 | Foundation: schema, auth, rebrand, seed | **DONE** |
| 2 | Stripe Connect (vendor onboarding + booking checkout + payouts) | TODO |
| 3 | Web vendor/admin portal (Next.js) | TODO |
| 4 | Mobile marketplace UI (state picker, category browse, real bookings) | TODO |
| 5 | Equipment store + per-state print-on-demand merch | TODO |
| 6 | 50-state launch polish (state landing pages, SEO, regional content) | TODO |

## Legacy (kept as Alaska state content for now)

The original Alaska RV Rent screens — Routes (6 highways), Parks/Campgrounds (12 sites), Events (14), Weather/Aurora tracker, Itinerary builder (5 trips), Social view — are still mounted under the existing `(tabs)` routes and act as the Alaska (`AK`) state experience until Task #4 replaces them with the marketplace browse UI. The 4 RV listings have already been migrated to the new `listings` table under the system vendor `PickRV Alaska Fleet`.

## Common Pitfalls Avoided

- `bcryptjs` over `bcrypt` to skip native compilation
- `connect-pg-simple` reuses the same `pg.Pool` as Drizzle (one connection pool)
- Session middleware mounted **inside** `registerRoutes` — runs after the landing-page middleware (which calls `next()` for `/api`), so `/api/*` get sessions while `/` and `/manifest` stay session-free
- `gen_random_uuid()` requires the `pgcrypto` extension; the seed script creates it
- React Query client uses `credentials: "include"` so the session cookie is sent on every request (including `expo/fetch` on native)
