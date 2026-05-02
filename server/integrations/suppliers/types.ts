/**
 * Supplier adapter contract — every third-party fleet integration (Cruise
 * America, El Monte, Outdoorsy, RVshare, generic feeds) implements this
 * interface. Adapters are stateless; configuration + credentials are passed
 * in by the sync worker so we can resolve secrets just-in-time.
 *
 * Adapter calls MUST be idempotent: the worker stores an `idempotencyKey`
 * on every booking_create / booking_cancel job and replays a job up to
 * `maxAttempts` times on transient failure. Adapters identify a unique
 * upstream record via (externalSource, externalId) which becomes the unique
 * index on `listings`.
 *
 * Credentials never live in the database — `credentialsRef` is a Replit
 * secret name. The adapter reads the secret via process.env at call time.
 */
import type {
  SupplierIntegration,
  VendorTier,
} from "@shared/schema";

/**
 * Normalised inventory record returned by adapters. The worker upserts these
 * into `listings` (and may create the corresponding `vendors` row on first
 * encounter). All money values are integer cents to match the rest of the
 * codebase.
 */
export interface NormalizedListing {
  externalId: string;
  externalSource: string;
  title: string;
  description: string | null;
  stateCode: string; // 2-letter US state code
  pickupCity: string | null;
  pricePerDayCents: number;
  pricePerWeekCents: number | null;
  pricePerMonthCents: number | null;
  cleaningFeeCents: number | null;
  securityDepositCents: number | null;
  minRentalDays: number;
  maxRentalDays: number | null;
  // We map adapter category strings into our `vehicle_categories` table by
  // slug. The worker resolves the slug -> category UUID before insert; if a
  // category doesn't exist yet it is logged and the row is skipped.
  categorySlug: string;
  // Optional images — only the first one is mirrored as the cover image.
  photos: string[];
  // Free-form upstream metadata (preserved as JSON for debugging / future
  // mapping work). NEVER returned in customer-facing API responses.
  raw: Record<string, unknown>;
}

export interface AvailabilityWindow {
  externalId: string;
  externalSource: string;
  // Inclusive ISO date strings (YYYY-MM-DD) — every day in this window is
  // unavailable for new bookings.
  blockedFrom: string;
  blockedTo: string;
}

export interface BookingCreateResult {
  /** Upstream confirmation id mirrored onto bookings.metadata. */
  externalConfirmationId: string;
  /** Optional URL the supplier returns for the customer to view the booking. */
  externalUrl?: string;
}

export interface IncrementalUpdate {
  externalId: string;
  externalSource: string;
  /** Patch to apply to the listing row — only changed fields. */
  patch: Partial<NormalizedListing>;
  /** Tombstone — when true the listing should be soft-deleted (status=inactive). */
  deleted?: boolean;
}

export interface BookingCreatePayload {
  bookingId: string;
  /** Listing's upstream identifier (NormalizedListing.externalId). */
  externalId: string;
  /** Replay-safe key the worker stores on supplier_sync_jobs. */
  idempotencyKey: string;
  startDate: string;
  endDate: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  totalCents: number;
}

export interface BookingCancelPayload {
  bookingId: string;
  externalId: string;
  externalConfirmationId: string;
  idempotencyKey: string;
}

export interface SupplierAdapterContext {
  supplier: SupplierIntegration;
  /** Resolved credentials blob — opaque shape per adapter. */
  credentials: Record<string, string> | null;
}

/**
 * Supplier adapter contract.
 *
 * Required methods:
 *  - fetchInventory: full inventory snapshot.
 *
 * Optional methods (adapters opt in based on what the upstream supports):
 *  - fetchAvailability: per-listing availability windows for incremental sync.
 *  - fetchUpdates: incremental "what changed since X" feed; if absent the
 *    worker falls back to full fetchInventory pulls.
 *  - createBooking: push a confirmed booking upstream. Read-only feeds
 *    should leave this undefined — the worker checks `supportsBookingPush`
 *    on the supplier row before enqueuing booking_create jobs.
 *  - cancelBooking: cancel a previously pushed booking upstream.
 */
export interface SupplierAdapter {
  /** Stable adapter type — matches `supplier_adapter_type` enum. */
  readonly type: string;
  fetchInventory(ctx: SupplierAdapterContext): Promise<NormalizedListing[]>;
  fetchAvailability?(
    ctx: SupplierAdapterContext,
    listingExternalIds: string[],
  ): Promise<AvailabilityWindow[]>;
  fetchUpdates?(
    ctx: SupplierAdapterContext,
    since: Date,
  ): Promise<IncrementalUpdate[]>;
  createBooking?(
    ctx: SupplierAdapterContext,
    booking: BookingCreatePayload,
  ): Promise<BookingCreateResult>;
  cancelBooking?(
    ctx: SupplierAdapterContext,
    booking: BookingCancelPayload,
  ): Promise<void>;
}

export const SUPPLIER_VENDOR_TIER: VendorTier = "api_partner";
