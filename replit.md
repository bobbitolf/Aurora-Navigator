# PickRV.com

US-wide multi-vendor rental marketplace. Customers rent RVs, motorhomes, cars/pickups/SUVs, boats/yachts, jet skis, snowmobiles, jeeps/off-road, equipment, and trailers from local vendors in all 50 states. The platform also hosts an equipment store and per-state print-on-demand merch (later phases).

This repo currently ships:

- **Mobile** customer app (Expo SDK 54, React Native, Expo Router) — port `8081`
- **Backend** API + landing (Express + TypeScript) — port `5000`
- **Database**: Replit-managed PostgreSQL with Drizzle ORM
- **Web vendor/admin portal** (Vite + React + Tailwind, colocated in `web/`) — port `3000` (proxies `/api` → backend)

The product was rebranded from "Alaska RV Rent" — Alaska is now state code `AK` in the marketplace (system vendor `PickRV Alaska Fleet`), and all legacy fleet/route/campground UI is repurposed as the Alaska state experience until the multi-state vendor flow is wired up.

## Tech Stack

- Expo SDK 54, React Native (new arch), Expo Router (file-based)
- Express 5 + TypeScript on Node 22
- PostgreSQL + Drizzle ORM (`drizzle-orm`, `drizzle-zod`, `drizzle-kit`)
- Sessions: `express-session` + `connect-pg-simple` (cookie `pickrv.sid`)
- Auth: `bcryptjs` (pure JS, no native build), session-based, 4 roles
- React Query (`@tanstack/react-query`) for server-state on the client
- Stripe Connect Express (vendor onboarding + destination charges + payouts) — wired in Task #2
- PDFKit for invoice PDFs, Handlebars for email templates

## Architecture (current)

