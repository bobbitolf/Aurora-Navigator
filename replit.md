# PickRV.com

## Overview

PickRV.com is a US-wide multi-vendor rental marketplace connecting customers with various rental assets like RVs, motorhomes, cars, boats, and equipment from local vendors across all 50 states. The platform aims to expand into an equipment store and per-state print-on-demand merchandise.

The project encompasses a mobile customer app, a backend API, and a web portal for vendors and administrators. It originated from a rebrand of "Alaska RV Rent," with Alaska now integrated as a state within the marketplace.

## User Preferences

No specific user preferences were provided in the original document.

## System Architecture

The PickRV platform utilizes a modern tech stack centered around a multi-tier architecture to manage diverse inventory and user roles.

**Core Technologies:**

*   **Mobile App:** Expo SDK 54, React Native (new architecture), Expo Router.
*   **Backend:** Express 5 + TypeScript on Node 22.
*   **Database:** PostgreSQL with Drizzle ORM.
*   **Web Portal:** Vite + React + Tailwind CSS.

**Architectural Patterns & Design Decisions:**

*   **Monorepo Structure:** Shared Drizzle schema (`shared/schema.ts`) serves as a single source of truth across backend and frontend.
*   **Authentication:** Session-based with `express-session` and `connect-pg-simple`, utilizing `bcryptjs` for password hashing and supporting four roles: `customer`, `vendor`, `admin`, and `superadmin`.
*   **Role-Based Access Control:** `requireAuth` and `requireRole` middleware enforce API access.
*   **Multi-Tier Vendor System:** Supports `self_service`, `api_partner`, and `pickrv_owned` vendor tiers, each with distinct commission structures and listing origins, unified in the `listings` table.
    *   **`self_service`:** Vendors self-manage listings via the web portal, payouts to their Stripe Connect Express account.
    *   **`api_partner`:** Listings pulled from third-party APIs, payouts to partner's Stripe Connect.
    *   **`pickrv_owned`:** Listings managed by PickRV admin, payouts to PickRV's main account with 0% commission.
*   **Supplier Sync Worker (`server/services/supplier-sync.ts`):** In-process worker started after the HTTP server boots. Three responsibilities:
    *   Periodic inventory pulls per `supplier_integrations.inventory_sync_interval_seconds` (default 3600s) — calls `adapter.fetchInventory`, upserts into `listings` with `tier='api_partner'`, rolls the whole batch back if the per-row error rate exceeds 5%.
    *   Periodic availability sync per `availability_sync_interval_seconds` (default 300s) for adapters implementing `fetchAvailability` and `supportsRealTimeAvailability=true` — refreshes the `availability` table's blocked windows for that supplier's listings.
    *   Async `supplier_sync_jobs` queue (booking_create / booking_cancel) with row-level locking, exponential backoff, and per-job idempotency keys. Booking jobs are enqueued from the Stripe webhook (`payment_intent.succeeded`) and the cancellation route via `enqueueSupplierBookingJobForBooking`.
    *   Adapter credentials are referenced by Replit-secret name (never stored inline). Adapters implement the `SupplierAdapter` contract in `server/integrations/suppliers/`.
*   **PickRV Fleet Manager (`web/src/pages/admin/AdminFleetPage.tsx` + `server/routes/admin-fleet.ts`):** Web admin tooling for the `pickrv_owned` 1000-RV fleet. Features supplier-contract creation, single + bulk asset CRUD with `categoryId` selection, per-row out-of-service marking (with optional listing pause), bulk state reassignment, bulk pricing (absolute or multiplier), and CSV bulk import that POSTs the entire batch through `/api/admin/fleet/assets/bulk` with the same >5% error-threshold rollback as the supplier worker.
*   **Vendor-Tier Backfill (`server/services/system-vendor-tiers.ts`):** Boot-time idempotent backfill awaited before the supplier worker starts. Routes `is_system_vendor=true` rows whose slug starts with `supplier-` to `api_partner`, then a catch-all routes the remaining system vendors to `pickrv_owned`. Order matters so a supplier row can never be mis-tagged as PickRV-owned.
*   **API Design:** RESTful API with clear endpoints for authentication, catalog, listings, vendors, bookings, and administrative tasks.
*   **Web Portal (`web/`):** A standalone Vite app functioning as vendor and admin portals, co-located and proxied to the Express backend to leverage shared session cookies. Features role-gated routes, dashboards, and management interfaces.
    *   **Vendor Portal:** Self-service for listings, bookings, payouts, reviews, and business profile management with KYC snapshot.
    *   **Admin Portal:** Marketplace overview, user/vendor/listing management, compliance dashboard (KYC, Stripe, payouts, disputes), and audit log viewer.
