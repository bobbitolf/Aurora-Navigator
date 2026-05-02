import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plug, Play, RefreshCw, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import {
  Badge,
  DataTable,
  EmptyState,
  PageHeader,
  Spinner,
  StatCard,
} from "@/components/ui";
import type {
  SupplierAdapterType,
  SupplierIntegration,
  SupplierStatus,
  SupplierSyncLogRow,
} from "@/lib/types";

const ADAPTER_LABELS: Record<SupplierAdapterType, string> = {
  generic_feed: "Generic JSON feed",
  cruise_america: "Cruise America",
  el_monte: "El Monte RV",
  outdoorsy: "Outdoorsy",
  rvshare: "RVshare",
};

const STATUS_TONE: Record<SupplierStatus, "success" | "warning" | "danger" | "muted"> = {
  active: "success",
  paused: "warning",
  errored: "danger",
  disabled: "muted",
};

interface CreateForm {
  externalSource: string;
  name: string;
  adapterType: SupplierAdapterType;
  baseUrl: string;
  credentialsRef: string;
  status: SupplierStatus;
}

const EMPTY_FORM: CreateForm = {
  externalSource: "",
  name: "",
  adapterType: "generic_feed",
  baseUrl: "",
  credentialsRef: "",
  status: "paused",
};

export function AdminSuppliersPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState<CreateForm>(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/suppliers"],
    queryFn: () => api.get<{ suppliers: SupplierIntegration[] }>("/api/admin/suppliers"),
  });

  const { data: logsData } = useQuery({
    queryKey: ["/api/admin/suppliers", selected, "logs"],
    queryFn: () =>
      selected
        ? api.get<{ logs: SupplierSyncLogRow[] }>(
            `/api/admin/suppliers/${selected}/logs`,
          )
        : Promise.resolve({ logs: [] }),
    enabled: !!selected,
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateForm) =>
      api.post<{ supplier: SupplierIntegration }>("/api/admin/suppliers", {
        ...input,
        baseUrl: input.baseUrl || null,
        credentialsRef: input.credentialsRef || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/suppliers"] });
      setForm(EMPTY_FORM);
      setCreating(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SupplierStatus }) =>
      api.patch(`/api/admin/suppliers/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/admin/suppliers"] }),
  });

  const syncMutation = useMutation({
    mutationFn: (id: string) =>
      api.post<{ result: { created: number; updated: number; errors: number } }>(
        `/api/admin/suppliers/${id}/sync`,
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/suppliers"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/suppliers", selected, "logs"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.del(`/api/admin/suppliers/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/suppliers"] });
      setSelected(null);
    },
  });

  const suppliers = data?.suppliers ?? [];
  const stats = useMemo(() => {
    return {
      total: suppliers.length,
      active: suppliers.filter((s) => s.status === "active").length,
      errored: suppliers.filter((s) => s.status === "errored").length,
      paused: suppliers.filter((s) => s.status === "paused").length,
    };
  }, [suppliers]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Supplier Integrations"
        subtitle="API partners that pull RV inventory into the marketplace (api_partner tier)."
        actions={
          <button
            className="btn-primary"
            onClick={() => setCreating((v) => !v)}
            disabled={createMutation.isPending}
          >
            <Plug size={16} />
            {creating ? "Cancel" : "New supplier"}
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Configured" value={stats.total} accent="green" />
        <StatCard label="Active" value={stats.active} accent="blue" />
        <StatCard label="Paused" value={stats.paused} accent="amber" />
        <StatCard label="Errored" value={stats.errored} accent="pink" />
      </div>

      {creating && (
        <form
          className="glass-card-strong space-y-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate(form);
          }}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="External source (machine key)">
              <input
                className="input"
                required
                pattern="[a-z0-9_-]+"
                placeholder="cruise-america-west"
                value={form.externalSource}
                onChange={(e) =>
                  setForm((f) => ({ ...f, externalSource: e.target.value }))
                }
              />
            </Field>
            <Field label="Display name">
              <input
                className="input"
                required
                placeholder="Cruise America (West Region)"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </Field>
            <Field label="Adapter">
              <select
                className="input"
                value={form.adapterType}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    adapterType: e.target.value as SupplierAdapterType,
                  }))
                }
              >
                {Object.entries(ADAPTER_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Initial status">
              <select
                className="input"
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as SupplierStatus,
                  }))
                }
              >
                <option value="paused">Paused</option>
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </Field>
            <Field label="Base URL (optional)">
              <input
                className="input"
                type="url"
                placeholder="https://partner.example.com/inventory.json"
                value={form.baseUrl}
                onChange={(e) => setForm((f) => ({ ...f, baseUrl: e.target.value }))}
              />
            </Field>
            <Field label="Credentials secret name (Replit env var)">
              <input
                className="input"
                placeholder="CRUISE_AMERICA_API_KEY"
                value={form.credentialsRef}
                onChange={(e) =>
                  setForm((f) => ({ ...f, credentialsRef: e.target.value }))
                }
              />
            </Field>
          </div>
          {createMutation.error && (
            <div className="text-sm text-red-300">
              {(createMutation.error as Error).message}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCreating(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create supplier"}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Spinner />
        </div>
      ) : suppliers.length === 0 ? (
        <EmptyState
          title="No suppliers configured yet"
          hint="Create a supplier integration to pull RV inventory from a third-party fleet API into the marketplace."
        />
      ) : (
        <DataTable
          rows={suppliers}
          rowKey={(s) => s.id}
          columns={[
            {
              header: "Source",
              cell: (s) => (
                <div>
                  <button
                    className="text-left font-semibold text-snow hover:text-aurora-green"
                    onClick={() => setSelected(s.id === selected ? null : s.id)}
                  >
                    {s.name}
                  </button>
                  <div className="text-xs text-frost">{s.externalSource}</div>
                </div>
              ),
            },
            {
              header: "Adapter",
              cell: (s) => (
                <span className="text-sm text-frost">{ADAPTER_LABELS[s.adapterType]}</span>
              ),
            },
            {
              header: "Status",
              cell: (s) => (
                <Badge tone={STATUS_TONE[s.status]}>{s.status}</Badge>
              ),
            },
            {
              header: "Last sync",
              cell: (s) => (
                <div className="text-xs text-frost">
                  {s.lastSyncFinishedAt
                    ? new Date(s.lastSyncFinishedAt).toLocaleString()
                    : "—"}
                  {s.lastError && (
                    <div className="mt-1 text-red-300">{s.lastError}</div>
                  )}
                </div>
              ),
            },
            {
              header: "Actions",
              className: "text-right",
              cell: (s) => (
                <div className="flex justify-end gap-2">
                  <button
                    className="btn-secondary !px-2 !py-1"
                    title="Sync now"
                    disabled={syncMutation.isPending}
                    onClick={() => syncMutation.mutate(s.id)}
                  >
                    <RefreshCw size={14} />
                  </button>
                  <button
                    className="btn-secondary !px-2 !py-1"
                    title={s.status === "active" ? "Pause" : "Activate"}
                    onClick={() =>
                      updateMutation.mutate({
                        id: s.id,
                        status: s.status === "active" ? "paused" : "active",
                      })
                    }
                  >
                    <Play size={14} />
                  </button>
                  <button
                    className="btn-secondary !px-2 !py-1 text-red-300"
                    title="Delete"
                    onClick={() => {
                      if (confirm(`Remove supplier ${s.externalSource}? This cancels all queued sync jobs.`))
                        deleteMutation.mutate(s.id);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {selected && logsData && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold">Recent sync runs</h2>
          {logsData.logs.length === 0 ? (
            <EmptyState
              title="No sync runs yet"
              hint="Click the refresh icon on a supplier to trigger an inventory pull."
            />
          ) : (
            <DataTable
              rows={logsData.logs}
              rowKey={(l) => l.id}
              columns={[
                {
                  header: "Started",
                  cell: (l) => (
                    <span className="text-xs text-frost">
                      {new Date(l.startedAt).toLocaleString()}
                    </span>
                  ),
                },
                {
                  header: "Status",
                  cell: (l) => <Badge tone={l.status === "succeeded" ? "success" : l.status === "failed" ? "danger" : "info"}>{l.status}</Badge>,
                },
                {
                  header: "Seen",
                  cell: (l) => l.listingsSeen,
                },
                {
                  header: "Created",
                  cell: (l) => l.listingsCreated,
                },
                {
                  header: "Updated",
                  cell: (l) => l.listingsUpdated,
                },
                {
                  header: "Errors",
                  cell: (l) => (
                    <span className={l.errorCount > 0 ? "text-red-300" : ""}>
                      {l.errorCount}
                    </span>
                  ),
                },
              ]}
            />
          )}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-frost">
        {label}
      </div>
      {children}
    </label>
  );
}
