import type { Express, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { invoices, bookings, vendors } from "@shared/schema";
import { requireAuth } from "../auth";
import { storage } from "../storage";
import { generateInvoicePDF } from "../services/invoice";

function handleError(res: Response, err: unknown) {
  const e = err as { message?: string; status?: number };
  console.error("[invoices] error:", err);
  return res.status(e.status ?? 500).json({ message: e.message ?? "Server error" });
}

async function loadInvoiceWithAccess(
  invoiceId: string,
  userId: string,
  role: string | undefined,
) {
  const [invoice] = await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1);
  if (!invoice) return { error: { status: 404, message: "Invoice not found" } } as const;
  const isAdmin = role === "admin" || role === "superadmin";
  const isCustomer = invoice.customerId === userId;
  let isVendor = false;
  if (role === "vendor") {
    const [v] = await db.select().from(vendors).where(eq(vendors.userId, userId)).limit(1);
    isVendor = !!v && v.id === invoice.vendorId;
  }
  if (!isAdmin && !isCustomer && !isVendor) {
    return { error: { status: 403, message: "Forbidden" } } as const;
  }
  return { invoice } as const;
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
      if ("error" in result) {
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
      if ("error" in result) {
        return res.status(result.error.status).json({ message: result.error.message });
      }
      const invoice = result.invoice;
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
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${invoice.invoiceNumber}.pdf"`,
      );
      res.send(pdf);
    } catch (err) {
      handleError(res, err);
    }
  });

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
        if ("error" in result) {
          return res.status(result.error.status).json({ message: result.error.message });
        }
        res.json({ invoice: result.invoice });
      } catch (err) {
        handleError(res, err);
      }
    },
  );
}
