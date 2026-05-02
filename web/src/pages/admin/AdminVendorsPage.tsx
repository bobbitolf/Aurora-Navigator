import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  Badge,
  DataTable,
  PageHeader,
  Spinner,
} from "@/components/ui";
import type { AdminVendorRow, VendorStatus } from "@/lib/types";

const statusTone: Record<
  VendorStatus,
  "success" | "warning" | "info" | "danger" | "muted"
> = {
  approved: "success",
  pending: "warning",
  review: "info",
  suspended: "danger",
  rejected: "danger",
};

const FILTERS: Array<{ id: "all" | VendorStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "review", label: "In review" },
  { id: "approved", label: "Approved" },
  { id: "suspended", label: "Suspended" },
  { id: "rejected", label: "Rejected" },
];

export function AdminVendorsPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get("status") as VendorStatus | null) ?? "all";

  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/vendors", status],
    queryFn: () =>
      api.get<{ vendors: AdminVendorRow[] }>(
        `/api/admin/vendors${status !== "all" ? `?status=${status}` : ""}`,
      ),
  });

  const setStatus = useMutation({
    mutationFn: async ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: VendorStatus;
      reason?: string;
    }) => {
      await api.patch(`/api/admin/vendors/${id}/status`, { status, reason });
    },
    onSettled: () => {
      setBusyId(null);
      qc.invalidateQueries({ queryKey: ["/api/admin/vendors"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/compliance/summary"] });
    },
  });

  function changeStatus(id: string, next: VendorStatus) {
    let reason: string | undefined;
    if (next === "suspended" || next === "rejected") {
      reason = window.prompt(`Reason to ${next} this vendor?`) ?? undefined;
      if (reason === undefined) return;
    }
    setBusyId(id);
    setStatus.mutate({ id, status: next, reason });
  }

  return (
    <>
      <PageHeader title="Vendors" subtitle="Marketplace operator approvals." />

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => {
              if (f.id === "all") {
                params.delete("status");
              } else {
                params.set("status", f.id);
              }
              setParams(params, { replace: true });
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              status === f.id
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
          rows={data?.vendors ?? []}
          rowKey={(r) => r.id}
          emptyText="No vendors match this filter."
          columns={[
            {
              header: "Business",
              cell: (v) => (
                <div>
                  <div className="font-semibold">
                    {v.businessName}{" "}
                    {v.isSystemVendor ? (
                      <Badge tone="purple">SYSTEM</Badge>
                    ) : null}
                  </div>
                  <div className="text-xs text-frost">
                    {v.city ?? "—"}
                    {v.stateCode ? `, ${v.stateCode}` : ""} · /{v.slug}
                  </div>
                </div>
              ),
            },
            {
              header: "Status",
              cell: (v) => <Badge tone={statusTone[v.status]}>{v.status}</Badge>,
            },
            {
              header: "Tier",
              cell: (v) => {
                const tier = v.tier ?? "self_service";
                const tone =
                  tier === "pickrv_owned"
                    ? "purple"
                    : tier === "api_partner"
                      ? "info"
                      : "muted";
                const label =
                  tier === "pickrv_owned"
                    ? "PickRV"
                    : tier === "api_partner"
                      ? "API"
                      : "Self";
                return <Badge tone={tone}>{label}</Badge>;
              },
            },
            {
              header: "KYC",
              cell: (v) => (
                <div className="flex flex-col items-start gap-1">
                  <Badge
                    tone={
                      v.kycStatus === "verified"
                        ? "success"
                        : v.kycStatus === "rejected"
                          ? "danger"
                          : "muted"
                    }
                  >
                    {v.kycStatus ?? "not_started"}
                  </Badge>
                  {v.payoutsEnabled ? (
                    <span className="text-[10px] uppercase tracking-wider text-aurora-green">
                      payouts on
                    </span>
                  ) : null}
                </div>
              ),
            },
            {
              header: "Contact",
              cell: (v) => (
                <div className="text-xs">
                  <div className="text-snow">{v.contactEmail ?? "—"}</div>
                  <div className="text-frost">{v.contactPhone ?? "—"}</div>
                </div>
              ),
            },
            {
              header: "Created",
              cell: (v) => (
                <span className="text-xs text-frost">
                  {formatDate(v.createdAt)}
                </span>
              ),
              className: "whitespace-nowrap",
            },
            {
              header: "Actions",
              cell: (v) => (
                <div className="flex flex-wrap gap-1">
                  {v.status !== "approved" ? (
                    <button
                      disabled={busyId === v.id}
                      onClick={() => changeStatus(v.id, "approved")}
                      className="rounded-lg bg-emerald-500/15 px-2 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                    >
                      Approve
                    </button>
                  ) : null}
                  {v.status !== "suspended" ? (
                    <button
                      disabled={busyId === v.id}
                      onClick={() => changeStatus(v.id, "suspended")}
                      className="rounded-lg bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 disabled:opacity-50"
                    >
                      Suspend
                    </button>
                  ) : null}
                  {v.status !== "rejected" ? (
                    <button
                      disabled={busyId === v.id}
                      onClick={() => changeStatus(v.id, "rejected")}
                      className="rounded-lg bg-red-500/15 px-2 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/25 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