```
shared/
  schema.ts            # Drizzle schema (single source of truth) + zod schemas

server/
  index.ts             # Express bootstrap (CORS, body w/ raw-body capture, logging, landing+routes)
  db.ts                # pg.Pool + drizzle client
  auth.ts              # session middleware, bcrypt hashing, requireAuth/requireRole
  storage.ts           # DbStorage (Drizzle-backed implementation of IStorage)
  routes.ts            # mounts /api/* and the marketplace route modules
  routes/              # marketplace route modules (Task #2)
    stripe-connect.ts  # vendor Connect Express onboarding + dashboard links
    payments.ts        # POST /api/bookings/:id/payment-intent
    stripe-webhook.ts  # POST /api/stripe/webhook (idempotent via webhook_events)
    invoices.ts        # GET /api/invoices/:id and PDF
    legal.ts           # legal docs + user/vendor acceptance
    compliance.ts      # admin compliance dashboard endpoints
  services/            # marketplace services (Task #2)
    stripe.ts          # Stripe client (Replit connector + env fallback)
    email.ts           # Handlebars + Console/SendGrid/Resend providers
    invoice.ts         # PDFKit A4 invoice generation
    legal.ts           # frontmatter parser + slug whitelist for shared/legal/*.md
  templates/           # landing-page.html

shared/
  schema.ts            # Drizzle schema (single source of truth) + zod schemas
  legal/               # 8 versioned legal markdown docs (Task #2)
    terms-of-service.md, privacy-policy.md, vendor-agreement.md,
    refund-policy.md, insurance-disclaimer.md, acceptable-use.md,
    dmca.md, cookie-policy.md

scripts/
  seed.ts              # Seeds 50 states, 8 categories, super-admin, AK fleet vendor + 4 listings,
                       # 13 email templates, platform_settings singleton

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

**Compliance & marketplace (Task #2)**
- `audit_log` — actor user/role, action, entity_type/id, metadata, ip, user_agent
- `platform_settings` — singleton row: defaultCommissionBps (1500 = 15%), defaultServiceFeeBps, payoutSchedule, current legal versions, support/legal email
- `vendor_agreements` — append-only audit of every vendor signature on a legal doc (slug+version+ip+ua+timestamp); unique on (vendorId, documentSlug, documentVersion)
- `webhook_events` — Stripe event log keyed by event.id (idempotency); status pending/received/processed/failed, attempt_count, error_message
- `refunds` — mirrored Stripe refunds, linked to payment + booking
- `disputes` — mirrored Stripe disputes/chargebacks, evidence_due_by, outcome

`users` extended: tos_accepted_version/at, privacy_accepted_version/at.
`vendors` extended: commission_bps_override, payout_schedule, currency, current_agreement_version/signed_at.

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

# Stripe Connect & marketplace (Task #2)
GET    /api/stripe/config              { configured, publishableKey }
GET    /api/vendors/me/stripe/status   (vendor) DB-backed KYC snapshot
POST   /api/vendors/me/stripe/onboarding-link    (vendor) → Stripe Express AccountLink
POST   /api/vendors/me/stripe/dashboard-link     (vendor) → Express dashboard SSO link
POST   /api/bookings/:id/payment-intent          (customer) → PI w/ application_fee + transfer_data.destination + on_behalf_of
POST   /api/stripe/webhook                       (Stripe) idempotent via webhook_events.id

GET    /api/invoices/mine                        (customer) list
GET    /api/invoices/:id                         (customer/vendor/admin)
GET    /api/invoices/:id/pdf                     (PDF stream)
GET    /api/bookings/:id/invoice

GET    /api/legal                                public list
GET    /api/legal/:slug                          public read (slug whitelisted to [a-z0-9-]+)
GET    /api/legal-versions/current               currently published TOS/Privacy/Vendor Agreement versions
POST   /api/users/me/accept-terms                stamp tos/privacy version on user
POST   /api/vendors/me/agreements                (vendor) sign legal doc; recorded with ip+ua
GET    /api/vendors/me/agreements                (vendor) list

GET    /api/admin/compliance/summary             (admin) KYC + open disputes + failed webhooks
GET    /api/admin/compliance/vendors             (admin) per-vendor KYC + agreement status
GET    /api/admin/compliance/disputes            (admin)
GET    /api/admin/compliance/payouts             (admin)
GET    /api/admin/compliance/refunds             (admin)
GET    /api/admin/compliance/webhook-events      (admin)
GET    /api/admin/compliance/agreements          (admin)

# Vendor self-service portal (Task #3)
GET    /api/vendors/me/stats                     (vendor) listings/bookings/payouts/rating + KYC snapshot
PATCH  /api/vendors/me                           (vendor) update business profile
GET    /api/vendors/me/listings                  (vendor) own listings
POST   /api/vendors/me/listings                  (vendor) create listing (slug auto-derived)
PATCH  /api/vendors/me/listings/:id              (vendor) update own listing
GET    /api/vendors/me/bookings                  (vendor) bookings across own listings
GET    /api/vendors/me/payouts                   (vendor) payout history
GET    /api/vendors/me/reviews                   (vendor) reviews on own listings

# Admin portal (Task #3)
GET    /api/admin/stats                          (admin) marketplace summary (users/vendors/listings/bookings)
GET    /api/admin/users?role=&q=                 (admin) list/search users
PATCH  /api/admin/users/:id/role                 (superadmin) change role; audit-logged
GET    /api/admin/vendors?status=                (admin) vendors w/ KYC join
PATCH  /api/admin/vendors/:id/status             (admin) approve/suspend/reject; audit-logged
GET    /api/admin/listings?status=               (admin) moderation queue
PATCH  /api/admin/listings/:id/status            (admin) activate/pause/archive/feature; audit-logged
GET    /api/admin/bookings?status=               (admin) all bookings w/ user+vendor+listing names
GET    /api/admin/payments                       (admin) payment intents log
GET    /api/admin/audit-log                      (admin) privileged action history
```

## Web Portal (`web/`)

A standalone Vite + React 18 + Tailwind app, colocated in `web/` and proxied to the same Express backend (so the session cookie works without CORS).

```
web/
  vite.config.ts          # port 3000, allowedHosts: true (Replit preview), proxy /api → :5000
  tailwind.config.js      # Aurora dark palette + DM Sans / Outfit
  src/
    main.tsx              # QueryClient + BrowserRouter + AuthProvider
    App.tsx               # route table (login, /vendor/*, /admin/*)
    lib/
      api.ts              # fetch wrapper w/ credentials: include
      auth.tsx            # AuthProvider (React Query — /api/auth/me + login/logout)
      types.ts            # PortalUser, Vendor, Listing, Booking, Stats, …
      format.ts           # cents → USD, dates, relative time
    components/
      PortalShell.tsx     # sidebar + mobile nav scroller; logout
      ProtectedRoute.tsx  # role-gated route guard
      LandingRedirect.tsx # role-based / redirect (admin → /admin, vendor → /vendor)
      ui.tsx              # StatCard, Badge, DataTable, PageHeader, Spinner, EmptyState
    pages/
      LoginPage.tsx
      vendor/{Layout,Home,Listings,Bookings,Payouts,Reviews,Settings}Page.tsx
      admin/{Layout,Home,Users,Vendors,Listings,Bookings,Compliance,AuditLog}Page.tsx
```

