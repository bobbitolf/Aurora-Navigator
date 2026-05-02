import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatCents, formatDate } from "@/lib/format";
import {
  Badge,
  DataTable,
  PageHeader,
  Spinner,
  StatCard,
} from "@/components/ui";
import type { Payout, VendorStats } from "@/lib/types";

const tone: Record<
  Payout["status"],
  "success" | "info" | "warning" | "danger"
> = {
  paid: "success",
  in_transit: "info",
  pending: "warning",
  failed: "danger",
};

export function VendorPayoutsPage() {
  const stats = useQuery({
    queryKey: ["/api/vendors/me/stats"],
    queryFn: () => api.get<VendorStats>("/api/vendors/me/stats"),
  });
  const list = useQuery({
    queryKey: ["/api/vendors/me/payouts"],
    queryFn: () => api.get<{ payouts: Payout[] }>("/api/vendors/me/payouts"),
  });

  if (list.isLoading || stats.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Payouts"
        subtitle="Stripe Connect payouts to your bank account."
      />

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <StatCard
          label="Pending payouts"
          value={formatCents(stats.data?.payouts.pendingCents)}
          accent="amber"
        />
        <StatCard
          label="Paid all-time"
          value={formatCents(stats.data?.payouts.paidCents)}
          accent="green"
        />
        <StatCard
          label="KYC status"
          value={stats.data?.kyc?.status ?? "not_started"}
          hint={
            stats.data?.kyc?.payoutsEnabled
              ? "Payouts enabled"
              : "Payouts disabled"
          }
          accent={stats.data?.kyc?.status === "verified" ? "green" : "purple"}
        />
      </div>

      <DataTable
        rows={list.data?.payouts ?? []}
        rowKey={(r) => r.id}
        emptyText="No payouts yet. Completed bookings generate payouts after the holding period."
        columns={[
          {
            header: "ID",
            cell: (p) => (
              <span className="font-mono text-xs">
                {p.stripePayoutId ?? p.id.slice(0, 10)}
              </span>
            ),
          },
          {
            header: "Amount",
            cell: (p) => (
              <span className="font-display font-semibold text-aurora-green">
                {formatCents(p.amount, p.currency)}
              </span>
            ),
            className: "whitespace-nowrap",
          },
          {
            header: "Status",
            cell: (p) => <Badge tone={tone[p.status]}>{p.status}</Badge>,
          },
          {
            header: "Booking",
            cell: (p) => (
              <span className="font-mono text-xs text-frost">
                {p.bookingId ? p.bookingId.slice(0, 10) : "—"}
              </span>
            ),
          },
          {
            header: "Arrival",
            cell: (p) => formatDate(p.arrivalDate),
            className: "whitespace-nowrap",
          },
          {
            header: "Created",
            cell: (p) => (
              <span className="text-xs text-frost">
                {formatDate(p.createdAt)}
              </span>
            ),
            className: "whitespace-nowrap",
          },
        ]}
      />
    </>
  );
}
