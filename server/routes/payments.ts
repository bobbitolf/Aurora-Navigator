import type { Express, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import {
  bookings,
  payments,
  vendors,
  vendorKyc,
  platformSettings,
} from "@shared/schema";
import { requireAuth } from "../auth";
import { getStripeClient, getStripePublishableKey } from "../services/stripe";

function handleError(res: Response, err: unknown) {
  const e = err as { message?: string; status?: number };
  console.error("[payments] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

async function getDefaultCommissionBps(): Promise<number> {
  const [row] = await db.select().from(platformSettings).limit(1);
  return row?.defaultCommissionBps ?? 1500; // 15% default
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

        if (booking.status !== "pending" && booking.status !== "confirmed") {
          return res.status(400).json({
            message: `Booking status '${booking.status}' is not payable`,
          });
        }

        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.id, booking.vendorId))
          .limit(1);
        if (!vendor) return res.status(404).json({ message: "Vendor not found" });

        const [kyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, vendor.id))
          .limit(1);
        if (!kyc?.stripeAccountId || !kyc.stripeChargesEnabled) {
          return res.status(409).json({
            message:
              "Vendor has not completed Stripe Connect onboarding. Payments cannot be split until KYC is verified.",
            kycStatus: kyc?.status ?? "not_started",
          });
        }

        // Recompute commission so a stale booking row can't underpay PickRV.
        const commissionBps =
          vendor.commissionBpsOverride ?? (await getDefaultCommissionBps());
        const platformFee =
          Math.round((booking.subtotal * commissionBps) / 10000) + booking.serviceFee;

        // Idempotency: reuse an existing pending PaymentIntent if one exists.
        const [existingPayment] = await db
          .select()
          .from(payments)
          .where(eq(payments.bookingId, booking.id))
          .limit(1);

        if (existingPayment?.stripePaymentIntentId) {
          try {
            const pi = await stripe.paymentIntents.retrieve(
              existingPayment.stripePaymentIntentId,
            );
            if (pi.status !== "canceled" && pi.status !== "succeeded") {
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

        const intent = await stripe.paymentIntents.create(
          {
            amount: booking.totalPrice,
            currency: vendor.currency.toLowerCase() as Stripe.PaymentIntentCreateParams["currency"],
            automatic_payment_methods: { enabled: true },
            application_fee_amount: platformFee,
            transfer_data: { destination: kyc.stripeAccountId },
            on_behalf_of: kyc.stripeAccountId,
            metadata: {
              booking_id: booking.id,
              customer_id: booking.customerId,
              vendor_id: booking.vendorId,
              listing_id: booking.listingId,
              confirmation_code: booking.confirmationCode ?? "",
            },
            description: `PickRV booking ${booking.confirmationCode ?? booking.id.slice(0, 8)}`,
          },
          { idempotencyKey: `booking-pi-${booking.id}` },
        );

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
          applicationFeeAmount: platformFee,
          stripeAccountId: kyc.stripeAccountId,
        });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}

// Re-import Stripe type only for the literal currency cast above.
import type Stripe from "stripe";