- Two portals, shared shell: `/vendor/*` (role `vendor`) and `/admin/*` (roles `admin`/`superadmin`).
- Vendor portal: dashboard stats, listings list, bookings (status filters), payouts, reviews, business profile editor with KYC snapshot.
- Admin portal: marketplace stats, users (role filter + search; superadmin can change roles), vendor approvals (approve / suspend / reject with reason → audit log), listings moderation (activate / pause / archive / feature → audit log), all bookings, compliance dashboard (KYC + Stripe + payouts + disputes + webhook events), audit log viewer.
- Default super-admin login: `admin@pickrv.com` / `ChangeMe!2026`.

## Brand: "PickRV Aurora"

- Dark base (Alaska Aurora): midnight `#0B1120`, glacier `#1E3A5F`, snow `#F8FAFC`
- Brand primary: `#00E89D` (aurora green)
- Per-category accents (`CategoryColors` in `constants/colors.ts`):
  - rv → green, motor → red, boat → blue, jet_ski → cyan, snowmobile → ice cyan, jeep → orange, equipment → amber, trailer → purple
- Per-state accents stored in DB (`states.accent_color` / `secondary_color`) so each state page tints its hero / chips with state colors

## Workflows

- `Start Backend` — `npm run server:dev` (Express on `:5000`)
- `Start Frontend` — `npm run expo:dev` (Expo on `:8081`)
- `Start Web Portal` — `cd web && npx vite --host 0.0.0.0 --port 3000` (vendor/admin web portal, proxies `/api` to `:5000`)
- Schema migrations: `npm run db:push` (drizzle-kit, force mode for non-destructive sync)
- Seed: `tsx scripts/seed.ts` — idempotent

## Foundation Roadmap

| # | Task | Status |
|---|------|--------|
| 1 | Foundation: schema, auth, rebrand, seed | **DONE** |
| 2 | Stripe Connect Express + marketplace compliance + legal | **DONE** |
| 3 | Web vendor/admin portal (Vite+React+Tailwind in `web/`) | **DONE** |
| 4 | Mobile marketplace UI (state picker, category browse, real bookings) | **DONE** |
| 5 | Equipment store + per-state print-on-demand merch | TODO |
| 6 | 50-state launch polish (state landing pages, SEO, regional content) | TODO |

## Mobile Marketplace UI (Task #4)

The customer mobile app is now a horizontal multi-state, multi-category marketplace.

### Tabs (`app/(tabs)/`)
- `index.tsx` — Home (greeting, search bar, category grid, featured states, featured rentals, recommendations)
- `search.tsx` — Search w/ filters (q, category, state, sort, max-price)
- `bookings.tsx` — My Trips (Bookings / Favorites / Reviews sub-tabs)
- `messages.tsx` — Inbox (thread list, polls every 15s)
- `profile.tsx` — Settings + sign-out (legacy travel-style settings retained)

### Stack screens
- `app/listing/[id].tsx` — Photo gallery, vendor card, specs, amenities, reviews, sticky "Book now" CTA, favorite toggle
- `app/booking/new.tsx` — Inline range calendar, pickup, notes, live pricing breakdown (12% service fee, 8% taxes; backend re-validates)
- `app/booking/[id].tsx` — Confirmation code, charges, review form (rating + body), cancel, Stripe-stub notice for `pending`
- `app/messages/[userId].tsx` — Chat (5s polling, KeyboardAvoidingView)
- `app/explore-alaska/index.tsx` — Migrated Alaska content hub (routes, aurora, campgrounds, events, AK fleet)

### Marketplace context & helpers
- `contexts/CategoryThemeContext.tsx` — Active category accent, applied to tab-bar tint and CTAs
- `lib/marketplace.ts` — Shared types, `formatCents`, `categoryAccent`, calendar helpers
- `components/marketplace/{ListingCard,CategoryGrid,StateCard,InlineCalendar}.tsx`

### Marketplace API additions (`server/routes/marketplace.ts`, registered FIRST)
- `GET /api/listings/search` — q, state, category, minPrice, maxPrice, sort, featured
- `GET /api/listings/featured`
- `GET /api/listings/:id/detail` — listing + media + vendor + state + category + reviews; increments `viewCount`
- `GET /api/states/featured`
- Favorites: `GET /api/favorites`, `POST /api/favorites/:id`, `DELETE /api/favorites/:id`
- Reviews: `GET /api/listings/:id/reviews`, `POST /api/bookings/:id/review`, `GET /api/reviews/mine`
- Messages: `GET /api/messages/threads`, `GET /api/messages/with/:userId`, `POST /api/messages`
- Vendor public: `GET /api/vendors/:id/public`

