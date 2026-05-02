import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { formatCents, formatNumber } from "@/lib/format";
import { PageHeader, Spinner, StatCard, Badge } from "@/components/ui";
import type { AdminStats } from "@/lib/types";

interface ComplianceSummary {
  vendors: {
    total: number;
    verified: number;
    inProgress: number;
    notStarted: number;
  };
  openDisputes: number;
  failedWebhooks: number;
}

export function AdminHomePage() {
  const stats = useQuery({
    queryKey: ["/api/admin/stats"],
    queryFn: () => api.get<AdminStats>("/api/admin/stats"),
  });
  const compliance = useQuery({
    queryKey: ["/api/admin/compliance/summary"],
    queryFn: () =>
      api.get<ComplianceSummary>("/api/admin/compliance/summary"),
  });

  if (stats.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const s = stats.data;
  const c = compliance.data;

  return (
    <>
      <PageHeader
        title="Marketplace overview"
        subtitle="Vendors, listings, bookings, and platform health."
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={formatNumber(s?.users.total)}
          hint={`${formatNumber(s?.users.customers)} customers · ${formatNumber(s?.users.vendors)} vendors`}
          accent="blue"
        />
        <StatCard
          label="Vendors"
          value={formatNumber(s?.vendors.approved)}
          hint={`${formatNumber(s?.vendors.pending + (s?.vendors.review ?? 0))} awaiting approval`}
          accent="green"
        />
        <StatCard
          label="Active listings"
          value={formatNumber(s?.listings.active)}
          hint={`${formatNumber(s?.listings.total)} total`}
          accent="purple"
        />
        <StatCard
          label="Platform fees"
          value={formatCents(s?.bookings.platformFeeCents)}
          hint={`${formatCents(s?.bookings.grossCents)} gross GMV`}
          accent="amber"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="glass-card-strong p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">
              Vendor approvals
            </h2>
            <Link
              to="/admin/vendors?status=pending"
              className="text-xs font-semibold text-aurora-green hover:underline"
            >
              Review queue →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Row label="Pending" value={s?.vendors.pending ?? 0} tone="warning" />
            <Row label="In review" value={s?.vendors.review ?? 0} tone="info" />
            <Row
              label="Approved"
              value={s?.vendors.approved ?? 0}
              tone="success"
            />
            <Row
              label="Suspended"
              value={s?.vendors.suspended ?? 0}
              tone="danger"
            />
          </div>
        </div>

        <div className="glass-card-strong p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">
              Compliance health
            </h2>
            <Link
              to="/admin/compliance"
              className="text-xs font-semibold text-aurora-green hover:underline"
            >
              Open dashboard →
            </Link>
          </div>
          {compliance.isLoading || !c ? (
            <Spinner />
          ) : (
            <div className="space-y-3 text-sm">
              <Row
                label="KYC verified"
                value={`${c.vendors.verified} / ${c.vendors.total}`}
                tone="success"
              />
              <Row
                label="In progress"
                value={c.vendors.inProgress}
                tone="info"
              />
              <Row
                label="Not started"
                value={c.vendors.notStarted}
                tone="warning"
              />
              <Row
                label="Open disputes"
                value={c.openDisputes}
                tone={c.openDisputes > 0 ? "danger" : "muted"}
              />
              <Row
                label="Failed webhooks"
                value={c.failedWebhooks}
                tone={c.failedWebhooks > 0 ? "danger" : "muted"}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function Row({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone: "success" | "warning" | "info" | "danger" | "muted";
}) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2">
      <span className="text-frost">{label}</span>
      <Badge tone={tone}>{value}</Badge>
    </div>
  );
}
