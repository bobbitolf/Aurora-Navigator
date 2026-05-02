import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatCents, formatDate, formatNumber } from "@/lib/format";
import {
  Badge,
  DataTable,
  PageHeader,
  Spinner,
} from "@/components/ui";
import type { AdminListingRow, ListingStatus } from "@/lib/types";

const tone: Record<
  ListingStatus,
  "success" | "warning" | "muted" | "danger"
> = {
  active: "success",
  draft: "warning",
  paused: "muted",
  archived: "danger",
};

const FILTERS: Array<{ id: "all" | ListingStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "draft", label: "Drafts" },
  { id: "paused", label: "Paused" },
  { id: "archived", label: "Archived" },
];

export function AdminListingsPage() {
  const [filter, setFilter] = useState<"all" | ListingStatus>("all");
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/listings", filter],
    queryFn: () =>
      api.get<{ listings: AdminListingRow[] }>(
        `/api/admin/listings${filter !== "all" ? `?status=${filter}` : ""}`,
      ),
  });

  const setStatus = useMutation({
    mutationFn: async ({
      id,
      status,
      isFeatured,
    }: {
      id: string;
      status: ListingStatus;
      isFeatured?: boolean;
    }) => {
      await api.patch(`/api/admin/listings/${id}/status`, {
        status,
        isFeatured,
      });
    },
    onSettled: () => {
      setBusyId(null);
      qc.invalidateQueries({ queryKey: ["/api/admin/listings"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
  });

  return (
    <>
      <PageHeader
        title="Listings moderation"
        subtitle="Approve, pause, archive, or feature inventory."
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
          rows={data?.listings ?? []}
          rowKey={(r) => r.id}
          emptyText="No listings match this filter."
          columns={[
            {
              header: "Listing",
              cell: (l) => (
                <div>
                  <div className="font-semibold">{l.title}</div>
                  <div className="text-xs text-frost">
                    {l.stateCode} · /{l.slug}
                  </div>
                </div>
              ),
            },
            {
              header: "Vendor",
              cell: (l) => (
                <div className="text-xs">
                  <div className="text-snow">{l.vendorBusinessName ?? "—"}</div>
                  <Badge
                    tone={l.vendorStatus === "approved" ? "success" : "warning"}
                  >
                    {l.vendorStatus ?? "n/a"}
                  </Badge>
                </div>
              ),
            },
            {
              header: "Status",
              cell: (l) => (
                <div className="flex flex-col items-start gap-1">
                  <Badge tone={tone[l.status]}>{l.status}</Badge>
                  {l.isFeatured ? <Badge tone="purple">FEATURED</Badge> : null}
                </div>
              ),
            },
            {
              header: "Price",
              cell: (l) => (
                <span className="font-display font-semibold">
                  {formatCents(l.pricePerDay)}
                </span>
              ),
              className: "whitespace-nowrap",
            },
            {
              header: "Stats",
              cell: (l) => (
                <span className="text-xs text-frost">
                  {formatNumber(l.bookingsCount)} bk · {formatNumber(l.viewCount)}{" "}
                  views
                </span>
              ),
            },
            {
              header: "Created",
              cell: (l) => (
                <span className="text-xs text-frost">
                  {formatDate(l.createdAt)}
                </span>
              ),
              className: "whitespace-nowrap",
            },
            {
              header: "Actions",
              cell: (l) => {
                const disabled = busyId === l.id;
                return (
                  <div className="flex flex-wrap gap-1">
                    {l.status !== "active" ? (
                      <button
                        disabled={disabled}
                        onClick={() => {
                          setBusyId(l.id);
                          setStatus.mutate({ id: l.id, status: "active" });
                        }}
                        className="rounded-lg bg-emerald-500/15 px-2 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                      >
                        Activate
                      </button>
                    ) : null}
                    {l.status !== "paused" ? (
                      <button
                        disabled={disabled}
                        onClick={() => {
                          setBusyId(l.id);
                          setStatus.mutate({ id: l.id, status: "paused" });
                        }}
                        className="rounded-lg bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 disabled:opacity-50"
                      >
                        Pause
                      </button>
                    ) : null}
                    {l.status !== "archived" ? (
                      <button
                        disabled={disabled}
                        onClick={() => {
                          setBusyId(l.id);
                          setStatus.mutate({ id: l.id, status: "archived" });
                        }}
                        className="rounded-lg bg-red-500/15 px-2 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/25 disabled:opacity-50"
                      >
                        Archive
                      </button>
                    ) : null}
                    <button
                      disabled={disabled}
                      onClick={() => {
                        setBusyId(l.id);
                        setStatus.mutate({
                          id: l.id,
                          status: l.status,
                          isFeatured: !l.isFeatured,
                        });
                      }}
                      className="rounded-lg bg-aurora-purple/15 px-2 py-1 text-xs font-semibold text-aurora-purple hover:bg-aurora-purple/25 disabled:opacity-50"
                    >
                      {l.isFeatured ? "Unfeature" : "Feature"}
                    </button>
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
