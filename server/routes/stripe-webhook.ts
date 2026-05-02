import type { Express, Request, Response } from "express";
import type Stripe from "stripe";
import { and, eq, sql as dsql } from "drizzle-orm";
import { db } from "../db";
import {
  webhookEvents,
  payments,
  bookings,
  payouts,
  refunds,
  disputes,
  vendorKyc,
  vendors,
  invoices,
  orders,
  orderItems,
} from "@shared/schema";
import { submitPrintfulOrder } from "../services/printful";
import { getStripeClient, getStripeWebhookSecret } from "../services/stripe";
import { sendEmail } from "../services/email";
import { storage } from "../storage";
import { generateInvoicePDF } from "../services/invoice";
import { savePdf } from "../services/file-storage";
import { enqueueSupplierBookingJobForBooking } from "../services/supplier-sync";

/**
 * Process a single Stripe event. Idempotent — caller must ensure the event
 * row was inserted before invocation. Returns the new event status.
 */
async function processEvent(event: Stripe.Event): Promise<{ ok: boolean; error?: string }> {
  try {
    switch (event.type) {
      // ---------- Connect onboarding ----------
      case "account.updated": {
        const acc = event.data.object as Stripe.Account;
        const vendorId = acc.metadata?.vendor_id;
        if (!vendorId) break;
        const charges = !!acc.charges_enabled;
        const payoutsEnabled = !!acc.payouts_enabled;
        const submitted = !!acc.details_submitted;
        const status = charges && payoutsEnabled ? "verified" : submitted ? "submitted" : "in_progress";

        // Detect transitions so we only email when something actionable changes.
        const [prevKyc] = await db
          .select()
          .from(vendorKyc)
          .where(eq(vendorKyc.vendorId, vendorId))
          .limit(1);

        await db
          .update(vendorKyc)
          .set({
            stripeChargesEnabled: charges,
            stripePayoutsEnabled: payoutsEnabled,
            stripeDetailsSubmitted: submitted,
            status,
            verifiedAt: charges && payoutsEnabled ? new Date() : undefined,
            updatedAt: new Date(),
          })
          .where(eq(vendorKyc.vendorId, vendorId));

        // Notify vendor when Stripe is asking for additional info / hasn't
        // moved them past in_progress (only on the transition, to avoid spam).
        const stripeRequirements = acc.requirements?.currently_due ?? [];
        if (
          !charges &&
          stripeRequirements.length > 0 &&
          (prevKyc?.status === "in_progress" || prevKyc?.status === "submitted") &&
          status !== "verified"
        ) {
          const vendorRow = await storage.getVendorById(vendorId);
          if (vendorRow?.contactEmail) {
            const firstName = vendorRow.businessName.split(/\s/)[0];
            await sendEmail({
              to: vendorRow.contactEmail,
              templateSlug: "vendor_kyc_required",
              data: {
                firstName,
                onboardingUrl: prevKyc?.stripeOnboardingUrl ?? "",
              },
            });
          }
        }
        break;
      }

      // ---------- Payment success ----------
      case "payment_intent.succeeded": {
        const pi = event.data.object as Stripe.PaymentIntent;

        // Shop orders carry order_id metadata (set in /api/shop/orders/:id/payment-intent).
        const orderId = pi.metadata?.order_id;
        if (orderId) {
          const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
          if (order && order.status === "pending") {
            const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
            const printfulRes = await submitPrintfulOrder(order, items);
            await db
              .update(orders)
              .set({
                status: "paid",
                paidAt: new Date(),
                fulfillmentStatus: printfulRes.status === "skipped" ? "ready_to_ship" : "submitted",
                fulfillmentRefs: { printfulOrderId: printfulRes.id },
                updatedAt: new Date(),
              })
              .where(eq(orders.id, orderId));
          }
          break;
        }

        const bookingId = pi.metadata?.booking_id;
        if (!bookingId) break;

        // Update payment row. Hosted Checkout creates the PaymentIntent
        // lazily, so the row originally inserted at session-creation time
        // may not have the PI id yet — fall back to bookingId in that case
        // and backfill the PI id so refund/dispute webhooks can match.
        const chargeId =
          typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge?.id ?? null;
        const piMatch = await db
          .update(payments)
          .set({
            status: "succeeded",
            stripeChargeId: chargeId,
            paidAt: new Date(),
          })
          .where(eq(payments.stripePaymentIntentId, pi.id))
          .returning({ id: payments.id });
        if (piMatch.length === 0) {
          await db
            .update(payments)
            .set({
              status: "succeeded",
              stripePaymentIntentId: pi.id,
              stripeChargeId: chargeId,
              paidAt: new Date(),
              amount: pi.amount,
            })
            .where(
              and(
                eq(payments.bookingId, bookingId),
                eq(payments.status, "pending"),
              ),
            );
        }

        // Move booking to confirmed
        await db
          .update(bookings)
          .set({ status: "confirmed", updatedAt: new Date() })
          .where(and(eq(bookings.id, bookingId), eq(bookings.status, "pending")));

        // Push the booking to the upstream supplier IF this is an
        // api_partner listing. Self-service / pickrv_owned bookings
        // are no-ops. Failures here must NOT roll back the payment —
        // the worker retries on its own schedule.
        try {
          const result = await enqueueSupplierBookingJobForBooking(
            bookingId,
            "booking_create",
          );
          if (result.enqueued) {
            console.log(
              `[stripe-webhook] booking ${bookingId} → supplier booking_create enqueued`,
            );
          }
        } catch (err) {
          console.error(
            `[stripe-webhook] failed to enqueue booking_create for ${bookingId}:`,
            err,
          );
        }

        // Issue the invoice
        await issueInvoiceForBooking(bookingId);

        // Notify customer
        const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
        if (booking) {
          const customer = await storage.getUserById(booking.customerId);
          const vendor = await storage.getVendorById(booking.vendorId);
          if (customer?.email) {
            const firstName = (customer.fullName ?? customer.email).split(/[\s@]/)[0];
            await sendEmail({
              to: customer.email,
              templateSlug: "booking_confirmed",
              data: {
                firstName,
                customerName: customer.fullName ?? customer.email,
                vendorName: vendor?.businessName ?? "the vendor",
                confirmationCode: booking.confirmationCode ?? booking.id.slice(0, 8),
                startDate: booking.startDate.toISOString().split("T")[0],
                endDate: booking.endDate.toISOString().split("T")[0],
                totalUsd: (booking.totalPrice / 100).toFixed(2),
              },
            });
          }
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        await db
          .update(payments)
          .set({
            status: "failed",
            failureReason: pi.last_payment_error?.message ?? "Payment failed",
          })
          .where(eq(payments.stripePaymentIntentId, pi.id));
        break;
      }

      // ---------- Payouts ----------
      case "payout.paid":
      case "payout.failed": {
        const payout = event.data.object as Stripe.Payout;
        // event.account is the connected account ID
        const connectedAccount = event.account;
        if (!connectedAccount) break;
        const [vendor] = await db
          .select()
          .from(vendors)
          .innerJoin(vendorKyc, eq(vendorKyc.vendorId, vendors.id))
          .where(eq(vendorKyc.stripeAccountId, connectedAccount))
          .limit(1);
        if (!vendor) break;
        const vendorRow = vendor.vendors;

        const [existing] = await db
          .select()
          .from(payouts)
          .where(eq(payouts.stripePayoutId, payout.id))
          .limit(1);

        const status = event.type === "payout.paid" ? "paid" : "failed";
        const arrivalDate = payout.arrival_date ? new Date(payout.arrival_date * 1000) : null;
        if (existing) {
          await db
            .update(payouts)
            .set({
              status,
              arrivalDate,
              failureReason: payout.failure_message ?? null,
            })
            .where(eq(payouts.id, existing.id));
        } else {
          await db.insert(payouts).values({
            vendorId: vendorRow.id,
            stripePayoutId: payout.id,
            amount: payout.amount,
            currency: payout.currency.toUpperCase(),
            status,
            arrivalDate,
            failureReason: payout.failure_message ?? null,
          });
        }

        // Notify the vendor
        if (vendorRow.contactEmail) {
          const firstName = vendorRow.businessName.split(/\s/)[0];
          const amountFormatted = `$${(payout.amount / 100).toFixed(2)}`;
          if (status === "paid") {
            await sendEmail({
              to: vendorRow.contactEmail,
              templateSlug: "vendor_payout_sent",
              data: {
                firstName,
                amountFormatted,
                arrivalDate: arrivalDate ? arrivalDate.toISOString().split("T")[0] : "soon",
              },
            });
          } else {
            await sendEmail({
              to: vendorRow.contactEmail,
              templateSlug: "vendor_payout_failed",
              data: {
                firstName,
                amountFormatted,
                failureReason: payout.failure_message ?? "Unknown reason",
              },
            });
          }
        }
        break;
      }

      // ---------- Refunds ----------
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const piId =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;
        if (!piId) break;
        const [payment] = await db
          .select()
          .from(payments)
          .where(eq(payments.stripePaymentIntentId, piId))
          .limit(1);
        if (!payment) break;

        const refundedTotal = charge.amount_refunded;
        await db
          .update(payments)
          .set({
            refundedAmount: refundedTotal,
            status: refundedTotal >= payment.amount ? "refunded" : payment.status,
          })
          .where(eq(payments.id, payment.id));

        // Mirror each individual refund (not just the aggregate).
        const refundList = (charge.refunds?.data ?? []) as Stripe.Refund[];
        for (const r of refundList) {
          const [exists] = await db
            .select()
            .from(refunds)
            .where(eq(refunds.stripeRefundId, r.id))
            .limit(1);
          if (exists) continue;
          await db.insert(refunds).values({
            paymentId: payment.id,
            bookingId: payment.bookingId,
            stripeRefundId: r.id,
            amount: r.amount,
            currency: r.currency.toUpperCase(),
            status: r.status ?? "succeeded",
            reason: r.reason ?? null,
            completedAt: r.status === "succeeded" ? new Date() : null,
          });
        }

        if (refundedTotal >= payment.amount) {
          await db
            .update(bookings)
            .set({ status: "refunded", updatedAt: new Date() })
            .where(eq(bookings.id, payment.bookingId));
        }

        // Notify customer of refund
        const [refundedBooking] = await db
          .select()
          .from(bookings)
          .where(eq(bookings.id, payment.bookingId))
          .limit(1);
        if (refundedBooking) {
          const customer = await storage.getUserById(refundedBooking.customerId);
          if (customer?.email) {
            const firstName = (customer.fullName ?? customer.email).split(/[\s@]/)[0];
            await sendEmail({
              to: customer.email,
              templateSlug: "refund_issued",
              data: {
                firstName,
                amountFormatted: `$${(refundedTotal / 100).toFixed(2)}`,
                confirmationCode:
                  refundedBooking.confirmationCode ?? refundedBooking.id.slice(0, 8),
              },
            });
          }
        }
        break;
      }

      // ---------- Disputes / chargebacks ----------
      case "charge.dispute.created":
      case "charge.dispute.updated":
      case "charge.dispute.closed": {
        const dispute = event.data.object as Stripe.Dispute;
        const piId =
          typeof dispute.payment_intent === "string"
            ? dispute.payment_intent
            : dispute.payment_intent?.id;
        let bookingId: string | null = null;
        let vendorId: string | null = null;
        let paymentId: string | null = null;
        if (piId) {
          const [payment] = await db
            .select()
            .from(payments)
            .where(eq(payments.stripePaymentIntentId, piId))
            .limit(1);
          if (payment) {
            paymentId = payment.id;
            bookingId = payment.bookingId;
            const [b] = await db
              .select({ vendorId: bookings.vendorId })
              .from(bookings)
              .where(eq(bookings.id, payment.bookingId))
              .limit(1);
            vendorId = b?.vendorId ?? null;
          }
        }

        const [existing] = await db
          .select()
          .from(disputes)
          .where(eq(disputes.stripeDisputeId, dispute.id))
          .limit(1);

        const evidenceDueBy = dispute.evidence_details?.due_by
          ? new Date(dispute.evidence_details.due_by * 1000)
          : null;

        if (existing) {
          await db
            .update(disputes)
            .set({
              status: dispute.status,
              outcome: dispute.status === "lost" || dispute.status === "won" ? dispute.status : null,
              resolvedAt:
                event.type === "charge.dispute.closed" ? new Date() : existing.resolvedAt,
              evidenceDueBy,
            })
            .where(eq(disputes.id, existing.id));
        } else {
          await db.insert(disputes).values({
            paymentId,
            bookingId,
            vendorId,
            stripeDisputeId: dispute.id,
            amount: dispute.amount,
            currency: dispute.currency.toUpperCase(),
            reason: dispute.reason,
            status: dispute.status,
            evidenceDueBy,
          });

          // Also flag the payment row for visibility.
          if (paymentId) {
            await db
              .update(payments)
              .set({ status: "disputed" })
              .where(eq(payments.id, paymentId));
          }

          // Notify vendor of new dispute (only on creation event)
          if (event.type === "charge.dispute.created" && vendorId) {
            const vendorRow = await storage.getVendorById(vendorId);
            if (vendorRow?.contactEmail) {
              const firstName = vendorRow.businessName.split(/\s/)[0];
              const [bk] = bookingId
                ? await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1)
                : [undefined];
              await sendEmail({
                to: vendorRow.contactEmail,
                templateSlug: "dispute_opened",
                data: {
                  firstName,
                  confirmationCode: bk?.confirmationCode ?? bookingId?.slice(0, 8) ?? "—",
                  amountFormatted: `$${(dispute.amount / 100).toFixed(2)}`,
                  reason: dispute.reason,
                  evidenceDueBy: evidenceDueBy
                    ? evidenceDueBy.toISOString().split("T")[0]
                    : "as soon as possible",
                },
              });
            }
          }
        }
        break;
      }

      default:
        // Unhandled event types are still recorded, just no business logic.
        break;
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

async function issueInvoiceForBooking(bookingId: string): Promise<void> {
  const [existing] = await db
    .select()
    .from(invoices)
    .where(eq(invoices.bookingId, bookingId))
    .limit(1);
  if (existing) return;

  const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  if (!booking) return;

  const number = `PR-INV-${Date.now().toString(36).toUpperCase()}`;
  const lineItems = [
    {
      label: `Rental — ${booking.daysCount} day(s)`,
      quantity: booking.daysCount,
      unitCents: booking.pricePerDay,
      totalCents: booking.subtotal,
    },
  ];
  if (booking.cleaningFee > 0) {
    lineItems.push({
      label: "Cleaning fee",
      quantity: 1,
      unitCents: booking.cleaningFee,
      totalCents: booking.cleaningFee,
    });
  }
  if (booking.serviceFee > 0) {
    lineItems.push({
      label: "PickRV service fee",
      quantity: 1,
      unitCents: booking.serviceFee,
      totalCents: booking.serviceFee,
    });
  }

  // `invoices.booking_id` carries a UNIQUE constraint, so concurrent
  // webhook retries for the same booking race-safely converge: the loser
  // gets an empty `.returning()` and we re-select to recover the winner.
  const [insertedRow] = await db
    .insert(invoices)
    .values({
      bookingId: booking.id,
      customerId: booking.customerId,
      vendorId: booking.vendorId,
      invoiceNumber: number,
      status: "paid",
      subtotal: booking.subtotal,
      taxes: booking.taxes,
      fees: booking.serviceFee + booking.cleaningFee,
      total: booking.totalPrice,
      lineItems,
      issuedAt: new Date(),
      paidAt: new Date(),
    })
    .onConflictDoNothing({ target: invoices.bookingId })
    .returning();
  let insertedInvoice = insertedRow;
  if (!insertedInvoice) {
    const [winner] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.bookingId, booking.id))
      .limit(1);
    if (!winner) return; // Should never happen — gives up safely.
    insertedInvoice = winner;
  }

  // Render & persist the immutable PDF, then write the URL back into the
  // invoice row. We do this after the insert so the invoice itself is
  // durable even if PDF generation transiently fails — the on-demand PDF
  // route will regenerate and backfill `pdf_url` on next access.
  try {
    const vendor = await storage.getVendorById(booking.vendorId);
    const customer = await storage.getUserById(booking.customerId);
    const pdf = await generateInvoicePDF({
      invoice: insertedInvoice,
      booking,
      vendor: vendor ?? null,
      customer: customer ?? null,
    });
    const pdfUrl = await savePdf({
      bucket: "invoices",
      id: insertedInvoice.id,
      data: pdf,
    });
    await db
      .update(invoices)
      .set({ pdfUrl })
      .where(eq(invoices.id, insertedInvoice.id));
  } catch (err) {
    console.error(
      `[stripe-webhook] invoice ${insertedInvoice.id} PDF persistence failed:`,
      (err as Error).message,
    );
  }
}