### Seeded marketplace data
`scripts/seed-marketplace.ts` — 6 demo vendors across CA/FL/CO/TX/NY/AZ, 15 cross-category listings with cover images, sample reviews tied to synthetic completed bookings, and one demo customer:
- email: `demo-customer@pickrv.com`
- password: `DemoCustomer!2026` (override via `PICKRV_DEMO_CUSTOMER_PASSWORD` env)

### Legacy Alaska content
Routes, campgrounds, weather/aurora, itinerary, and social components (`components/RouteMap`, `CampgroundCard`, `WeatherAuroraView`, etc.) remain in the repo and back the `Explore Alaska` hub. The deep Alaska-specific screens (full route browser, aurora forecast, campground detail) are wired up in a future Alaska deep-dive task.

## Onboarding (Customers + Vendors)

### Mobile (`app/auth.tsx`)
- Sign Up form has a "I want to rent" / "I want to host" segment that drives `signUp(..., role)`.
- Customer signup → `/onboarding` → `/(tabs)`.
- Vendor signup → `/vendor-pending` (mobile parking screen with deep-link to web vendor portal).
- Sign In also routes vendors to `/vendor-pending` (vendor management lives on web).

### Web portal vendor self-signup
- `/register` (`web/src/pages/RegisterPage.tsx`) — full vendor signup form (name, business name, email, password, ToS checkbox).
- Posts to `/api/auth/register` with `role:"vendor"` + `businessName` (new optional field on `registerUserSchema`).
- Backend creates user + auto-creates `vendors` row with `status:"pending"`, slug derived from business name with collision-retry (6→8→12→36 char userId suffix).
- After signup vendor lands on `/vendor` and sees `<VendorOnboardingChecklist />` at the top of `VendorHomePage`.

### `<VendorOnboardingChecklist />` (`web/src/components/`)
- 4 steps with progress bar: Profile → Stripe KYC → First listing → Admin approval.
- Pulls `/api/vendors/me` + `/api/vendors/me/stats`. Hides itself once all 4 are done.
- Each incomplete step has a CTA button linking to the relevant portal page.

### Backend changes
- `shared/schema.ts: registerUserSchema` now accepts optional `businessName` (max 120 chars). Role enum still locked to `customer | vendor` — admin/superadmin cannot self-register.
- `server/routes.ts POST /api/auth/register` slug generation hardened against unique-index collisions on `vendors.slug` (DB-level retry loop on Postgres `23505`).
- Listings created by vendors with `status !== "approved"` stay locked to `draft` (already enforced in `server/routes/vendor-portal.ts`).

## Common Pitfalls Avoided

- `bcryptjs` over `bcrypt` to skip native compilation
- `connect-pg-simple` reuses the same `pg.Pool` as Drizzle (one connection pool)
- Session middleware mounted **inside** `registerRoutes` — runs after the landing-page middleware (which calls `next()` for `/api`), so `/api/*` get sessions while `/` and `/manifest` stay session-free
- `gen_random_uuid()` requires the `pgcrypto` extension; the seed script creates it
- React Query client uses `credentials: "include"` so the session cookie is sent on every request (including `expo/fetch` on native)
- **Money is integer cents everywhere** (`_cents` suffix in seed data); commissions in basis points (1500 = 15%)
- **Stripe Connect destination charges**: PaymentIntent uses `application_fee_amount` + `transfer_data.destination` + `on_behalf_of` so the customer is charged on PickRV's account and Stripe automatically routes (amount − fee) to the vendor's Express account; idempotency key `booking-pi-{bookingId}` so retries don't double-charge
- **Webhook integrity**: `express.json` is configured with a `verify` hook that captures the raw body Buffer onto `req.rawBody`. The Stripe webhook handler uses that buffer for `stripe.webhooks.constructEvent(rawBody, sig, secret)` — required because JSON parsing destroys signature integrity. Each event is recorded in `webhook_events` keyed by Stripe `event.id` so retries are no-ops
- **Stripe credentials** are resolved via the Replit Stripe connector first (token + REPLIT_CONNECTORS_HOSTNAME), then fall back to `STRIPE_SECRET_KEY`/`STRIPE_PUBLISHABLE_KEY`/`STRIPE_WEBHOOK_SECRET` env vars; `STRIPE_WEBHOOK_SECRET` always needs to be set explicitly because the connector does not provide it
- **Path-traversal hardening**: legal slug param is whitelisted to `^[a-z0-9-]+$` before reading `shared/legal/<slug>.md`
- Legal markdown files use a small frontmatter (`title`, `version`, `effectiveDate`, `summary`) parsed in `server/services/legal.ts` (no extra dependency)
