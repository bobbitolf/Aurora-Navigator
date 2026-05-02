import PDFDocument from "pdfkit";
import type { Booking, Invoice, User, Vendor } from "@shared/schema";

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
