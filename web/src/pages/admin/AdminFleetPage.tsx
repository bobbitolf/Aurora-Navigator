import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Truck, Plus, Upload } from "lucide-react";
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
  FleetAsset,
  FleetAssetStatus,
  FleetContract,
  FleetContractStatus,
  FleetStats,
} from "@/lib/types";

const CONTRACT_STATUS_TONE: Record<FleetContractStatus, "success" | "info" | "warning" | "muted"> = {
  active: "success",
  negotiating: "info",
  expired: "muted",
  terminated: "warning",
};

const ASSET_STATUS_TONE: Record<FleetAssetStatus, "success" | "info" | "warning" | "muted"> = {
  available: "success",
  rented: "info",
  maintenance: "warning",
  out_of_service: "muted",
};

interface ContractForm {
  contractCode: string;
  supplierLegalName: string;
  vehicleCount: number;
  status: FleetContractStatus;
}

const EMPTY_CONTRACT: ContractForm = {
  contractCode: "",
  supplierLegalName: "",
  vehicleCount: 0,
  status: "negotiating",
};

interface AssetForm {
  contractId: string;
  assetCode: string;
  vin: string;
  year: number | "";
  make: string;
  model: string;
  pricePerDayCents: number | "";
  currentStateCode: string;
  currentCity: string;
}

const EMPTY_ASSET: AssetForm = {
  contractId: "",
  assetCode: "",
  vin: "",
  year: "",
  make: "",
  model: "",
  pricePerDayCents: "",
  currentStateCode: "",
  currentCity: "",
};

