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