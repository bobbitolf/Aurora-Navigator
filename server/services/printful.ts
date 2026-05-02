/**
 * Printful POD integration — STUB.
 *
 * Real Printful integration would call:
 *   POST https://api.printful.com/orders
 * with line items keyed by `printfulVariantId` from each merch_product row.
 *
 * For task #5 we keep the surface stable so a real implementation can drop
 * in later. Set `PRINTFUL_API_KEY` to enable a thin live submission path
 * (it logs the call and returns a mock id if the key is missing).
 *
 * Money is in integer cents.
 */
import type { Order, OrderItem } from "@shared/schema";

export interface PrintfulRecipient {
  name: string;
  address1: string;
  address2?: string;
  city: string;
  state_code: string;
  country_code: string;
  zip: string;
  email?: string;
  phone?: string;
}

export interface PrintfulItem {
  variant_id?: string | null;
  quantity: number;
  retail_price: string;
  name: string;
}

export interface PrintfulOrderResult {
  id: string;
  status: "draft" | "submitted" | "skipped";
  submittedAt: string | null;
  raw?: unknown;
}

function hasMerchItems(items: OrderItem[]): boolean {
  return items.some((it) => it.itemType === "merch");
}

function recipientFromOrder(order: Order): PrintfulRecipient | null {
  const a = order.shippingAddress;
  if (!a) return null;
  return {
    name: order.customerName,
    address1: a.line1,
    address2: a.line2,
    city: a.city,
    state_code: a.state,
    country_code: a.country || "US",
    zip: a.postalCode,
    email: order.customerEmail,
    phone: order.customerPhone ?? undefined,
  };
}

/**
 * Submit a print-on-demand order to Printful for the merch line items in `order`.
 * Returns a stub result when no merch items exist or no API key is configured.
 */
export async function submitPrintfulOrder(
  order: Order,
  items: OrderItem[],
): Promise<PrintfulOrderResult> {
  if (!hasMerchItems(items)) {
    return { id: `none-${order.orderNumber}`, status: "skipped", submittedAt: null };
  }

  const recipient = recipientFromOrder(order);
  if (!recipient) {
    return { id: `noaddr-${order.orderNumber}`, status: "skipped", submittedAt: null };
  }

  const apiKey = process.env.PRINTFUL_API_KEY;
  const merchItems = items.filter((it) => it.itemType === "merch");
  const payloadItems: PrintfulItem[] = merchItems.map((it) => ({
    variant_id: null,
    quantity: it.quantity,
    retail_price: (it.unitPrice / 100).toFixed(2),
    name: it.title + (it.size ? ` (${it.size})` : ""),
  }));

  if (!apiKey) {
    console.log(
      `[printful] STUB submit order=${order.orderNumber} items=${payloadItems.length} ` +
        `total=${(order.total / 100).toFixed(2)} (set PRINTFUL_API_KEY to enable)`,
    );
    return {
      id: `stub-${order.orderNumber}`,
      status: "draft",
      submittedAt: new Date().toISOString(),
    };
  }

  try {
    const res = await fetch("https://api.printful.com/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        external_id: order.orderNumber,
        recipient,
        items: payloadItems,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { result?: { id?: number } };
    const id = json?.result?.id ? String(json.result.id) : `unknown-${order.orderNumber}`;
    return { id, status: "submitted", submittedAt: new Date().toISOString(), raw: json };
  } catch (err) {
    console.warn("[printful] live submit failed:", (err as Error).message);
    return {
      id: `error-${order.orderNumber}`,
      status: "draft",
      submittedAt: null,
    };
  }
}
