import PDFDocument from "pdfkit";
import type { Booking, Invoice, Refund, User, Vendor } from "@shared/schema";

const BRAND_GREEN = "#00E89D";
const BRAND_PURPLE = "#8B5CF6";
const TEXT_DARK = "#0F172A";
const TEXT_MUTED = "#64748B";

function fmtUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().split("T")[0];
}

export type InvoiceContext = {
  invoice: Invoice;
  booking: Booking | null;
  vendor: Vendor | null;
  customer: User | null;
};

/**
 * Generate a single-page A4 PDF invoice using PDFKit. Returns a Buffer of the
 * full document — caller can stream it as `application/pdf` or store it.
 */
export async function generateInvoicePDF(ctx: InvoiceContext): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: `PickRV Invoice ${ctx.invoice.invoiceNumber}` } });
      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // ---- Header ----
      doc
        .fillColor(BRAND_GREEN)
        .fontSize(28)
        .text("PickRV", 50, 50, { continued: false });
      doc
        .fillColor(TEXT_MUTED)
        .fontSize(10)
        .text("PickRV.com — Multi-vendor rental marketplace", 50, 80);

      doc
        .fillColor(TEXT_DARK)
        .fontSize(20)
        .text(`Invoice`, 0, 50, { align: "right", width: 545 });
      doc
        .fillColor(TEXT_MUTED)
        .fontSize(10)
        .text(ctx.invoice.invoiceNumber, 0, 75, { align: "right", width: 545 })
        .text(`Issued: ${fmtDate(ctx.invoice.issuedAt ?? ctx.invoice.createdAt)}`, 0, 90, {
          align: "right",
          width: 545,
        })
        .text(`Status: ${ctx.invoice.status.toUpperCase()}`, 0, 105, {
          align: "right",
          width: 545,
        });

      doc.moveTo(50, 135).lineTo(545, 135).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();

      // ---- Bill to / from ----
      let y = 155;
      doc.fillColor(TEXT_DARK).fontSize(11).text("Billed to", 50, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.customer?.fullName ?? ctx.customer?.email ?? "Customer", 50, y + 16);
      doc.text(ctx.customer?.email ?? "", 50, y + 30);

      doc.fillColor(TEXT_DARK).fontSize(11).text("Vendor", 320, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.vendor?.businessName ?? "—", 320, y + 16);
      if (ctx.vendor?.contactEmail) doc.text(ctx.vendor.contactEmail, 320, y + 30);
      if (ctx.vendor?.city) doc.text(`${ctx.vendor.city}, ${ctx.vendor.stateCode ?? ""}`, 320, y + 44);

      // ---- Booking summary ----
      y = 235;
      if (ctx.booking) {
        doc.fillColor(TEXT_DARK).fontSize(11).text("Booking", 50, y);
        doc.fontSize(10).fillColor(TEXT_MUTED);
        doc.text(`Confirmation: ${ctx.booking.confirmationCode ?? ctx.booking.id.slice(0, 8)}`, 50, y + 16);
        doc.text(
          `Dates: ${fmtDate(ctx.booking.startDate)} → ${fmtDate(ctx.booking.endDate)} (${ctx.booking.daysCount} days)`,
          50,
          y + 30,
        );
        if (ctx.booking.pickupLocation) {
          doc.text(`Pickup: ${ctx.booking.pickupLocation}`, 50, y + 44);
        }
        y += 80;
      } else {
        y += 20;
      }

      // ---- Line items table ----
      doc.moveTo(50, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 10;

      doc.fillColor(TEXT_MUTED).fontSize(9);
      doc.text("DESCRIPTION", 50, y);
      doc.text("QTY", 340, y, { width: 40, align: "right" });
      doc.text("UNIT", 390, y, { width: 70, align: "right" });
      doc.text("TOTAL", 470, y, { width: 75, align: "right" });
      y += 18;
      doc.moveTo(50, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 8;

      const items = ctx.invoice.lineItems ?? [];
      doc.fillColor(TEXT_DARK).fontSize(10);
      for (const item of items) {
        doc.text(item.label, 50, y, { width: 280 });
        doc.text(String(item.quantity), 340, y, { width: 40, align: "right" });
        doc.text(fmtUsd(item.unitCents), 390, y, { width: 70, align: "right" });
        doc.text(fmtUsd(item.totalCents), 470, y, { width: 75, align: "right" });
        y += 20;
      }
      if (items.length === 0) {
        doc.fillColor(TEXT_MUTED).text("No line items.", 50, y);
        y += 20;
      }

      // ---- Totals ----
      y += 10;
      doc.moveTo(340, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 8;
      doc.fillColor(TEXT_MUTED).fontSize(10);
      doc.text("Subtotal", 340, y, { width: 130, align: "right" });
      doc.fillColor(TEXT_DARK).text(fmtUsd(ctx.invoice.subtotal), 470, y, { width: 75, align: "right" });
      y += 16;
      doc.fillColor(TEXT_MUTED).text("Service fees", 340, y, { width: 130, align: "right" });
      doc.fillColor(TEXT_DARK).text(fmtUsd(ctx.invoice.fees), 470, y, { width: 75, align: "right" });
      y += 16;
      doc.fillColor(TEXT_MUTED).text("Taxes", 340, y, { width: 130, align: "right" });
      doc.fillColor(TEXT_DARK).text(fmtUsd(ctx.invoice.taxes), 470, y, { width: 75, align: "right" });
      y += 18;
      doc.moveTo(340, y).lineTo(545, y).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
      y += 8;
      doc.fillColor(TEXT_DARK).fontSize(13).text("TOTAL", 340, y, { width: 130, align: "right" });
      doc.fillColor(BRAND_GREEN).fontSize(15).text(fmtUsd(ctx.invoice.total), 470, y, { width: 75, align: "right" });

      // ---- Footer ----
      const footerY = 760;
      doc.fontSize(8).fillColor(TEXT_MUTED);
      doc.text(
        "PickRV.com is a marketplace platform that facilitates rental transactions between independent vendors and customers. " +
          "PickRV is not a party to the rental agreement and does not own, operate, or insure listed vehicles. " +
          "Rentals are subject to the vendor's terms and the PickRV Terms of Service. " +
          "Refunds and cancellations follow the PickRV Refund & Cancellation Policy.",
        50,
        footerY,
        { width: 495, align: "center" },
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

export type CommissionStatementContext = {
  booking: Booking;
  vendor: Vendor;
  customer: User | null;
  grossCents: number;
  platformFeeCents: number;
  serviceFeeCents: number;
  commissionBps: number;
  netPayoutCents: number;
  statementNumber: string;
  issuedAt: Date;
};

/**
 * Vendor-facing commission statement: per-booking breakdown of gross,
 * platform commission, service fee, and net payout. PDF intended to be
 * issued to the vendor at the same time as the customer invoice.
 */
export async function generateCommissionStatementPDF(
  ctx: CommissionStatementContext,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        info: { Title: `PickRV Commission Statement ${ctx.statementNumber}` },
      });
      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.fillColor(BRAND_GREEN).fontSize(28).text("PickRV", 50, 50);
      doc.fillColor(TEXT_MUTED).fontSize(10).text("Vendor commission statement", 50, 80);

      doc
        .fillColor(TEXT_DARK)
        .fontSize(20)
        .text("Statement", 0, 50, { align: "right", width: 545 });
      doc
        .fillColor(TEXT_MUTED)
        .fontSize(10)
        .text(ctx.statementNumber, 0, 75, { align: "right", width: 545 })
        .text(`Issued: ${fmtDate(ctx.issuedAt)}`, 0, 90, { align: "right", width: 545 });

      doc.moveTo(50, 135).lineTo(545, 135).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();

      let y = 155;
      doc.fillColor(TEXT_DARK).fontSize(11).text("Vendor", 50, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.vendor.businessName, 50, y + 16);
      if (ctx.vendor.contactEmail) doc.text(ctx.vendor.contactEmail, 50, y + 30);
      if (ctx.vendor.city)
        doc.text(`${ctx.vendor.city}, ${ctx.vendor.stateCode ?? ""}`, 50, y + 44);

      doc.fillColor(TEXT_DARK).fontSize(11).text("Booking", 320, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(
        `Confirmation: ${ctx.booking.confirmationCode ?? ctx.booking.id.slice(0, 8)}`,
        320,
        y + 16,
      );
      doc.text(
        `Dates: ${fmtDate(ctx.booking.startDate)} → ${fmtDate(ctx.booking.endDate)}`,
        320,
        y + 30,
      );
      if (ctx.customer)
        doc.text(`Customer: ${ctx.customer.fullName ?? ctx.customer.email}`, 320, y + 44);

      y = 240;
      doc.moveTo(50, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 12;

      doc.fillColor(TEXT_MUTED).fontSize(9);
      doc.text("BREAKDOWN", 50, y);
      doc.text("AMOUNT", 470, y, { width: 75, align: "right" });
      y += 18;

      const rows: { label: string; cents: number; emphasize?: boolean }[] = [
        { label: "Gross customer charge", cents: ctx.grossCents },
        {
          label: `PickRV platform commission (${(ctx.commissionBps / 100).toFixed(2)}% of subtotal)`,
          cents: -1 * (ctx.grossCents - ctx.serviceFeeCents - ctx.netPayoutCents - ctx.serviceFeeCents > 0
            ? ctx.platformFeeCents - ctx.serviceFeeCents
            : ctx.platformFeeCents - ctx.serviceFeeCents),
        },
        { label: "PickRV customer service fee (retained)", cents: -1 * ctx.serviceFeeCents },
        { label: "Net payout to vendor", cents: ctx.netPayoutCents, emphasize: true },
      ];
      // Cleaner: recompute commission portion explicitly
      rows[1] = {
        label: `PickRV platform commission (${(ctx.commissionBps / 100).toFixed(2)}% of subtotal)`,
        cents: -1 * (ctx.platformFeeCents - ctx.serviceFeeCents),
      };

      for (const r of rows) {
        if (r.emphasize) {
          doc.moveTo(50, y).lineTo(545, y).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
          y += 6;
          doc.fillColor(TEXT_DARK).fontSize(13).text(r.label, 50, y);
          doc.fillColor(BRAND_GREEN).fontSize(15).text(fmtUsd(r.cents), 470, y, {
            width: 75,
            align: "right",
          });
          y += 24;
        } else {
          doc.fillColor(TEXT_DARK).fontSize(10).text(r.label, 50, y, { width: 380 });
          const negative = r.cents < 0;
          doc
            .fillColor(negative ? "#B91C1C" : TEXT_DARK)
            .text((negative ? "-" : "") + fmtUsd(Math.abs(r.cents)), 470, y, {
              width: 75,
              align: "right",
            });
          y += 18;
        }
      }

      const footerY = 760;
      doc.fontSize(8).fillColor(TEXT_MUTED);
      doc.text(
        "This statement reflects the marketplace transaction processed through Stripe Connect. " +
          "Payout timing follows your Stripe payout schedule and may be delayed by chargebacks, holds, or refunds. " +
          "PickRV will issue an annual IRS Form 1099-K through Stripe based on gross receipts before commission. " +
          "See the PickRV Vendor Agreement for full terms.",
        50,
        footerY,
        { width: 495, align: "center" },
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

export type RefundCreditNoteContext = {
  refund: Refund;
  booking: Booking | null;
  vendor: Vendor | null;
  customer: User | null;
  invoiceNumber: string | null;
  reasonText: string;
};

/**
 * Customer-facing credit note for a refund. PDF mirrors the invoice layout
 * but shows the refunded amount as a negative line and references the
 * original invoice number for accounting reconciliation.
 */
export async function generateRefundCreditNotePDF(
  ctx: RefundCreditNoteContext,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        info: { Title: `PickRV Credit Note ${ctx.refund.id.slice(0, 8)}` },
      });
      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.fillColor(BRAND_GREEN).fontSize(28).text("PickRV", 50, 50);
      doc.fillColor(TEXT_MUTED).fontSize(10).text("PickRV.com — Credit note", 50, 80);

      doc
        .fillColor(TEXT_DARK)
        .fontSize(20)
        .text("Credit Note", 0, 50, { align: "right", width: 545 });
      doc
        .fillColor(TEXT_MUTED)
        .fontSize(10)
        .text(`CN-${ctx.refund.id.slice(0, 8).toUpperCase()}`, 0, 75, {
          align: "right",
          width: 545,
        })
        .text(
          `Issued: ${fmtDate(ctx.refund.completedAt ?? ctx.refund.createdAt)}`,
          0,
          90,
          { align: "right", width: 545 },
        );
      if (ctx.invoiceNumber) {
        doc.text(`Original invoice: ${ctx.invoiceNumber}`, 0, 105, {
          align: "right",
          width: 545,
        });
      }

      doc.moveTo(50, 135).lineTo(545, 135).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();

      let y = 155;
      doc.fillColor(TEXT_DARK).fontSize(11).text("Refunded to", 50, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.customer?.fullName ?? ctx.customer?.email ?? "Customer", 50, y + 16);
      doc.text(ctx.customer?.email ?? "", 50, y + 30);

      doc.fillColor(TEXT_DARK).fontSize(11).text("Vendor", 320, y);
      doc.fontSize(10).fillColor(TEXT_MUTED);
      doc.text(ctx.vendor?.businessName ?? "—", 320, y + 16);

      y = 235;
      if (ctx.booking) {
        doc.fillColor(TEXT_DARK).fontSize(11).text("Booking", 50, y);
        doc.fontSize(10).fillColor(TEXT_MUTED);
        doc.text(
          `Confirmation: ${ctx.booking.confirmationCode ?? ctx.booking.id.slice(0, 8)}`,
          50,
          y + 16,
        );
        doc.text(
          `Dates: ${fmtDate(ctx.booking.startDate)} → ${fmtDate(ctx.booking.endDate)}`,
          50,
          y + 30,
        );
        y += 60;
      }

      doc.moveTo(50, y).lineTo(545, y).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      y += 12;

      doc.fillColor(TEXT_MUTED).fontSize(9);
      doc.text("DESCRIPTION", 50, y);
      doc.text("AMOUNT", 470, y, { width: 75, align: "right" });
      y += 18;

      doc.fillColor(TEXT_DARK).fontSize(10).text(`Refund — ${ctx.reasonText}`, 50, y, {
        width: 380,
      });
      doc.fillColor("#B91C1C").text("-" + fmtUsd(ctx.refund.amount), 470, y, {
        width: 75,
        align: "right",
      });
      y += 24;

      doc.moveTo(340, y).lineTo(545, y).strokeColor(BRAND_PURPLE).lineWidth(1).stroke();
      y += 8;
      doc.fillColor(TEXT_DARK).fontSize(13).text("CREDITED", 340, y, {
        width: 130,
        align: "right",
      });
      doc.fillColor(BRAND_GREEN).fontSize(15).text(fmtUsd(ctx.refund.amount), 470, y, {
        width: 75,
        align: "right",
      });

      const footerY = 760;
      doc.fontSize(8).fillColor(TEXT_MUTED);
      doc.text(
        "Funds were returned to the original payment method through Stripe and typically appear within 5–10 business days. " +
          "This credit note is issued for accounting purposes and references the original invoice. " +
          "Refunds and cancellations follow the PickRV Refund & Cancellation Policy.",
        50,
        footerY,
        { width: 495, align: "center" },
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
