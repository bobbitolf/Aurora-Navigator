import type { Express, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import {
  bookings,
  payments,
  vendors,
  vendorKyc,
  listings,
} from "@shared/schema";
import { requireAuth } from "../auth";
import { getStripeClient, getStripePublishableKey } from "../services/stripe";
import {
  getPlatformSettings,
  resolveCommissionBps,
  checkVendorLegalCompliance,
} from "../services/marketplace";

const TERMINAL_PAYMENT_STATUSES = new Set(["succeeded", "refunded", "disputed"]);
const TERMINAL_BOOKING_STATUSES = new Set([
  "completed",
  "cancelled",
  "refunded",
  "pickup",
  "on_road",
  "return",
]);

function handleError(res: Response, err: unknown) {
  const e = err as { message?: string; status?: number };
  console.error("[payments] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

export function registerPaymentRoutes(app: Express) {
  /**
   * Create a Stripe PaymentIntent for an existing pending booking.
   *
   * The PaymentIntent uses Stripe Connect's destination charges:
   *  - amount         = booking.totalPrice (cents, customer pays full amount)
   *  - application_fee_amount = platform fee (commission + service fee)
   *  - transfer_data.destination = vendor's Connect account
   *
   * The customer is charged on PickRV's account. Stripe automatically transfers
   * (amount - application_fee) to the vendor's connected Express account.
   */
  app.post(
    "/api/bookings/:id/payment-intent",
    requireAuth,
    async (req: Request, res: Response) => {
      try {
        const stripe = await getStripeClient();
        if (!stripe) {
          return res.status(503).json({
            message: "Stripe is not configured. Connect Stripe in Replit Integrations.",
          });
        }

        const id = String(req.params.id);
        const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
        if (!booking) return res.status(404).json({ message: "Booking not found" });

        // Only the customer who owns the booking (or admin) may pay.
        const isOwner = booking.customerId === req.session.userId;
        const isAdmin =
          req.session.role === "admin" || req.session.role === "superadmin";
        if (!isOwner && !isAdmin) {
          return res.status(403).json({ message: "Forbidden" });
        }

        if (TERMINAL_BOOKING_STATUSES.has(booking.status)) {
          return res.status(409).json({
            message: `Booking status '${booking.status}' is not payable (already in a terminal or in-trip state).`,
          });
        }
        if (booking.status !== "pending" && booking.status !== "confirmed") {
          return res.status(400).json({
            message: `Booking status '${booking.status}' is not payable`,
          });
        }

        // Idempotency / financial-integrity guard: a payment row in a terminal
        // state means money already moved (or is being clawed back). Never create
        // a new PaymentIntent in that case.
        const [existingPayment] = await db
          .select()
          .from(payments)
          .where(eq(payments.bookingId, booking.id))
          .limit(1);
        if (existingPayment && TERMINAL_PAYMENT_STATUSES.has(existingPayment.status)) {
          return res.status(409).json({
            message: `Booking already has a ${existingPayment.status} payment; refusing to create a new PaymentIntent.`,
            paymentStatus: existingPayment.status,
          });
        }

        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.id, booking.vendorId))
          .limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor not found" });

        // tier === 'pickrv_owned' means the vehicle is operated by PickRV
        // itself — there is no third-party payee, so we skip both the
        // Stripe Connect KYC gate and the vendor-agreement compliance gate
        // (those requirements only exist to protect external operators and
        // their customers). The commission resolver also short-circuits to 0
        // for this tier so 100% of the charge lands in PickRV's main account.
        const isPickRvOwned = vendor.tier === "pickrv_owned";

        const [kyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, vendor.id))
          .limit(1);
        if (!isPickRvOwned) {
          if (!kyc?.stripeAccountId || !kyc.stripeChargesEnabled) {
            return res.status(409).json({
              message:
                "Vendor has not completed Stripe Connect onboarding. Payments cannot be split until KYC is verified.",
              kycStatus: kyc?.status ?? "not_started",
            });
          }
        }

        // Compliance gate: vendor must have signed every currently-required
        // legal document at the published version (vendor-agreement, TOS,
        // privacy, refund, insurance, acceptable-use). Defence-in-depth via
        // both `platform_settings.requiredVendorLegalDocs` and the
        // append-only `vendor_agreements` audit table. PickRV-owned vehicles
        // don't have a counterparty to sign these against PickRV itself.
        const settings = await getPlatformSettings();
        if (!isPickRvOwned) {
          const compliance = await checkVendorLegalCompliance(vendor.id, settings);
          if (!compliance.ok) {
            return res.status(412).json({
              message: compliance.message,
              missing: compliance.missing,
            });
          }
        }

        // Per-category commission resolution. Look up the listing's category
        // so we can fall back vendor-override -> category-override ->
        // platform-default when computing the platform fee.
        const [listingRow] = await db
          .select({ categoryId: listings.categoryId })
          .from(listings)
          .where(eq(listings.id, booking.listingId))
          .limit(1);

        // Recompute commission server-side so a stale booking row can't
        // underpay PickRV. Result is in basis points; integer cents math.
        const commissionBps = await resolveCommissionBps({
          vendor,
          categoryId: listingRow?.categoryId,
          settings,
        });
        const platformFee =
          Math.round((booking.subtotal * commissionBps) / 10000) + booking.serviceFee;

        // Reuse an existing in-flight PaymentIntent if one is still active.
        // Terminal states are already rejected above, so this only covers
        // requires_payment_method / requires_confirmation / processing / etc.
        if (existingPayment?.stripePaymentIntentId) {
          try {
            const pi = await stripe.paymentIntents.retrieve(
              existingPayment.stripePaymentIntentId,
            );
            if (pi.status === "succeeded") {
              // Defensive: webhook should have updated the row, but if our
              // local mirror is stale, refuse rather than create a duplicate PI.
              return res.status(409).json({
                message: "PaymentIntent already succeeded on Stripe; refusing to recreate.",
                paymentIntentId: pi.id,
              });
            }
            if (pi.status !== "canceled") {
              return res.json({
                clientSecret: pi.client_secret,
                paymentIntentId: pi.id,
                publishableKey: await getStripePublishableKey(),
                amount: pi.amount,
                applicationFeeAmount: pi.application_fee_amount,
              });
            }
          } catch (err) {
            console.warn("[payments] failed to retrieve existing PI; creating new", err);
          }
        }

        // For pickrv_owned tier we charge the customer on PickRV's main
        // account with NO transfer_data / on_behalf_of — funds settle into
        // the platform account directly. application_fee_amount is also
        // omitted because there's no Connect destination to deduct from.
        const piParams: Stripe.PaymentIntentCreateParams = {
          amount: booking.totalPrice,
          currency: vendor.currency.toLowerCase() as Stripe.PaymentIntentCreateParams["currency"],
          automatic_payment_methods: { enabled: true },
          metadata: {
            booking_id: booking.id,
            customer_id: booking.customerId,
            vendor_id: booking.vendorId,
            vendor_tier: vendor.tier,
            listing_id: booking.listingId,
            confirmation_code: booking.confirmationCode ?? "",
          },
          description: `PickRV booking ${booking.confirmationCode ?? booking.id.slice(0, 8)}`,
        };
        if (!isPickRvOwned && kyc?.stripeAccountId) {
          piParams.application_fee_amount = platformFee;
          piParams.transfer_data = { destination: kyc.stripeAccountId };
          piParams.on_behalf_of = kyc.stripeAccountId;
        }
        const intent = await stripe.paymentIntents.create(piParams, {
          idempotencyKey: `booking-pi-${booking.id}`,
        });

        // Persist payment row (or update existing).
        if (existingPayment) {
          await db
            .update(payments)
            .set({
              stripePaymentIntentId: intent.id,
              amount: booking.totalPrice,
              currency: vendor.currency,
              status: "pending",
            })
            .where(eq(payments.id, existingPayment.id));
        } else {
          await db.insert(payments).values({
            bookingId: booking.id,
            stripePaymentIntentId: intent.id,
            amount: booking.totalPrice,
            currency: vendor.currency,
            status: "pending",
          });
        }

        // Mirror updated platform fee onto the booking row for audit.
        await db
          .update(bookings)
          .set({
            platformFee,
            vendorPayout: booking.totalPrice - platformFee,
            updatedAt: new Date(),
          })
          .where(eq(bookings.id, booking.id));

        res.json({
          clientSecret: intent.client_secret,
          paymentIntentId: intent.id,
          publishableKey: await getStripePublishableKey(),
          amount: intent.amount,
          applicationFeeAmount: isPickRvOwned ? 0 : platformFee,
          stripeAccountId: isPickRvOwned ? null : kyc?.stripeAccountId ?? null,
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /**
   * Create a Stripe Checkout Session (hosted payment page) for a pending booking.
   *
   * Same gates as /payment-intent (ownership, terminal-state guard, vendor KYC,
   * legal compliance). Returns a `url` the mobile/web client opens in a browser.
   * On success Stripe redirects to `success_url`; on cancel to `cancel_url`.
   *
   * The underlying PaymentIntent that Checkout creates carries the same
   * booking_id metadata, so the existing payment_intent.succeeded webhook
   * handler flips the booking to 'confirmed' without any additional wiring.
   */
  app.post(
    "/api/bookings/:id/checkout-session",
    requireAuth,
    async (req: Request, res: Response) => {
      try {
        const stripe = await getStripeClient();
        if (!stripe) {
          return res.status(503).json({
            message: "Stripe is not configured. Connect Stripe in Replit Integrations.",
          });
        }

        const id = String(req.params.id);
        const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
        if (!booking) return res.status(404).json({ message: "Booking not found" });

        const isOwner = booking.customerId === req.session.userId;
        const isAdmin =
          req.session.role === "admin" || req.session.role === "superadmin";
        if (!isOwner && !isAdmin) {
          return res.status(403).json({ message: "Forbidden" });
        }

        if (TERMINAL_BOOKING_STATUSES.has(booking.status)) {
          return res.status(409).json({
            message: `Booking status '${booking.status}' is not payable (already in a terminal or in-trip state).`,
          });
        }
        // Checkout-session path is strictly for unpaid bookings. A 'confirmed'
        // booking already has a successful PaymentIntent; allowing another
        // session would let a customer be charged twice.
        if (booking.status !== "pending") {
          return res.status(409).json({
            message: `Booking status '${booking.status}' is not payable via Checkout. Already paid or in a non-payable state.`,
          });
        }

        const [existingPayment] = await db
          .select()
          .from(payments)
          .where(eq(payments.bookingId, booking.id))
          .limit(1);
        if (existingPayment && TERMINAL_PAYMENT_STATUSES.has(existingPayment.status)) {
          return res.status(409).json({
            message: `Booking already has a ${existingPayment.status} payment; refusing to create a new Checkout Session.`,
            paymentStatus: existingPayment.status,
          });
        }

        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.id, booking.vendorId))
          .limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor not found" });

        const isPickRvOwned = vendor.tier === "pickrv_owned";

        const [kyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, vendor.id))
          .limit(1);
        if (!isPickRvOwned) {
          if (!kyc?.stripeAccountId || !kyc.stripeChargesEnabled) {
            return res.status(409).json({
              message:
                "Vendor has not completed Stripe Connect onboarding. Payments cannot be split until KYC is verified.",
              kycStatus: kyc?.status ?? "not_started",
            });
          }
        }

        const settings = await getPlatformSettings();
        if (!isPickRvOwned) {
          const compliance = await checkVendorLegalCompliance(vendor.id, settings);
          if (!compliance.ok) {
            return res.status(412).json({
              message: compliance.message,
              missing: compliance.missing,
            });
          }
        }

        const [listingRow] = await db
          .select({ categoryId: listings.categoryId, title: listings.title })
          .from(listings)
          .where(eq(listings.id, booking.listingId))
          .limit(1);

        const commissionBps = await resolveCommissionBps({
          vendor,
          categoryId: listingRow?.categoryId,
          settings,
        });
        const platformFee =
          Math.round((booking.subtotal * commissionBps) / 10000) + booking.serviceFee;

        // Build return URLs. Prefer the deep-link scheme so a Checkout success
        // re-enters the mobile app on the booking detail screen; fall back to
        // the inferred origin so the web portal flow works too. We accept
        // ?return_url=... so the client can override (e.g. for testing).
        const clientReturn = typeof req.query.return_url === "string" ? req.query.return_url : null;
        const inferredOrigin = `${req.protocol}://${req.get("host")}`;
        const successUrl =
          clientReturn ??
          `${inferredOrigin}/api/bookings/${booking.id}/checkout-return?session_id={CHECKOUT_SESSION_ID}`;
        const cancelUrl =
          clientReturn ??
          `${inferredOrigin}/api/bookings/${booking.id}/checkout-cancel`;

        const sessionParams: Stripe.Checkout.SessionCreateParams = {
          mode: "payment",
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: vendor.currency.toLowerCase(),
                unit_amount: booking.totalPrice,
                product_data: {
                  name: listingRow?.title
                    ? `Booking: ${listingRow.title}`
                    : `PickRV booking ${booking.confirmationCode ?? booking.id.slice(0, 8)}`,
                  description: `${booking.daysCount} day${booking.daysCount === 1 ? "" : "s"} · ${booking.startDate} → ${booking.endDate}`,
                },
              },
            },
          ],
          metadata: {
            booking_id: booking.id,
            customer_id: booking.customerId,
            vendor_id: booking.vendorId,
            vendor_tier: vendor.tier,
            listing_id: booking.listingId,
            confirmation_code: booking.confirmationCode ?? "",
          },
          payment_intent_data: {
            metadata: {
              booking_id: booking.id,
              customer_id: booking.customerId,
              vendor_id: booking.vendorId,
              vendor_tier: vendor.tier,
              listing_id: booking.listingId,
              confirmation_code: booking.confirmationCode ?? "",
            },
            description: `PickRV booking ${booking.confirmationCode ?? booking.id.slice(0, 8)}`,
          },
          success_url: successUrl,
          cancel_url: cancelUrl,
        };
        if (!isPickRvOwned && kyc?.stripeAccountId) {
          sessionParams.payment_intent_data!.application_fee_amount = platformFee;
          sessionParams.payment_intent_data!.transfer_data = {
            destination: kyc.stripeAccountId,
          };
          sessionParams.payment_intent_data!.on_behalf_of = kyc.stripeAccountId;
        }

        const session = await stripe.checkout.sessions.create(sessionParams, {
          // Per-booking idempotency: re-creating the session for the same
          // booking returns the same Stripe object instead of a duplicate.
          // Bump the suffix when the price could legitimately change.
          idempotencyKey: `booking-cs-${booking.id}-${booking.totalPrice}`,
        });

        // Persist a pending payments row so refund/dispute webhooks can
        // reconcile later. Checkout creates the PaymentIntent lazily; we
        // record whatever id is available now and the webhook will backfill
        // the PI id (see payment_intent.succeeded handler) if needed.
        const piIdFromSession =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id ?? null;
        if (existingPayment) {
          await db
            .update(payments)
            .set({
              stripePaymentIntentId: piIdFromSession ?? existingPayment.stripePaymentIntentId,
              amount: booking.totalPrice,
              currency: vendor.currency,
              status: "pending",
            })
            .where(eq(payments.id, existingPayment.id));
        } else {
          await db.insert(payments).values({
            bookingId: booking.id,
            stripePaymentIntentId: piIdFromSession,
            amount: booking.totalPrice,
            currency: vendor.currency,
            status: "pending",
          });
        }

        // Mirror the platform fee onto the booking row for audit parity with
        // the PaymentIntent path.
        await db
          .update(bookings)
          .set({
            platformFee,
            vendorPayout: booking.totalPrice - platformFee,
            updatedAt: new Date(),
          })
          .where(eq(bookings.id, booking.id));

        res.json({
          sessionId: session.id,
          url: session.url,
          publishableKey: await getStripePublishableKey(),
          amount: booking.totalPrice,
          currency: vendor.currency,
          applicationFeeAmount: isPickRvOwned ? 0 : platformFee,
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  /**
   * Tiny landing pages Stripe redirects to after Checkout. Mobile clients
   * detect the URL and close the browser; web clients see a friendly message.
   * Booking status is driven by the webhook, not these pages.
   */
  app.get("/api/bookings/:id/checkout-return", (req, res) => {
    res.type("html").send(`<!doctype html>
<html><head><meta charset="utf-8"><title>Payment received</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#0B1120;color:#F8FAFC;font-family:-apple-system,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;text-align:center}
.card{max-width:380px}.dot{width:64px;height:64px;border-radius:32px;background:#00E89D;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;font-size:32px;color:#0B1120}
h1{font-size:22px;margin:0 0 8px}p{color:#94A3B8;line-height:1.5}</style></head>
<body><div class="card"><div class="dot">✓</div>
<h1>Payment received</h1>
<p>You can close this window and return to the PickRV app.</p>
</div></body></html>`);
  });

  app.get("/api/bookings/:id/checkout-cancel", (req, res) => {
    res.type("html").send(`<!doctype html>
<html><head><meta charset="utf-8"><title>Payment cancelled</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#0B1120;color:#F8FAFC;font-family:-apple-system,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;text-align:center}
.card{max-width:380px}.dot{width:64px;height:64px;border-radius:32px;background:#FBBF24;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;font-size:32px;color:#0B1120}
h1{font-size:22px;margin:0 0 8px}p{color:#94A3B8;line-height:1.5}</style></head>
<body><div class="card"><div class="dot">!</div>
<h1>Payment cancelled</h1>
<p>No charge was made. Return to the PickRV app to try again.</p>
</div></body></html>`);
  });
}

// Re-import Stripe type only for the literal currency cast above.
import type Stripe from "stripe";
