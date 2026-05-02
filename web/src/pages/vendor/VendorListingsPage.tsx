import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatCents, formatDate, formatNumber } from "@/lib/format";
import {
  Badge,
  DataTable,
  PageHeader,
  Spinner,
} from "@/components/ui";
import type { Listing } from "@/lib/types";

const statusTone: Record<Listing["status"], "success" | "warning" | "muted" | "danger"> = {
  active: "success",
  draft: "warning",
  paused: "muted",
  archived: "danger",
};

export function VendorListingsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["/api/vendors/me/listings"],
    queryFn: () => api.get<{ listings: Listing[] }>("/api/vendors/me/listings"),
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const listings = data?.listings ?? [];

  return (
    <>
      <PageHeader
        title="Listings"
        subtitle="Your active inventory across PickRV.com."
      />

      <DataTable
        rows={listings}
        rowKey={(r) => r.id}
        emptyText="No listings yet. Add your first vehicle from the mobile app."
        columns={[
          {
            header: "Title",
            cell: (r) => (
              <div>
                <div className="font-semibold text-snow">{r.title}</div>
                <div className="text-xs text-frost">
                  {r.stateCode} · /{r.slug}
                </div>
              </div>
            ),
          },
          {
            header: "Status",
            cell: (r) => (
              <div className="flex flex-col items-start gap-1">
                <Badge tone={statusTone[r.status]}>{r.status}</Badge>
                {r.isFeatured ? <Badge tone="purple">FEATURED</Badge> : null}
              </div>
            ),
          },
          {
            header: "Price / day",
            cell: (r) => (
              <span className="font-display font-semibold">
                {formatCents(r.pricePerDay)}
              </span>
            ),
            className: "whitespace-nowrap",
          },
          {
            header: "Bookings",
            cell: (r) => formatNumber(r.bookingsCount),
          },
          {
            header: "Views",
            cell: (r) => formatNumber(r.viewCount),
          },
          {
            header: "Rating",
            cell: (r) =>
              r.reviewCount > 0
                ? `${Number(r.rating ?? 0).toFixed(2)} (${r.reviewCount})`
                : "—",
          },
          {
            header: "Updated",
            cell: (r) => formatDate(r.updatedAt),
            className: "text-frost whitespace-nowrap",
          },
        ]}
      />
    </>
  );
}
