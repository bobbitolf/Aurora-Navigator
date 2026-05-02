import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatCents, formatDateTime } from "@/lib/format";
import { Badge, DataTable, PageHeader, Spinner } from "@/components/ui";

type Tab = "products" | "orders" | "designs";

interface ProductRow {
  id: string;
  title: string;
  slug: string;
  storeCategory: string;
  saleType: "rent" | "buy" | "both";
  price: number | null;
  pricePerDay: number | null;
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  vendorName: string | null;
}

interface OrderRow {
  id: string;
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  status:
    | "pending"
    | "paid"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "refunded";
  total: number;
  currency: string;
  paidAt: string | null;
  createdAt: string;
  fulfillmentStatus: string | null;
}

interface DesignRow {
  id: string;
  stateCode: string | null;
  title: string;
  theme: string;
  isPlaceholder: boolean;
  isActive: boolean;
  createdAt: string;
  stateName: string | null;
}

const STATUS_TONE: Record<
  OrderRow["status"],
  "success" | "warning" | "info" | "muted" | "danger" | "purple"
> = {
  pending: "warning",
  paid: "success",
  processing: "info",
  shipped: "info",
  delivered: "success",
  cancelled: "muted",
  refunded: "danger",
};

const SALE_TYPE_TONE: Record<
  ProductRow["saleType"],
  "success" | "info" | "purple"
> = {
  rent: "info",
  buy: "success",
  both: "purple",
};

export function AdminShopPage() {
  const [tab, setTab] = useState<Tab>("products");

  const productsQ = useQuery({
    queryKey: ["/api/admin/shop/products"],
    queryFn: () => api.get<{ products: ProductRow[] }>("/api/admin/shop/products"),
    enabled: tab === "products",
  });
  const ordersQ = useQuery({
    queryKey: ["/api/admin/shop/orders"],
    queryFn: () => api.get<{ orders: OrderRow[] }>("/api/admin/shop/orders"),
    enabled: tab === "orders",
  });
  const designsQ = useQuery({
    queryKey: ["/api/admin/shop/merch/designs"],
    queryFn: () =>
      api.get<{ designs: DesignRow[] }>("/api/admin/shop/merch/designs"),
    enabled: tab === "designs",
  });

  return (
    <>
      <PageHeader
        title="Shop"
        subtitle="Equipment, per-state merch designs, and customer orders."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {(
          [
            { id: "products", label: "Equipment" },
            { id: "orders", label: "Orders" },
            { id: "designs", label: "Merch designs" },
          ] as Array<{ id: Tab; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === t.id
                ? "border-aurora-green bg-aurora-green/15 text-aurora-green"
                : "border-white/10 bg-white/5 text-white/70 hover:border-white/20"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "products" &&
        (productsQ.isLoading ? (
          <Spinner />
        ) : (
          <DataTable<ProductRow>
            data={productsQ.data?.products ?? []}
            empty="No equipment yet."
            columns={[
              {
                header: "Product",
                cell: (p) => (
                  <div>
                    <div className="font-semibold text-white">{p.title}</div>
                    <div className="text-xs text-white/50">{p.slug}</div>
                  </div>
                ),
              },
              { header: "Vendor", cell: (p) => p.vendorName ?? "—" },
              {
                header: "Category",
                cell: (p) => <span className="capitalize">{p.storeCategory}</span>,
              },
              {
                header: "Sale type",
                cell: (p) => (
                  <Badge tone={SALE_TYPE_TONE[p.saleType]}>
                    {p.saleType.toUpperCase()}
                  </Badge>
                ),
              },
              {
                header: "Buy",
                cell: (p) => (p.price != null ? formatCents(p.price) : "—"),
              },
              {
                header: "Rent / day",
                cell: (p) =>
                  p.pricePerDay != null ? formatCents(p.pricePerDay) : "—",
              },
              { header: "Stock", cell: (p) => p.stock },
              {
                header: "Status",
                cell: (p) => (
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={p.isActive ? "success" : "muted"}>
                      {p.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {p.isFeatured && <Badge tone="purple">Featured</Badge>}
                  </div>
                ),
              },
            ]}
          />
        ))}

      {tab === "orders" &&
        (ordersQ.isLoading ? (
          <Spinner />
        ) : (
          <DataTable<OrderRow>
            data={ordersQ.data?.orders ?? []}
            empty="No orders yet."
            columns={[
              {
                header: "Order",
                cell: (o) => (
                  <div>
                    <div className="font-semibold text-white">
                      #{o.orderNumber}
                    </div>
                    <div className="text-xs text-white/50">
                      {formatDateTime(o.createdAt)}
                    </div>
                  </div>
                ),
              },
              {
                header: "Customer",
                cell: (o) => (
                  <div>
                    <div>{o.customerName}</div>
                    <div className="text-xs text-white/50">{o.customerEmail}</div>
                  </div>
                ),
              },
              {
                header: "Status",
                cell: (o) => (
                  <Badge tone={STATUS_TONE[o.status]}>
                    {o.status.toUpperCase()}
                  </Badge>
                ),
              },
              {
                header: "Fulfillment",
                cell: (o) => o.fulfillmentStatus ?? "—",
              },
              {
                header: "Total",
                cell: (o) => (
                  <span className="font-semibold text-white">
                    {formatCents(o.total, o.currency)}
                  </span>
                ),
              },
              {
                header: "Paid",
                cell: (o) => (o.paidAt ? formatDateTime(o.paidAt) : "—"),
              },
            ]}
          />
        ))}

      {tab === "designs" &&
        (designsQ.isLoading ? (
          <Spinner />
        ) : (
          <DataTable<DesignRow>
            data={designsQ.data?.designs ?? []}
            empty="No designs yet."
            columns={[
              {
                header: "Design",
                cell: (d) => (
                  <div>
                    <div className="font-semibold text-white">{d.title}</div>
                    <div className="text-xs text-white/50">{d.theme}</div>
                  </div>
                ),
              },
              {
                header: "State",
                cell: (d) =>
                  d.stateCode
                    ? `${d.stateCode} — ${d.stateName ?? ""}`
                    : "Global",
              },
              {
                header: "Source",
                cell: (d) => (
                  <Badge tone={d.isPlaceholder ? "warning" : "success"}>
                    {d.isPlaceholder ? "Placeholder" : "Final"}
                  </Badge>
                ),
              },
              {
                header: "Status",
                cell: (d) => (
                  <Badge tone={d.isActive ? "success" : "muted"}>
                    {d.isActive ? "Active" : "Inactive"}
                  </Badge>
                ),
              },
              {
                header: "Created",
                cell: (d) => formatDateTime(d.createdAt),
              },
            ]}
          />
        ))}
    </>
  );
}