*   **Mobile Marketplace UI:**
    *   **Tab-based Navigation:** Home, Search, My Trips, Messages, Profile.
    *   **Stack Screens:** Detail views for listings, booking creation, booking confirmation, chat, and an "Explore Alaska" content hub.
    *   **Context-driven Theming:** `CategoryThemeContext` dynamically applies accent colors.
*   **Onboarding Flows:**
    *   **Customer:** Mobile signup leads to onboarding and main app.
    *   **Vendor:** Mobile signup leads to a pending screen with a deep-link to the web vendor portal. Web portal offers a full signup form and an onboarding checklist guiding vendors through profile setup, Stripe KYC, first listing, and admin approval.
*   **Brand & UI/UX:** "PickRV Aurora" theme with a dark base palette (`midnight`, `glacier`, `snow`), aurora green primary accent (`#00E89D`), and per-category/state accent colors for visual distinction.
*   **Monetary Handling:** All financial values stored and processed as integer cents, with commissions in basis points.
*   **Idempotency & Integrity:** Stripe webhooks and payment processing are designed for idempotency using `webhook_events` and unique keys to prevent double-charges or processing duplicate events. Raw body capture for Stripe webhook signature verification.
*   **Security:** `bcryptjs` for password hashing, path-traversal hardening for legal document slugs.

## External Dependencies

*   **Database:** PostgreSQL
*   **ORM:** Drizzle ORM (`drizzle-orm`, `drizzle-zod`, `drizzle-kit`)
*   **Session Management:** `express-session`, `connect-pg-simple`
*   **Authentication Hashing:** `bcryptjs`
*   **State Management (Client):** React Query (`@tanstack/react-query`)
*   **Payments & Onboarding:** Stripe Connect Express
*   **PDF Generation:** PDFKit
*   **Email Templating:** Handlebars
*   **Email Providers:** SendGrid/Resend (with Console fallback)
*   **Third-Party Fleet APIs:** (e.g., Cruise America, El Monte, Outdoorsy, RVShare) for `api_partner` integrations (currently stubbed, `generic_feed` functional).
*   **Print-on-Demand:** Printful (currently stubbed via `server/services/printful.ts`; real API gated by `PRINTFUL_API_KEY`).

## Repository Layout (mobile)

