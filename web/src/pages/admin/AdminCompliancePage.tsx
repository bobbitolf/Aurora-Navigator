import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatCents, formatDateTime } from "@/lib/format";
import {
  Badge,
  DataTable,
  PageHeader,
  Spinner,
  StatCard,
} from "@/components/ui";

interface ComplianceVendor {
  vendorId: string;
  businessName: string;
  status: string;
  stateCode: string | null;
  kycStatus: string | null;
  stripeAccountId: string | null;
  chargesEnabled: boolean | null;
  payoutsEnabled: boolean | null;
  detailsSubmitted: boolean | null;
  verifiedAt: string | null;
  currentAgreementVersion: string | null;
  currentAgreementSignedAt: string | null;
}
interface WebhookEvent {
  id: string;
  type: string;
  status: string;
  errorMessage: string | null;
  attemptCount: number;
  receivedAt: string;
  processedAt: string | null;
}
interface PayoutRow {
  id: string;
  vendorId: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  arrivalDate: string | null;
  failureReason: string | null;
}
interface DisputeRow {
  id: string;
  stripeDisputeId: string;
  amount: number;
  currency: string;
  reason: string | null;
  status: string;
  evidenceDueBy: string | null;
  createdAt: string;
}

export function AdminCompliancePage() {
  const summary = useQuery({
    queryKey: ["/api/admin/compliance/summary"],
    queryFn: () =>
      api.get<{
        vendors: {
          total: number;
          verified: number;
          inProgress: number;
          notStarted: number;
        };
        openDisputes: number;
        failedWebhooks: number;
      }>("/api/admin/compliance/summary"),
  });
  const vendors = useQuery({
    queryKey: ["/api/admin/compliance/vendors"],
    queryFn: () =>
      api.get<{ vendors: ComplianceVendor[] }>(
        "/api/admin/compliance/vendors",
      ),
  });
  const webhooks = useQuery({
    queryKey: ["/api/admin/compliance/webhook-events"],
    queryFn: () =>
      api.get<{ events: WebhookEvent[] }>(
        "/api/admin/compliance/webhook-events",
      ),
  });
  const payouts = useQuery({
    queryKey: ["/api/admin/compliance/payouts"],
    queryFn: () =>
      api.get<{ payouts: PayoutRow[] }>("/api/admin/compliance/payouts"),
  });
  const disputes = useQuery({
    queryKey: ["/api/admin/compliance/disputes"],
    queryFn: () =>
      api.get<{ disputes: DisputeRow[] }>("/api/admin/compliance/disputes"),
  });

  return (
    <>
      <PageHeader
        title="Compliance"
        subtitle="KYC verification, payouts, disputes, and webhook health."
      />

      {summary.isLoading ? (
        <Spinner />
      ) : (
        <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="KYC verified"
            value={`${summary.data?.vendors.verified ?? 0} / ${summary.data?.vendors.total ?? 0}`}
            accent="green"
          />
          <StatCard
            label="In progress"
            value={summary.data?.vendors.inProgress ?? 0}
            accent="blue"
          />
          <StatCard
            label="Open disputes"
            value={summary.data?.openDisputes ?? 0}
            accent="amber"
          />
          <StatCard
            label="Failed webhooks"
            value={summary.data?.failedWebhooks ?? 0}
            accent="pink"
          />
        </div>
      )}

      <h2 className="mb-3 font-display text-lg font-semibold">Vendor KYC</h2>
      {vendors.isLoading ? (
        <Spinner />
      ) : (
        <DataTable
          rows={vendors.data?.vendors ?? []}
          rowKey={(r) => r.vendorId}
          emptyText="No vendors yet."
          columns={[
            { header: "Business", cell: (v) => v.businessName },
            {
              header: "State",
              cell: (v) => v.stateCode ?? "—",
              className: "text-xs text-frost",
            },
            { header: "Status", cell: (v) => <Badge>{v.status}</Badge> },
            {
              header: "KYC",
              cell: (v) => (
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
              ),
            },
            {
              header: "Stripe",
              cell: (v) => (
                <div className="flex flex-col items-start gap-1">
                  <Badge tone={v.chargesEnabled ? "success" : "muted"}>
                    charges {v.chargesEnabled ? "✓" : "✗"}
                  </Badge>
                  <Badge tone={v.payoutsEnabled ? "success" : "muted"}>
                    payouts {v.payoutsEnabled ? "✓" : "✗"}
                  </Badge>
                </div>
              ),
            },
            {
              header: "Agreement",
              cell: (v) => (
                <span className="text-xs text-frost">
                  {v.currentAgreementVersion ?? "—"}
                </span>
              ),
            },
          ]}
        />
      )}

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">
        Recent payouts
      </h2>
      {payouts.isLoading ? (
        <Spinner />
      ) : (
        <DataTable
          rows={payouts.data?.payouts ?? []}
          rowKey={(r) => r.id}
          emptyText="No payouts yet."
          columns={[
            {
              header: "ID",
              cell: (p) => (
                <span className="font-mono text-xs">{p.id.slice(0, 10)}</span>
              ),
            },
            {
              header: "Amount",
              cell: (p) => formatCents(p.amount, p.currency),
              className: "whitespace-nowrap",
            },
            { header: "Status", cell: (p) => <Badge>{p.status}</Badge> },
            {
              header: "Created",
              cell: (p) => formatDateTime(p.createdAt),
              className: "whitespace-nowrap text-xs text-frost",
            },
            {
              header: "Failure",
              cell: (p) => p.failureReason ?? "—",
              className: "text-xs text-red-300",
            },
          ]}
        />
      )}

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">
        Disputes
      </h2>
      {disputes.isLoading ? (
        <Spinner />
      ) : (
        <DataTable
          rows={disputes.data?.disputes ?? []}
          rowKey={(r) => r.id}
          emptyText="No disputes."
          columns={[
            {
              header: "Stripe ID",
              cell: (d) => (
                <span className="font-mono text-xs">{d.stripeDisputeId}</span>
              ),
            },
            {
              header: "Amount",
              cell: (d) => formatCents(d.amount, d.currency),
              className: "whitespace-nowrap",
            },
            { header: "Reason", cell: (d) => d.reason ?? "—" },
            {
              header: "Status",
              cell: (d) => <Badge tone="warning">{d.status}</Badge>,
            },
            {
              header: "Evidence due",
              cell: (d) => formatDateTime(d.evidenceDueBy),
              className: "whitespace-nowrap text-xs text-frost",
            },
          ]}
        />
      )}

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">
        Recent Stripe webhooks
      </h2>
      {webhooks.isLoading ? (
        <Spinner />
      ) : (
        <DataTable
          rows={webhooks.data?.events ?? []}
          rowKey={(r) => r.id}
          emptyText="No webhook events yet."
          columns={[
            {
              header: "Event ID",
              cell: (e) => (
                <span className="font-mono text-xs">{e.id.slice(0, 18)}</span>
              ),
            },
            { header: "Type", cell: (e) => e.type },
            {
              header: "Status",
              cell: (e) => (
                <Badge
                  tone={
                    e.status === "processed"
                      ? "success"
                      : e.status === "failed"
                        ? "danger"
                        : "info"
                  }
                >
                  {e.status}
                </Badge>
              ),
            },
            {
              header: "Attempts",
              cell: (e) => e.attemptCount,
              className: "text-xs text-frost",
            },
            {
              header: "Received",
              cell: (e) => formatDateTime(e.receivedAt),
              className: "whitespace-nowrap text-xs text-frost",
            },
            {
              header: "Error",
              cell: (e) =>
                e.errorMessage ? (
                  <span className="line-clamp-1 max-w-xs text-red-300">
                    {e.errorMessage}
                  </span>
                ) : (
                  "—"
                ),
              className: "text-xs",
            },
          ]}
        />
      )}
    </>
  );
}
