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
import type { Booking, BookingStatus } from "@/lib/types";

const STATUS_FILTERS: Array<{ id: "all" | BookingStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "on_road", label: "On road" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

const statusTone: Record<
  BookingStatus,
  "info" | "success" | "warning" | "danger" | "neutral"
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

export function VendorBookingsPage() {
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const { data, isLoading } = useQuery({
    queryKey: ["/api/vendors/me/bookings"],
    queryFn: () => api.get<{ bookings: Booking[] }>("/api/vendors/me/bookings"),
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const all = data?.bookings ?? [];
  const visible = filter === "all" ? all : all.filter((b) => b.status === filter);

  return (
    <>
      <PageHeader
        title="Bookings"
        subtitle="Reservations across all your listings."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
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

      <DataTable
        rows={visible}
        rowKey={(r) => r.id}
        emptyText="No bookings match this filter."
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
            header: "Dates",
            cell: (b) => (
              <div className="text-sm">
                <div>{formatDate(b.startDate)}</div>
                <div className="text-xs text-frost">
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
                <div className="font-display text-xs">
                  <div className="font-semibold">
                    {formatCents(b.totalPrice)}
                  </div>
                  {extras > 0 ? (
                    <div
                      className="text-frost"
                      title={`cleaning ${formatCents(b.cleaningFee ?? 0)} · service ${formatCents(b.serviceFee ?? 0)} · tax ${formatCents(b.taxes ?? 0)}`}
                    >
                      incl. {formatCents(extras)} extras
                    </div>
                  ) : null}
                </div>
              );
            },
            className: "whitespace-nowrap",
          },
          {
            header: "Your payout",
            cell: (b) => (
              <span className="font-display font-semibold text-aurora-green">
                {formatCents(b.vendorPayout)}
              </span>
            ),
            className: "whitespace-nowrap",
          },
          {
            header: "Created",
            cell: (b) => (
              <span className="text-xs text-frost">
                {formatDate(b.createdAt)}
              </span>
            ),
            className: "whitespace-nowrap",
          },
        ]}
      />
    </>
  );
}
