import type { Express, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import {
  invoices,
  bookings,
  vendors,
  listings,
  refunds,
} from "@shared/schema";
import { requireAuth } from "../auth";
import { storage } from "../storage";
import {
  generateInvoicePDF,
  generateCommissionStatementPDF,
  generateRefundCreditNotePDF,
} from "../services/invoice";
import { savePdf, resolveStoredPdfPath } from "../services/file-storage";
import { resolveCommissionBps, getPlatformSettings } from "../services/marketplace";

function handleError(res: Response, err: unknown) {
  const e = err as { message?: string; status?: number };
  console.error("[invoices] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

type InvoiceAccessResult =
  | { ok: true; invoice: typeof invoices.$inferSelect; error?: undefined }
  | { ok: false; invoice?: undefined; error: { status: number; message: string } };

async function loadInvoiceWithAccess(
  invoiceId: string,
  userId: string,
  role: string | undefined,
): Promise<InvoiceAccessResult> {
  const [invoice] = await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1);
  if (!invoice) return { ok: false, error: { status: 404, message: "Invoice not found" } };
  const isAdmin = role === "admin" || role === "superadmin";
  const isCustomer = invoice.customerId === userId;
  let isVendor = false;
  if (role === "vendor") {
    const [v] = await db.select().from(vendors).where(eq(vendors.userId, userId)).limit(1);
    isVendor = !!v && v.id === invoice.vendorId;
  }
  if (!isAdmin && !isCustomer && !isVendor) {
    return { ok: false, error: { status: 403, message: "Forbidden" } };
  }
  return { ok: true, invoice };
}

export function registerInvoiceRoutes(app: Express) {
  // ---------- List my invoices (customer) ----------
  app.get("/api/invoices/mine", requireAuth, async (req: Request, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(invoices)
        .where(eq(invoices.customerId, req.session.userId!))
        .limit(100);
      res.json({ invoices: rows });
    } catch (err) {
      handleError(res, err);
    }
  });

  // ---------- Single invoice JSON ----------
  app.get("/api/invoices/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const result = await loadInvoiceWithAccess(
        String(req.params.id),
        req.session.userId!,
        req.session.role,
      );
      if (!result.ok) {
        return res.status(result.error.status).json({ message: result.error.message });
      }
      res.json({ invoice: result.invoice });
    } catch (err) {
      handleError(res, err);
    }
  });

  // ---------- Invoice PDF ----------
  app.get("/api/invoices/:id/pdf", requireAuth, async (req: Request, res: Response) => {
    try {
      const result = await loadInvoiceWithAccess(
        String(req.params.id),
        req.session.userId!,
        req.session.role,
      );
      if (!result.ok) {
        return res.status(result.error.status).json({ message: result.error.message });
      }
      const invoice = result.invoice;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${invoice.invoiceNumber}.pdf"`,
      );

      // Prefer the durable copy persisted at issuance time. Fall back to
      // on-demand generation (and backfill `pdf_url`) for invoices issued
      // before persistence was introduced or whose stored file was lost.
      const storedPath = await resolveStoredPdfPath(invoice.pdfUrl);
      if (storedPath) {
        return res.sendFile(storedPath);
      }

      const [booking] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.id, invoice.bookingId))
        .limit(1);
      const vendor = await storage.getVendorById(invoice.vendorId);
      const customer = await storage.getUserById(invoice.customerId);
      const pdf = await generateInvoicePDF({
        invoice,
        booking: booking ?? null,
        vendor: vendor ?? null,
        customer: customer ?? null,
      });
      try {
        const pdfUrl = await savePdf({
          bucket: "invoices",
          id: invoice.id,
          data: pdf,
        });
        await db
          .update(invoices)
          .set({ pdfUrl })
          .where(eq(invoices.id, invoice.id));
      } catch (err) {
        console.warn(
          `[invoices] backfill of pdf_url for ${invoice.id} failed:`,
          (err as Error).message,
        );
      }
      res.send(pdf);
    } catch (err) {
      handleError(res, err);
    }
  });

  // ---------- Vendor commission statement PDF ----------
  app.get(
    "/api/bookings/:id/commission-statement.pdf",
    requireAuth,
    async (req: Request, res: Response) => {
      try {
        const bookingId = String(req.params.id);
        const [booking] = await db
          .select()
          .from(bookings)
          .where(eq(bookings.id, bookingId))
          .limit(1);
        if (!booking) return res.status(404).json({ message: "Booking not found" });

        const isAdmin =
          req.session.role === "admin" || req.session.role === "superadmin";
        let vendorRow: typeof vendors.$inferSelect | undefined;
        if (req.session.role === "vendor") {
          const [v] = await db
            .select()
            .from(vendors)
            .where(eq(vendors.userId, req.session.userId!))
            .limit(1);
          vendorRow = v;
        }
        const isVendorOwner = !!vendorRow && vendorRow.id === booking.vendorId;
        if (!isAdmin && !isVendorOwner) {
          return res.status(403).json({ message: "Forbidden" });
        }

        const [vendorFull] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.id, booking.vendorId))
          .limit(1);
        if (!vendorFull) return res.status(404).json({ message: "Vendor not found" });

        const [listingRow] = await db
          .select({ categoryId: listings.categoryId })
          .from(listings)
          .where(eq(listings.id, booking.listingId))
          .limit(1);

        const settings = await getPlatformSettings();
        // Same resolution order as the live payment path so the statement
        // always matches what was actually charged.
        const commissionBps = await resolveCommissionBps({
          vendor: vendorFull,
          categoryId: listingRow?.categoryId,
          settings,
        });

        const customer = await storage.getUserById(booking.customerId);
        const statementNumber = `PR-CS-${booking.id.slice(0, 8).toUpperCase()}`;
        const pdf = await generateCommissionStatementPDF({
          booking,
          vendor: vendorFull,
          customer: customer ?? null,
          grossCents: booking.totalPrice,
          platformFeeCents: booking.platformFee,
          serviceFeeCents: booking.serviceFee,
          commissionBps,
          netPayoutCents: booking.vendorPayout,
          statementNumber,
          issuedAt: new Date(),
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `inline; filename="${statementNumber}.pdf"`,
        );
        res.send(pdf);
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Refund credit note PDF ----------
  app.get(
    "/api/refunds/:id/credit-note.pdf",
    requireAuth,
    async (req: Request, res: Response) => {
      try {
        const refundId = String(req.params.id);
        const [refund] = await db
          .select()
          .from(refunds)
          .where(eq(refunds.id, refundId))
          .limit(1);
        if (!refund) return res.status(404).json({ message: "Refund not found" });

        const [booking] = refund.bookingId
          ? await db.select().from(bookings).where(eq(bookings.id, refund.bookingId)).limit(1)
          : [undefined];

        const isAdmin =
          req.session.role === "admin" || req.session.role === "superadmin";
        const isCustomer = !!booking && booking.customerId === req.session.userId;
        let isVendorOwner = false;
        if (booking && req.session.role === "vendor") {
          const [v] = await db
            .select()
            .from(vendors)
            .where(eq(vendors.userId, req.session.userId!))
            .limit(1);
          isVendorOwner = !!v && v.id === booking.vendorId;
        }
        if (!isAdmin && !isCustomer && !isVendorOwner) {
          return res.status(403).json({ message: "Forbidden" });
        }

        const vendor = booking ? await storage.getVendorById(booking.vendorId) : null;
        const customer = booking ? await storage.getUserById(booking.customerId) : null;
        const [invoice] = booking
          ? await db.select().from(invoices).where(eq(invoices.bookingId, booking.id)).limit(1)
          : [undefined];

        const pdf = await generateRefundCreditNotePDF({
          refund,
          booking: booking ?? null,
          vendor: vendor ?? null,
          customer: customer ?? null,
          invoiceNumber: invoice?.invoiceNumber ?? null,
          reasonText: refund.reason ?? "Customer refund",
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `inline; filename="CN-${refund.id.slice(0, 8).toUpperCase()}.pdf"`,
        );
        res.send(pdf);
      } catch (err) {
        handleError(res, err);
      }
    },
  );

  // ---------- Invoice for a specific booking (helper) ----------
  app.get(
    "/api/bookings/:id/invoice",
    requireAuth,
    async (req: Request, res: Response) => {
      try {
        const [invoice] = await db
          .select()
          .from(invoices)
          .where(eq(invoices.bookingId, String(req.params.id)))
          .limit(1);
        if (!invoice) return res.status(404).json({ message: "Invoice not yet issued" });
        const result = await loadInvoiceWithAccess(
          invoice.id,
          req.session.userId!,
          req.session.role,
        );
        if (!result.ok) {
          return res.status(result.error.status).json({ message: result.error.message });
        }
        res.json({ invoice: result.invoice });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