export function registerStripeWebhookRoutes(app: Express) {
  app.post("/api/stripe/webhook", async (req: Request, res: Response) => {
    const stripe = await getStripeClient();
    if (!stripe) {
      return res.status(503).json({ message: "Stripe not configured" });
    }
    const secret = await getStripeWebhookSecret();
    if (!secret) {
      console.error("[stripe-webhook] missing STRIPE_WEBHOOK_SECRET");
      return res.status(500).json({ message: "Webhook secret not configured" });
    }
    const sig = req.headers["stripe-signature"];
    if (!sig || Array.isArray(sig)) {
      return res.status(400).json({ message: "Missing stripe-signature header" });
    }
    const raw = req.rawBody;
    if (!raw || !Buffer.isBuffer(raw)) {
      return res.status(400).json({ message: "Missing raw body" });
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(raw, sig, secret);
    } catch (err) {
      console.warn("[stripe-webhook] signature verification failed:", (err as Error).message);
      return res.status(400).json({ message: `Webhook Error: ${(err as Error).message}` });
    }

    // Idempotency: if already processed, ack and return.
    const [existing] = await db
      .select()
      .from(webhookEvents)
      .where(eq(webhookEvents.id, event.id))
      .limit(1);
    if (existing?.status === "processed") {
      return res.json({ received: true, idempotent: true });
    }

    // Insert (or bump attempt) BEFORE processing so duplicates from retries collide.
    if (!existing) {
      // Round-trip through JSON so we hand drizzle a plain serializable
      // object rather than the Stripe.Event class instance — keeps the
      // jsonb column free of unsound casts and matches what would be
      // re-hydrated on read.
      const serializedPayload = JSON.parse(JSON.stringify(event)) as Record<string, unknown>;
      await db
        .insert(webhookEvents)
        .values({
          id: event.id,
          source: "stripe",
          type: event.type,
          payload: serializedPayload,
          status: "received",
          attemptCount: 1,
        })
        .onConflictDoNothing({ target: webhookEvents.id });
    } else {
      await db
        .update(webhookEvents)
        .set({ attemptCount: dsql`${webhookEvents.attemptCount} + 1` })
        .where(eq(webhookEvents.id, event.id));
    }

    const result = await processEvent(event);
    await db
      .update(webhookEvents)
      .set({
        status: result.ok ? "processed" : "failed",
        errorMessage: result.error ?? null,
        processedAt: new Date(),
      })
      .where(eq(webhookEvents.id, event.id));

    if (!result.ok) {
      console.error(`[stripe-webhook] ${event.type} ${event.id} failed:`, result.error);
      // Return 500 so Stripe retries.
      return res.status(500).json({ received: false, error: result.error });
    }
    res.json({ received: true });
  });
}
