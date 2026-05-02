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

export interface BookingPushResult {
  /** Upstream confirmation id we should mirror onto bookings.metadata. */
  externalConfirmationId: string;
  /** Optional URL the supplier returns for the customer to view the booking. */
  externalUrl?: string;
}

export interface SupplierAdapterContext {
  supplier: SupplierIntegration;
  /** Resolved credentials blob — opaque shape per adapter. */
  credentials: Record<string, string> | null;
}

export interface SupplierAdapter {
  /** Stable adapter type — matches `supplier_adapter_type` enum. */
  readonly type: string;
  /** Pull full inventory snapshot. */
  fetchInventory(ctx: SupplierAdapterContext): Promise<NormalizedListing[]>;
  /** Optional — incremental availability sync between full pulls. */
  fetchAvailability?(
    ctx: SupplierAdapterContext,
    listingExternalIds: string[],
  ): Promise<AvailabilityWindow[]>;
  /**
   * Push a confirmed booking upstream. Adapters that don't support push
   * booking (read-only feeds) MUST still implement this with a no-op so
   * the worker doesn't have to special-case them — the worker checks
   * `supportsBookingPush` on the supplier row before queueing such a job.
   */
  pushBooking?(
    ctx: SupplierAdapterContext,
    booking: {
      bookingId: string;
      externalId: string;
      idempotencyKey: string;
      startDate: string;
      endDate: string;
      customerName: string;
      customerEmail: string;
      customerPhone: string | null;
      totalCents: number;
    },
  ): Promise<BookingPushResult>;
  /** Cancel a previously pushed booking upstream. */
  cancelBooking?(
    ctx: SupplierAdapterContext,
    booking: {
      bookingId: string;
      externalId: string;
      externalConfirmationId: string;
      idempotencyKey: string;
    },
  ): Promise<void>;
}

export const SUPPLIER_VENDOR_TIER: VendorTier = "api_partner";