export function AdminFleetPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"contracts" | "assets">("contracts");
  const [creatingContract, setCreatingContract] = useState(false);
  const [creatingAsset, setCreatingAsset] = useState(false);
  const [contractForm, setContractForm] = useState<ContractForm>(EMPTY_CONTRACT);
  const [assetForm, setAssetForm] = useState<AssetForm>(EMPTY_ASSET);

  const statsQ = useQuery({
    queryKey: ["/api/admin/fleet/stats"],
    queryFn: () => api.get<FleetStats>("/api/admin/fleet/stats"),
  });

  const contractsQ = useQuery({
    queryKey: ["/api/admin/fleet/contracts"],
    queryFn: () =>
      api.get<{ contracts: FleetContract[] }>("/api/admin/fleet/contracts"),
  });

  const assetsQ = useQuery({
    queryKey: ["/api/admin/fleet/assets"],
    queryFn: () => api.get<{ assets: FleetAsset[] }>("/api/admin/fleet/assets"),
  });

  const createContract = useMutation({
    mutationFn: (input: ContractForm) =>
      api.post("/api/admin/fleet/contracts", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/contracts"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/stats"] });
      setContractForm(EMPTY_CONTRACT);
      setCreatingContract(false);
    },
  });

  const createAsset = useMutation({
    mutationFn: (input: AssetForm) =>
      api.post("/api/admin/fleet/assets", {
        ...input,
        vin: input.vin || null,
        year: input.year === "" ? null : input.year,
        make: input.make || null,
        model: input.model || null,
        currentStateCode: input.currentStateCode || null,
        currentCity: input.currentCity || null,
        pricePerDayCents:
          input.pricePerDayCents === "" ? null : input.pricePerDayCents,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/assets"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/stats"] });
      setAssetForm(EMPTY_ASSET);
      setCreatingAsset(false);
    },
  });

  const publishAsset = useMutation({
    mutationFn: (id: string) =>
      api.post(`/api/admin/fleet/assets/${id}/publish`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/assets"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/stats"] });
    },
  });
  const publishError = (publishAsset.error as Error | null)?.message ?? null;

  const contracts = contractsQ.data?.contracts ?? [];
  const assets = assetsQ.data?.assets ?? [];
  const stats = statsQ.data;

  const contractById = useMemo(() => {
    return new Map(contracts.map((c) => [c.id, c]));
  }, [contracts]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="PickRV Fleet"
        subtitle="Vehicles operated directly by PickRV — zero commission, settled to the platform account (pickrv_owned tier)."
        actions={
          tab === "contracts" ? (
            <button
              className="btn-primary"
              onClick={() => setCreatingContract((v) => !v)}
            >
              <Plus size={16} />
              {creatingContract ? "Cancel" : "New contract"}
            </button>
          ) : (
            <button
              className="btn-primary"
              onClick={() => setCreatingAsset((v) => !v)}
              disabled={contracts.length === 0}
            >
              <Truck size={16} />
              {creatingAsset ? "Cancel" : "New asset"}
            </button>
          )
        }
      />

      {stats && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard label="Contracts" value={stats.contracts.total} accent="green" />
          <StatCard label="Active contracts" value={stats.contracts.active} accent="blue" />
          <StatCard label="Total assets" value={stats.assets.total} accent="purple" />
          <StatCard label="Available now" value={stats.assets.available} accent="amber" />
        </div>
      )}

      <div className="flex gap-2 border-b border-white/5">
        <TabButton active={tab === "contracts"} onClick={() => setTab("contracts")}>
          Contracts ({contracts.length})
        </TabButton>
        <TabButton active={tab === "assets"} onClick={() => setTab("assets")}>
          Assets ({assets.length})
        </TabButton>
      </div>

      {tab === "contracts" && (
        <>
          {creatingContract && (
            <form
              className="glass-card-strong space-y-4 p-6"
              onSubmit={(e) => {
                e.preventDefault();
                createContract.mutate(contractForm);
              }}
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Contract code (uppercase)">
                  <input
                    className="input"
                    required
                    pattern="[A-Z0-9-]+"
                    placeholder="WEST-COAST-2026-001"
                    value={contractForm.contractCode}
                    onChange={(e) =>
                      setContractForm((f) => ({
                        ...f,
                        contractCode: e.target.value.toUpperCase(),
                      }))
                    }
                  />
                </Field>
                <Field label="Counter-party legal name">
                  <input
                    className="input"
                    required
                    placeholder="West Coast RV Holdings, LLC"
                    value={contractForm.supplierLegalName}
                    onChange={(e) =>
                      setContractForm((f) => ({
                        ...f,
                        supplierLegalName: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Planned vehicle count">
                  <input
                    className="input"
                    type="number"
                    min={0}
                    value={contractForm.vehicleCount}
                    onChange={(e) =>
                      setContractForm((f) => ({
                        ...f,
                        vehicleCount: Number(e.target.value),
                      }))
                    }
                  />
                </Field>
                <Field label="Status">
                  <select
                    className="input"
                    value={contractForm.status}
                    onChange={(e) =>
                      setContractForm((f) => ({
                        ...f,
                        status: e.target.value as FleetContractStatus,
                      }))
                    }
                  >
                    <option value="negotiating">Negotiating</option>
                    <option value="active">Active</option>
                    <option value="expired">Expired</option>
                    <option value="terminated">Terminated</option>
                  </select>
                </Field>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCreatingContract(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={createContract.isPending}
                >
                  {createContract.isPending ? "Creating…" : "Create contract"}
                </button>
              </div>
            </form>
          )}

          {contractsQ.isLoading ? (
            <Spinner />
          ) : contracts.length === 0 ? (
            <EmptyState
              title="No fleet contracts yet"
              hint="Add a contract to start tracking the legal/financial agreements behind PickRV-owned vehicles."
            />
          ) : (
            <DataTable
              rows={contracts}
              rowKey={(c) => c.id}
              columns={[
                {
                  header: "Code",
                  cell: (c) => (
                    <div>
                      <div className="font-semibold text-snow">{c.contractCode}</div>
                      <div className="text-xs text-frost">{c.supplierLegalName}</div>
                    </div>
                  ),
                },
                {
                  header: "Status",
                  cell: (c) => (
                    <Badge tone={CONTRACT_STATUS_TONE[c.status]}>{c.status}</Badge>
                  ),
                },
                {
                  header: "Planned units",
                  cell: (c) => c.vehicleCount,
                },
                {
                  header: "Active",
                  cell: (c) => c.contractStart
                    ? new Date(c.contractStart).toLocaleDateString()
                    : "—",
                },
              ]}
            />
          )}
        </>
      )}

      {tab === "assets" && (
        <>
          {publishError && (
            <div
              className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
              data-testid="publish-error"
            >
              <strong className="font-semibold">Could not publish: </strong>
              {publishError}
            </div>
          )}
          {creatingAsset && (
            <form
              className="glass-card-strong space-y-4 p-6"
              onSubmit={(e) => {
                e.preventDefault();
                createAsset.mutate(assetForm);
              }}
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label="Contract">
                  <select
                    className="input"
                    required
                    value={assetForm.contractId}
                    onChange={(e) =>
                      setAssetForm((f) => ({ ...f, contractId: e.target.value }))
                    }
                  >
                    <option value="">— select contract —</option>
                    {contracts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.contractCode}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Asset code">
                  <input
                    className="input"
                    required
                    placeholder="PICKRV-WC-0001"
                    value={assetForm.assetCode}
                    onChange={(e) =>
                      setAssetForm((f) => ({ ...f, assetCode: e.target.value }))
                    }
                  />
                </Field>
                <Field label="VIN">
                  <input
                    className="input"
                    value={assetForm.vin}
                    onChange={(e) =>
                      setAssetForm((f) => ({ ...f, vin: e.target.value }))
                    }
                  />
                </Field>
                <Field label="Year">
                  <input
                    className="input"
                    type="number"
                    min={1980}
                    max={2100}
                    value={assetForm.year}
                    onChange={(e) =>
                      setAssetForm((f) => ({
                        ...f,
                        year: e.target.value === "" ? "" : Number(e.target.value),
                      }))
                    }
                  />
                </Field>
                <Field label="Make">
                  <input
                    className="input"
                    placeholder="Winnebago"
                    value={assetForm.make}
                    onChange={(e) =>
                      setAssetForm((f) => ({ ...f, make: e.target.value }))
                    }
                  />
                </Field>
                <Field label="Model">
                  <input
                    className="input"
                    placeholder="Travato"
                    value={assetForm.model}
                    onChange={(e) =>
                      setAssetForm((f) => ({ ...f, model: e.target.value }))
                    }
                  />
                </Field>
                <Field label="State (2-letter)">
                  <input
                    className="input"
                    maxLength={2}
                    placeholder="CA"
                    value={assetForm.currentStateCode}
                    onChange={(e) =>
                      setAssetForm((f) => ({
                        ...f,
                        currentStateCode: e.target.value.toUpperCase(),
                      }))
                    }
                  />
                </Field>
                <Field label="City">
                  <input
                    className="input"
                    value={assetForm.currentCity}
                    onChange={(e) =>
                      setAssetForm((f) => ({ ...f, currentCity: e.target.value }))
                    }
                  />
                </Field>
                <Field label="Price / day (cents)">
                  <input
                    className="input"
                    type="number"
                    min={0}
                    placeholder="24900"
                    value={assetForm.pricePerDayCents}
                    onChange={(e) =>
                      setAssetForm((f) => ({
                        ...f,
                        pricePerDayCents:
                          e.target.value === "" ? "" : Number(e.target.value),
                      }))
                    }
                  />
                </Field>
              </div>
              {createAsset.error && (
                <div className="text-sm text-red-300">
                  {(createAsset.error as Error).message}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCreatingAsset(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={createAsset.isPending}
                >
                  {createAsset.isPending ? "Creating…" : "Create asset"}
                </button>
              </div>
            </form>
          )}

          {assetsQ.isLoading ? (
            <Spinner />
          ) : assets.length === 0 ? (
            <EmptyState
              title="No fleet assets yet"
              hint="Add individual vehicles to a contract, then publish each one to surface it in the marketplace."
            />
          ) : (
            <DataTable
              rows={assets}
              rowKey={(a) => a.id}
              columns={[
                {
                  header: "Asset",
                  cell: (a) => (
                    <div>
                      <div className="font-semibold text-snow">{a.assetCode}</div>
                      <div className="text-xs text-frost">
                        {[a.year, a.make, a.model].filter(Boolean).join(" ") || "—"}
                      </div>
                    </div>
                  ),
                },
                {
                  header: "Contract",
                  cell: (a) => (
                    <span className="text-xs text-frost">
                      {contractById.get(a.contractId)?.contractCode ?? a.contractId.slice(0, 8)}
                    </span>
                  ),
                },
                {
                  header: "Location",
                  cell: (a) => (
                    <span className="text-xs text-frost">
                      {a.currentStateCode ?? "—"}
                      {a.currentCity ? ` · ${a.currentCity}` : ""}
                    </span>
                  ),
                },
                {
                  header: "$/day",
                  cell: (a) =>
                    a.pricePerDayCents != null
                      ? `$${(a.pricePerDayCents / 100).toFixed(0)}`
                      : "—",
                },
                {
                  header: "Status",
                  cell: (a) => <Badge tone={ASSET_STATUS_TONE[a.status]}>{a.status}</Badge>,
                },
                {
                  header: "Listing",
                  className: "text-right",
                  cell: (a) =>
                    a.listingId ? (
                      <Badge tone="success">Published</Badge>
                    ) : (
                      <button
                        className="btn-secondary !py-1 text-xs"
                        data-testid={`publish-asset-${a.assetCode}`}
                        disabled={
                          publishAsset.isPending &&
                          publishAsset.variables === a.id
                        }
                        onClick={() => publishAsset.mutate(a.id)}
                      >
                        <Upload size={12} />
                        {publishAsset.isPending &&
                        publishAsset.variables === a.id
                          ? "Publishing…"
                          : "Publish"}
                      </button>
                    ),
                },
              ]}
            />
          )}
        </>
      )}
    </div>
  );
}

function TabButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "px-4 py-2 text-sm font-semibold transition " +
        (active
          ? "border-b-2 border-aurora-green text-aurora-green"
          : "text-frost hover:text-snow")
      }
    >
      {children}
    </button>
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
