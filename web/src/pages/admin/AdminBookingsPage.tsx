import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatCents, formatDate } from "@/lib/format";
import {
  Badge,
  DataTable,
  PageHeader,
  Spinner,
} from "@/components/ui";
import type { AdminBookingRow, BookingStatus } from "@/lib/types";

const statusTone: Record<
  BookingStatus,
  "info" | "success" | "warning" | "danger"
> = {
  pending: "warning",
  confirmed: "info",
  pickup: "info",
  on_road: "info",
  return: "info",
  completed: "success",
  cancelled: "danger",
  refunded: "danger",
};

const FILTERS: Array<{ id: "all" | BookingStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

export function AdminBookingsPage() {
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/bookings", filter],
    queryFn: () =>
      api.get<{ bookings: AdminBookingRow[] }>(
        `/api/admin/bookings${filter !== "all" ? `?status=${filter}` : ""}`,
      ),
  });

  return (
    <>
      <PageHeader
        title="All bookings"
        subtitle="Marketplace-wide reservations and revenue."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.id
                ? "border-aurora-green bg-aurora-green/15 text-aurora-green"
                : "border-white/10 bg-white/5 text-frost hover:bg-white/10"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex h-32 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <DataTable
          rows={data?.bookings ?? []}
          rowKey={(r) => r.id}
          emptyText="No bookings yet."
          columns={[
            {
              header: "Code",
              cell: (b) => (
                <span className="font-mono text-xs">
                  {b.confirmationCode ?? b.id.slice(0, 8)}
                </span>
              ),
            },
            {
              header: "Customer",
              cell: (b) => (
                <div className="text-xs">
                  <div className="text-snow">{b.customerName ?? "—"}</div>
                  <div className="text-frost">{b.customerEmail ?? "—"}</div>
                </div>
              ),
            },
            {
              header: "Vendor",
              cell: (b) => b.vendorBusinessName ?? "—",
            },
            {
              header: "Listing",
              cell: (b) => (
                <span className="line-clamp-1">{b.listingTitle ?? "—"}</span>
              ),
            },
            {
              header: "Dates",
              cell: (b) => (
                <div className="text-xs">
                  <div>{formatDate(b.startDate)}</div>
                  <div className="text-frost">
                    → {formatDate(b.endDate)} · {b.daysCount}d
                  </div>
                </div>
              ),
            },
            {
              header: "Status",
              cell: (b) => <Badge tone={statusTone[b.status]}>{b.status}</Badge>,
            },
            {
              header: "Total",
              cell: (b) => {
                const extras =
                  (b.cleaningFee ?? 0) +
                  (b.serviceFee ?? 0) +
                  (b.taxes ?? 0);
                return (
                  <div className="text-right font-display text-xs">
                    <div className="font-bold">{formatCents(b.totalPrice)}</div>
                    <div className="text-frost">
                      fee {formatCents(b.platformFee)}
                    </div>
                    {extras > 0 ? (
                      <div
                        className="text-frost/70"
                        title={`cleaning ${formatCents(b.cleaningFee ?? 0)} · service ${formatCents(b.serviceFee ?? 0)} · tax ${formatCents(b.taxes ?? 0)}`}
                      >
                        +extras {formatCents(extras)}
                      </div>
                    ) : null}
                    {b.securityDeposit ? (
                      <div className="text-frost/60">
                        dep {formatCents(b.securityDeposit)}
                      </div>
                    ) : null}
                  </div>
                );
              },
            },
          ]}
        />
      )}
    </>
  );
}