```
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

### Shop domain (Equipment Store + Per-State Merch)

**Schema (`shared/schema.ts`)** — 5 new tables: `products` (storeCategory + saleType=rent|buy|both, with rent/buy pricing in cents, stock, isFeatured), `merchDesigns` (per-state OR global, Unsplash placeholder URLs, theme), `merchProducts` (variants by productType=tshirt|hoodie|mug, sizes/colors arrays, mockupUrl, stripe-ready), `orders` (orderNumber `PR-YYYYMMDD-XXXXXX`, status pending|paid|processing|shipped|delivered|cancelled|refunded, fulfillmentStatus, Stripe paymentIntentId, snapshotted shipping address JSON, totals in cents), `orderItems` (mixed equipment + merch with itemType discriminator, snapshotted titles/images for historical accuracy, optional rentalDays + rentalStart/End for rentals).

**Backend (`server/routes/shop.ts`)** — Cart-less stateless flow:
- `GET /api/shop/products` (filters: category, saleType, featured), `GET /api/shop/products/featured`, `GET /api/shop/products/:id`
- `GET /api/shop/merch/designs` (filters: stateCode, global), `GET /api/shop/merch/designs/:id` (with variants), `GET /api/shop/merch/states/:code` (3 designs per state)
- `POST /api/shop/cart/price` — stateless price-quote endpoint (subtotal + per-item shipping + flat 8.25% tax)
- `POST /api/shop/orders` — creates order with snapshots (no auth required for guest checkout; auto-attaches userId if logged in)
- `POST /api/shop/orders/:id/payment-intent` — Stripe (PickRV-owned destination, no split for v1) or mock `pi_mock_*` when Stripe unconfigured
- `POST /api/shop/orders/:id/confirm-demo` — dev-only path that marks order paid and submits to Printful when Stripe is in mock mode
- `GET /api/shop/orders/mine` (auth) + `GET /api/shop/orders/:id` (owner OR admin OR matching email)
- Admin read views: `GET /api/admin/shop/{products,orders,merch/designs}`
- Webhook hook: `server/routes/stripe-webhook.ts` extended — `payment_intent.succeeded` with `order_id` metadata marks the order paid + calls `submitPrintfulOrder` for any merch items

**Printful POD stub (`server/services/printful.ts`)** — `submitPrintfulOrder(orderId)` logs the would-be submission and stamps `fulfillmentStatus="submitted"` + `printfulOrderId="pf_stub_*"`. Real API key gate: `PRINTFUL_API_KEY`.

**Seed (`scripts/seed-shop.ts`, idempotent)** — 14 equipment products under `pickrv-alaska-fleet` vendor across camping/marine/snow/hiking/fishing/general; 50 states × 3 themed designs (mountains/coast/wildlife/etc.) + 2 global PickRV designs; each design fans out to 3 merch products (tee/hoodie/mug) with size/color matrices and Unsplash mockup URLs. Run via `tsx scripts/seed-shop.ts`.

**Mobile UI (`app/shop/*`)** — `lib/shop.ts` types & helpers, `contexts/CartContext.tsx` (AsyncStorage-backed mixed cart with equipment + merch items), `components/shop/{ProductCard,MerchCard}.tsx`, hub (`index.tsx`), `equipment.tsx` with category filter, `merch.tsx` with state picker + global section, `state/[code].tsx`, `product/[id].tsx` with rent/buy toggle, `merch/[id].tsx` with variant picker, `cart.tsx`, `checkout.tsx` (Stripe + mock fallback path), `orders.tsx`, `order/[id].tsx`. CartProvider wired in `app/_layout.tsx`. Entry points on Home (shop banner) and Profile (Shop + My Orders rows).

**Web admin (`web/src/pages/admin/AdminShopPage.tsx`)** — read-only tabs for Equipment / Orders / Merch designs using DataTable + Badge. Wired to `/admin/shop` with ShoppingBag icon in `AdminLayout` nav.

### Legacy Alaska content
Routes, campgrounds, weather/aurora, itinerary, and social components (`components/RouteMap`, `CampgroundCard`, `WeatherAuroraView`, etc.) remain in the repo and back the `Explore Alaska` hub. The deep Alaska-specific screens (full route browser, aurora forecast, campground detail) are wired up in a future Alaska deep-dive task.

## Booking Wizard + Pricing Calculator (Task #8)

*   **Source of truth:** `shared/pricing.ts` — pure, side-effect-free calculator imported by both server and mobile. Inputs: listing pricing (per-day/week/month), state code, dates, addons, insurance tier. Outputs: full `QuoteBreakdown` with itemized rental subtotal, cleaning fee, addons, insurance, taxes, service fee (`SERVICE_FEE_BPS=1200`), and platform fee (`PLATFORM_FEE_BPS=1000`).
*   **Tier discount logic:** if a stay reaches 28+ nights and `pricePerMonth` is set, effective daily rate falls to `pricePerMonth/28`; same for `pricePerWeek` at 7+ nights. Otherwise effective rate equals posted daily.
*   **State sales tax:** baked-in 50-state lookup table in basis points (e.g. NY 853 bps, CA 725 bps, OR 0 bps). Applied to `taxableSubtotal = rental + cleaning + addons + insurance`. Service fees and refundable security deposits are NOT taxed.
*   **Add-on catalog:** 6 SKUs — `unlimited_mileage`, `generator`, `bike_rack`, `kitchen_kit`, `bedding_kit`, `pet_clean` — each priced per-day with icon metadata for the wizard.
*   **Insurance catalog:** 3 tiers — `basic` ($19/d, $1500 deductible), `standard` ($29/d, $1000 deductible, default), `premium` ($49/d, $500 deductible, $1M liability).
*   **Server endpoints:**
    *   `POST /api/bookings/quote` — auth optional; validates listing exists, dates ordered, within `minRentalDays`/`maxRentalDays`, addon ids in catalog, insurance tier in catalog. Returns `{ quote, catalog }` so the client can render the same labels/icons it priced against. No DB write.
    *   `POST /api/bookings` — recomputes the quote server-side (never trusts client totals), persists `addons`, `insurance`, `taxRateBps`, and the full `QuoteBreakdown` snapshot in `bookings.metadata` (jsonb). Stores `pricePerDay` as the **effective** daily rate so existing payouts/Stripe flows keep working unchanged.
*   **Wizard UI (`app/booking/new.tsx`):** 4-step flow — Dates → Pickup → Extras → Review — with progress bar, sticky CTA showing live total, and accent color from the listing's category. Live server quote (`lib/usePriceQuote.ts`) is the authoritative price displayed; debounced 250ms so addon toggles don't thrash the API.
*   **Draft persistence (`lib/usePriceQuote.ts`):** wizard state auto-saves to AsyncStorage under `pickrv:booking_draft:v1:<listingId>` with a 24-hour TTL. Drops add-ons/insurance values that have been retired since the draft was written. Cleared on successful booking submit.

## Mobile Stripe Checkout for Bookings (Task #10)

Native `@stripe/stripe-react-native` requires a custom dev build, which would break Expo Go. So mobile checkout uses Stripe's **hosted Checkout Session** opened in an in-app browser instead.

*   **Server (`server/routes/payments.ts`):** `POST /api/bookings/:id/checkout-session` mirrors the existing `/payment-intent` route — same ownership/admin auth gate, same terminal-state + KYC + legal-compliance checks, same per-category commission resolver. **Strictly `pending`-only** (a `confirmed` booking already has a successful PI; allowing another session would let the customer be charged twice). Builds a Stripe Checkout Session with `payment_intent_data.application_fee_amount` + `transfer_data.destination` + `on_behalf_of` for `self_service` and `api_partner` vendors, omitted for `pickrv_owned`. Idempotency key is `booking-cs-<id>-<totalPrice>` so re-opening the session for the same booking returns the same Stripe object, but a price change creates a fresh one. Inserts a `pending` row in `payments` at session creation so refund/dispute webhooks can reconcile.
*   **Webhook reuse + backfill (`server/routes/stripe-webhook.ts`):** the Checkout Session sets `payment_intent_data.metadata.booking_id`, so when the underlying PaymentIntent succeeds the existing `payment_intent.succeeded` handler flips the booking to `confirmed`, enqueues `booking_create` for api_partner suppliers, and issues the invoice. Because Checkout creates the PI lazily, the payments row written at session creation may not have a PI id yet — the handler now falls back to matching by `(bookingId, status='pending')` and **backfills** `stripePaymentIntentId` so subsequent `charge.refunded` / dispute events can find the row.
*   **Return pages:** lightweight HTML pages at `/api/bookings/:id/checkout-return` and `/api/bookings/:id/checkout-cancel` shown after Stripe redirects. They never mutate state — booking status is webhook-driven.
*   **Mobile (`app/booking/[id].tsx`):** when status is `pending`, a **"Pay $X with Stripe"** button calls the endpoint, opens the URL via `expo-web-browser` (PAGE_SHEET on iOS), and refetches `/api/bookings/mine` on dismiss + every 4s for 30s. Web platforms `window.location.href = session.url` so cookies/session continuity work. A `confirmed` booking shows a success notice; the cancel button is hidden once a payment becomes terminal.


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
