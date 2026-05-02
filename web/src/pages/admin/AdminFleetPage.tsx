import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Truck,
  Plus,
  Upload,
  FileSpreadsheet,
  MapPin,
  DollarSign,
  Wrench,
  CheckSquare,
  Square,
} from "lucide-react";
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

interface VehicleCategory {
  id: string;
  slug: string;
  name: string;
}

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
  categoryId: string;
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
  categoryId: "",
  pricePerDayCents: "",
  currentStateCode: "",
  currentCity: "",
};

type BulkPanel =
  | { kind: "none" }
  | { kind: "state"; stateCode: string; currentCity: string }
  | {
      kind: "pricing";
      mode: "absolute" | "multiplier";
      pricePerDayCents: number | "";
      multiplier: number | "";
    }
  | { kind: "import"; raw: string; mappedContractId: string }
  | { kind: "outOfService"; assetId: string; reason: string; pauseListing: boolean };

const BULK_NONE: BulkPanel = { kind: "none" };

export function AdminFleetPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"contracts" | "assets" | "pricing">("contracts");
  const [creatingContract, setCreatingContract] = useState(false);
  const [creatingAsset, setCreatingAsset] = useState(false);
  const [contractForm, setContractForm] = useState<ContractForm>(EMPTY_CONTRACT);
  const [assetForm, setAssetForm] = useState<AssetForm>(EMPTY_ASSET);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulk, setBulk] = useState<BulkPanel>(BULK_NONE);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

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

  const categoriesQ = useQuery({
    queryKey: ["/api/categories"],
    queryFn: () => api.get<{ categories: VehicleCategory[] }>("/api/categories"),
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
        categoryId: input.categoryId || null,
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

  const refreshAssets = () => {
    qc.invalidateQueries({ queryKey: ["/api/admin/fleet/assets"] });
    qc.invalidateQueries({ queryKey: ["/api/admin/fleet/stats"] });
  };

  const bulkState = useMutation({
    mutationFn: (input: {
      assetIds: string[];
      stateCode: string;
      currentCity?: string | null;
    }) => api.post("/api/admin/fleet/assets/bulk-state", input),
    onSuccess: (data: any) => {
      refreshAssets();
      setSelected(new Set());
      setBulk(BULK_NONE);
      setActionMsg(`Reassigned ${data?.updated ?? selected.size} asset(s).`);
    },
  });

  const bulkPricing = useMutation({
    mutationFn: (input: {
      assetIds: string[];
      pricePerDayCents?: number;
      multiplier?: number;
    }) => api.post("/api/admin/fleet/assets/bulk-pricing", input),
    onSuccess: (data: any) => {
      refreshAssets();
      setSelected(new Set());
      setBulk(BULK_NONE);
      setActionMsg(`Updated pricing on ${data?.updated ?? selected.size} asset(s).`);
    },
  });

  const outOfService = useMutation({
    mutationFn: (input: {
      assetId: string;
      reason: string;
      pauseListing: boolean;
    }) =>
      api.post(`/api/admin/fleet/assets/${input.assetId}/out-of-service`, {
        reason: input.reason,
        pauseListing: input.pauseListing,
      }),
    onSuccess: () => {
      refreshAssets();
      setBulk(BULK_NONE);
      setActionMsg("Asset marked out of service.");
    },
  });

  const bulkImport = useMutation({
    mutationFn: async (input: { contractId: string; csv: string }) => {
      const rows = parseCsv(input.csv).map((row) => ({
        contractId: input.contractId,
        assetCode: row.assetCode,
        vin: row.vin || null,
        year: row.year ? Number(row.year) : null,
        make: row.make || null,
        model: row.model || null,
        categoryId: row.categoryId || null,
        currentStateCode: row.currentStateCode || null,
        currentCity: row.currentCity || null,
        pricePerDayCents: row.pricePerDayCents
          ? Number(row.pricePerDayCents)
          : null,
      }));
      // Single transactional batch — server enforces the >5% error
      // threshold and rolls back the whole batch on breach.
      return api.post<{
        inserted: number;
        attempted: number;
        errors: { index: number; message: string }[];
      }>("/api/admin/fleet/assets/bulk", { rows });
    },
    onSuccess: (data) => {
      refreshAssets();
      setBulk(BULK_NONE);
      setActionMsg(
        data.errors.length === 0
          ? `Imported ${data.inserted}/${data.attempted} asset(s).`
          : `Imported ${data.inserted}/${data.attempted}; ${data.errors.length} row(s) failed (indexes: ${data.errors
              .slice(0, 10)
              .map((e) => e.index)
              .join(", ")}${data.errors.length > 10 ? "…" : ""}).`,
      );
    },
  });

  const contracts = contractsQ.data?.contracts ?? [];
  const assets = assetsQ.data?.assets ?? [];
  const categories = categoriesQ.data?.categories ?? [];
  const stats = statsQ.data;

  const contractById = useMemo(() => {
    return new Map(contracts.map((c) => [c.id, c]));
  }, [contracts]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === assets.length) setSelected(new Set());
    else setSelected(new Set(assets.map((a) => a.id)));
  };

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
            <div className="flex flex-wrap gap-2">
              <button
                className="btn-secondary"
                onClick={() =>
                  setBulk({ kind: "import", raw: "", mappedContractId: "" })
                }
                disabled={contracts.length === 0}
                data-testid="open-bulk-import"
              >
                <FileSpreadsheet size={16} />
                CSV import
              </button>
              <button
                className="btn-primary"
                onClick={() => setCreatingAsset((v) => !v)}
                disabled={contracts.length === 0}
                data-testid="open-new-asset"
              >
                <Truck size={16} />
                {creatingAsset ? "Cancel" : "New asset"}
              </button>
            </div>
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

      {actionMsg && (
        <div
          className="rounded-lg border border-aurora-green/40 bg-aurora-green/10 px-4 py-3 text-sm text-aurora-green"
          data-testid="bulk-action-msg"
        >
          {actionMsg}
          <button
            className="ml-3 text-xs underline"
            onClick={() => setActionMsg(null)}
          >
            dismiss
          </button>
        </div>
      )}

      <div className="flex gap-2 border-b border-white/5">
        <TabButton active={tab === "contracts"} onClick={() => setTab("contracts")}>
          Contracts ({contracts.length})
        </TabButton>
        <TabButton active={tab === "assets"} onClick={() => setTab("assets")}>
          Assets ({assets.length})
        </TabButton>
        <TabButton active={tab === "pricing"} onClick={() => setTab("pricing")}>
          Pricing rules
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
                  cell: (c) =>
                    c.contractStart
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

          {/* Selection + bulk action toolbar */}
          {assets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-4 py-2 text-sm">
              <span className="text-frost" data-testid="selection-count">
                {selected.size} selected
              </span>
              <span className="text-frost/40">|</span>
              <button
                className="btn-secondary !py-1 text-xs disabled:opacity-40"
                disabled={selected.size === 0}
                onClick={() =>
                  setBulk({ kind: "state", stateCode: "", currentCity: "" })
                }
                data-testid="open-bulk-state"
              >
                <MapPin size={12} />
                Reassign state
              </button>
              <button
                className="btn-secondary !py-1 text-xs disabled:opacity-40"
                disabled={selected.size === 0}
                onClick={() =>
                  setBulk({
                    kind: "pricing",
                    mode: "absolute",
                    pricePerDayCents: "",
                    multiplier: "",
                  })
                }
                data-testid="open-bulk-pricing"
              >
                <DollarSign size={12} />
                Bulk pricing
              </button>
              <span className="text-frost/40">|</span>
              <button
                className="btn-secondary !py-1 text-xs"
                onClick={toggleAll}
              >
                {selected.size === assets.length && assets.length > 0
                  ? "Deselect all"
                  : "Select all"}
              </button>
            </div>
          )}

          {bulk.kind === "import" && (
            <BulkImportPanel
              contracts={contracts}
              raw={bulk.raw}
              mappedContractId={bulk.mappedContractId}
              onChange={(p) => setBulk({ ...bulk, ...p })}
              onCancel={() => setBulk(BULK_NONE)}
              onSubmit={() =>
                bulkImport.mutate({
                  contractId: bulk.mappedContractId,
                  csv: bulk.raw,
                })
              }
              busy={bulkImport.isPending}
              error={(bulkImport.error as Error | null)?.message ?? null}
            />
          )}

          {bulk.kind === "state" && (
            <ActionPanel
              title="Reassign selected assets to a state"
              onCancel={() => setBulk(BULK_NONE)}
              onSubmit={() =>
                bulkState.mutate({
                  assetIds: Array.from(selected),
                  stateCode: bulk.stateCode,
                  currentCity: bulk.currentCity || null,
                })
              }
              busy={bulkState.isPending}
              error={(bulkState.error as Error | null)?.message ?? null}
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="New state (2-letter)">
                  <input
                    className="input"
                    required
                    maxLength={2}
                    placeholder="CA"
                    value={bulk.stateCode}
                    data-testid="bulk-state-code"
                    onChange={(e) =>
                      setBulk({
                        ...bulk,
                        stateCode: e.target.value.toUpperCase(),
                      })
                    }
                  />
                </Field>
                <Field label="New city (optional)">
                  <input
                    className="input"
                    value={bulk.currentCity}
                    onChange={(e) =>
                      setBulk({ ...bulk, currentCity: e.target.value })
                    }
                  />
                </Field>
              </div>
            </ActionPanel>
          )}

          {bulk.kind === "pricing" && (
            <ActionPanel
              title="Bulk pricing"
              onCancel={() => setBulk(BULK_NONE)}
              onSubmit={() => {
                if (bulk.mode === "absolute") {
                  bulkPricing.mutate({
                    assetIds: Array.from(selected),
                    pricePerDayCents:
                      bulk.pricePerDayCents === ""
                        ? 0
                        : Number(bulk.pricePerDayCents),
                  });
                } else {
                  bulkPricing.mutate({
                    assetIds: Array.from(selected),
                    multiplier:
                      bulk.multiplier === "" ? 1 : Number(bulk.multiplier),
                  });
                }
              }}
              busy={bulkPricing.isPending}
              error={(bulkPricing.error as Error | null)?.message ?? null}
            >
              <div className="flex gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={bulk.mode === "absolute"}
                    onChange={() => setBulk({ ...bulk, mode: "absolute" })}
                  />
                  Set absolute price
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={bulk.mode === "multiplier"}
                    onChange={() => setBulk({ ...bulk, mode: "multiplier" })}
                  />
                  Apply multiplier (e.g. 1.10 for +10%)
                </label>
              </div>
              {bulk.mode === "absolute" ? (
                <Field label="Price per day (cents)">
                  <input
                    className="input"
                    type="number"
                    min={0}
                    required
                    placeholder="24900"
                    value={bulk.pricePerDayCents}
                    data-testid="bulk-price-cents"
                    onChange={(e) =>
                      setBulk({
                        ...bulk,
                        pricePerDayCents:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                  />
                </Field>
              ) : (
                <Field label="Multiplier (0.5 – 5)">
                  <input
                    className="input"
                    type="number"
                    step="0.01"
                    min={0.5}
                    max={5}
                    required
                    placeholder="1.10"
                    value={bulk.multiplier}
                    data-testid="bulk-multiplier"
                    onChange={(e) =>
                      setBulk({
                        ...bulk,
                        multiplier:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                  />
                </Field>
              )}
            </ActionPanel>
          )}

          {bulk.kind === "outOfService" && (
            <ActionPanel
              title="Mark asset out of service"
              onCancel={() => setBulk(BULK_NONE)}
              onSubmit={() =>
                outOfService.mutate({
                  assetId: bulk.assetId,
                  reason: bulk.reason,
                  pauseListing: bulk.pauseListing,
                })
              }
              busy={outOfService.isPending}
              error={(outOfService.error as Error | null)?.message ?? null}
            >
              <Field label="Reason">
                <input
                  className="input"
                  required
                  placeholder="Engine repair — back 2026-05-20"
                  value={bulk.reason}
                  data-testid="oos-reason"
                  onChange={(e) => setBulk({ ...bulk, reason: e.target.value })}
                />
              </Field>
              <label className="flex items-center gap-2 text-sm text-frost">
                <input
                  type="checkbox"
                  checked={bulk.pauseListing}
                  onChange={(e) =>
                    setBulk({ ...bulk, pauseListing: e.target.checked })
                  }
                />
                Also pause the linked marketplace listing
              </label>
            </ActionPanel>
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
                <Field label="Category (required to publish)">
                  <select
                    className="input"
                    value={assetForm.categoryId}
                    data-testid="asset-category"
                    onChange={(e) =>
                      setAssetForm((f) => ({ ...f, categoryId: e.target.value }))
                    }
                  >
                    <option value="">— select category —</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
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
                  header: "",
                  cell: (a) => (
                    <button
                      onClick={() => toggleSelect(a.id)}
                      className="text-frost hover:text-snow"
                      data-testid={`select-${a.assetCode}`}
                    >
                      {selected.has(a.id) ? (
                        <CheckSquare size={16} />
                      ) : (
                        <Square size={16} />
                      )}
                    </button>
                  ),
                },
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
                      {contractById.get(a.contractId)?.contractCode ??
                        a.contractId.slice(0, 8)}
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
                  cell: (a) => (
                    <Badge tone={ASSET_STATUS_TONE[a.status]}>{a.status}</Badge>
                  ),
                },
                {
                  header: "Listing",
                  className: "text-right",
                  cell: (a) => (
                    <div className="flex justify-end gap-1">
                      {a.status !== "out_of_service" && (
                        <button
                          className="btn-secondary !py-1 text-xs"
                          data-testid={`oos-${a.assetCode}`}
                          onClick={() =>
                            setBulk({
                              kind: "outOfService",
                              assetId: a.id,
                              reason: "",
                              pauseListing: true,
                            })
                          }
                          title="Mark out of service"
                        >
                          <Wrench size={12} />
                        </button>
                      )}
                      {a.listingId ? (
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
                      )}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </>
      )}

      {tab === "pricing" && (
        <PricingRulesTab
          categories={categories}
          onMessage={setActionMsg}
        />
      )}
    </div>
  );
}

interface PricingRule {
  id: string;
  name: string;
  stateCode: string | null;
  categoryId: string | null;
  seasonStart: string | null;
  seasonEnd: string | null;
  absolutePriceCents: number | null;
  multiplierBps: number | null;
  priority: number;
  status: "active" | "inactive";
  updatedAt: string;
}

interface PricingRuleForm {
  name: string;
  stateCode: string;
  categoryId: string;
  seasonStart: string;
  seasonEnd: string;
  mode: "absolute" | "multiplier";
  absolutePriceCents: number | "";
  multiplierBps: number | "";
  priority: number;
  status: "active" | "inactive";
}

const EMPTY_RULE: PricingRuleForm = {
  name: "",
  stateCode: "",
  categoryId: "",
  seasonStart: "",
  seasonEnd: "",
  mode: "multiplier",
  absolutePriceCents: "",
  multiplierBps: 10000,
  priority: 100,
  status: "active",
};

function PricingRulesTab({
  categories,
  onMessage,
}: {
  categories: VehicleCategory[];
  onMessage: (m: string | null) => void;
}) {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<PricingRuleForm>(EMPTY_RULE);

  const rulesQ = useQuery({
    queryKey: ["/api/admin/fleet/pricing-rules"],
    queryFn: () =>
      api.get<{ rules: PricingRule[] }>("/api/admin/fleet/pricing-rules"),
  });

  const createRule = useMutation({
    mutationFn: (input: PricingRuleForm) =>
      api.post("/api/admin/fleet/pricing-rules", {
        name: input.name,
        stateCode: input.stateCode || null,
        categoryId: input.categoryId || null,
        seasonStart: input.seasonStart
          ? new Date(input.seasonStart).toISOString()
          : null,
        seasonEnd: input.seasonEnd
          ? new Date(input.seasonEnd).toISOString()
          : null,
        absolutePriceCents:
          input.mode === "absolute" && input.absolutePriceCents !== ""
            ? input.absolutePriceCents
            : null,
        multiplierBps:
          input.mode === "multiplier" && input.multiplierBps !== ""
            ? input.multiplierBps
            : null,
        priority: input.priority,
        status: input.status,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/pricing-rules"] });
      setForm(EMPTY_RULE);
      setCreating(false);
    },
  });

  const deleteRule = useMutation({
    mutationFn: (id: string) =>
      api.del(`/api/admin/fleet/pricing-rules/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/pricing-rules"] });
    },
  });

  const applyRules = useMutation({
    mutationFn: () =>
      api.post<{ rulesEvaluated: number; assetsUpdated: number }>(
        "/api/admin/fleet/pricing-rules/apply",
      ),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["/api/admin/fleet/assets"] });
      onMessage(
        `Applied ${data.rulesEvaluated} rule(s) — ${data.assetsUpdated} asset(s) repriced.`,
      );
    },
  });

  const rules = rulesQ.data?.rules ?? [];
  const createErr = (createRule.error as Error | null)?.message ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-frost">
          Rules resolve a per-day rate by state, category, and season. Highest{" "}
          <code>priority</code> wins per asset; ties break by most-recent edit.
        </p>
        <div className="flex gap-2">
          <button
            className="btn-secondary"
            onClick={() => applyRules.mutate()}
            disabled={applyRules.isPending || rules.length === 0}
            data-testid="apply-pricing-rules"
          >
            {applyRules.isPending ? "Applying…" : "Apply rules now"}
          </button>
          <button
            className="btn-primary"
            onClick={() => setCreating((v) => !v)}
            data-testid="open-new-pricing-rule"
          >
            <Plus size={16} />
            {creating ? "Cancel" : "New rule"}
          </button>
        </div>
      </div>

      {creating && (
        <form
          className="space-y-3 rounded-lg border border-white/5 bg-white/5 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            createRule.mutate(form);
          }}
        >
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Name">
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                data-testid="rule-name"
              />
            </Field>
            <Field label="Priority (higher wins)">
              <input
                type="number"
                className="input"
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: Number(e.target.value) })
                }
                min={0}
                max={10000}
              />
            </Field>
            <Field label="State code (blank = any)">
              <input
                className="input"
                maxLength={2}
                value={form.stateCode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    stateCode: e.target.value.toUpperCase(),
                  })
                }
                placeholder="e.g. CA"
              />
            </Field>
            <Field label="Category (blank = any)">
              <select
                className="input"
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value })
                }
              >
                <option value="">Any category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Season start (blank = any)">
              <input
                type="date"
                className="input"
                value={form.seasonStart}
                onChange={(e) =>
                  setForm({ ...form, seasonStart: e.target.value })
                }
              />
            </Field>
            <Field label="Season end (blank = any)">
              <input
                type="date"
                className="input"
                value={form.seasonEnd}
                onChange={(e) =>
                  setForm({ ...form, seasonEnd: e.target.value })
                }
              />
            </Field>
            <Field label="Pricing mode">
              <select
                className="input"
                value={form.mode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    mode: e.target.value as "absolute" | "multiplier",
                  })
                }
              >
                <option value="multiplier">Multiplier (basis points)</option>
                <option value="absolute">Absolute ($/day in cents)</option>
              </select>
            </Field>
            {form.mode === "multiplier" ? (
              <Field label="Multiplier bps (10000 = 1.00x)">
                <input
                  type="number"
                  className="input"
                  value={form.multiplierBps}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      multiplierBps:
                        e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                  min={1}
                  required
                />
              </Field>
            ) : (
              <Field label="Absolute price (cents)">
                <input
                  type="number"
                  className="input"
                  value={form.absolutePriceCents}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      absolutePriceCents:
                        e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                  min={1}
                  required
                />
              </Field>
            )}
          </div>
          {createErr && (
            <div className="text-sm text-red-300">{createErr}</div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setCreating(false);
                setForm(EMPTY_RULE);
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={createRule.isPending}
              data-testid="submit-pricing-rule"
            >
              {createRule.isPending ? "Saving…" : "Create rule"}
            </button>
          </div>
        </form>
      )}

      {rulesQ.isLoading ? (
        <Spinner />
      ) : rules.length === 0 ? (
        <EmptyState
          title="No pricing rules"
          hint="Create rules to control fleet pricing by state, category, and season."
        />
      ) : (
        <DataTable
          rows={rules}
          rowKey={(r) => r.id}
          columns={[
            {
              header: "Rule",
              cell: (r) => (
                <div>
                  <div className="font-semibold text-snow">{r.name}</div>
                  <div className="text-xs text-frost">
                    priority {r.priority} ·{" "}
                    <Badge tone={r.status === "active" ? "success" : "muted"}>
                      {r.status}
                    </Badge>
                  </div>
                </div>
              ),
            },
            {
              header: "Scope",
              cell: (r) => (
                <span className="text-xs text-frost">
                  {r.stateCode ?? "any state"} ·{" "}
                  {categories.find((c) => c.id === r.categoryId)?.name ??
                    "any category"}
                </span>
              ),
            },
            {
              header: "Season",
              cell: (r) =>
                r.seasonStart || r.seasonEnd ? (
                  <span className="text-xs text-frost">
                    {r.seasonStart
                      ? new Date(r.seasonStart).toLocaleDateString()
                      : "…"}
                    {" – "}
                    {r.seasonEnd
                      ? new Date(r.seasonEnd).toLocaleDateString()
                      : "…"}
                  </span>
                ) : (
                  <span className="text-xs text-frost">year-round</span>
                ),
            },
            {
              header: "Pricing",
              cell: (r) =>
                r.absolutePriceCents != null
                  ? `$${(r.absolutePriceCents / 100).toFixed(0)}/day`
                  : `${((r.multiplierBps ?? 0) / 100).toFixed(2)}%`,
            },
            {
              header: "",
              className: "text-right",
              cell: (r) => (
                <button
                  className="btn-secondary !py-1 text-xs"
                  onClick={() => deleteRule.mutate(r.id)}
                  disabled={deleteRule.isPending}
                  data-testid={`delete-rule-${r.id}`}
                >
                  Delete
                </button>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

function ActionPanel({
  title,
  children,
  onCancel,
  onSubmit,
  busy,
  error,
}: {
  title: string;
  children: React.ReactNode;
  onCancel: () => void;
  onSubmit: () => void;
  busy: boolean;
  error: string | null;
}) {
  return (
    <form
      className="glass-card-strong space-y-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      data-testid="bulk-action-panel"
    >
      <h3 className="font-semibold text-snow">{title}</h3>
      {children}
      {error && <div className="text-sm text-red-300">{error}</div>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Working…" : "Apply"}
        </button>
      </div>
    </form>
  );
}

function BulkImportPanel({
  contracts,
  raw,
  mappedContractId,
  onChange,
  onCancel,
  onSubmit,
  busy,
  error,
}: {
  contracts: FleetContract[];
  raw: string;
  mappedContractId: string;
  onChange: (p: Partial<{ raw: string; mappedContractId: string }>) => void;
  onCancel: () => void;
  onSubmit: () => void;
  busy: boolean;
  error: string | null;
}) {
  return (
    <form
      className="glass-card-strong space-y-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      data-testid="bulk-import-panel"
    >
      <div>
        <h3 className="font-semibold text-snow">Bulk import assets (CSV)</h3>
        <p className="mt-1 text-xs text-frost">
          Required header row:{" "}
          <code className="text-aurora-green">
            assetCode,vin,year,make,model,categoryId,currentStateCode,currentCity,pricePerDayCents
          </code>
          . All assets are attached to the contract you select below.
        </p>
      </div>
      <Field label="Contract">
        <select
          className="input"
          required
          value={mappedContractId}
          data-testid="import-contract"
          onChange={(e) => onChange({ mappedContractId: e.target.value })}
        >
          <option value="">— select contract —</option>
          {contracts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.contractCode}
            </option>
          ))}
        </select>
      </Field>
      <Field label="CSV body (paste rows)">
        <textarea
          className="input min-h-[120px] font-mono text-xs"
          required
          placeholder={
            "assetCode,vin,year,make,model,categoryId,currentStateCode,currentCity,pricePerDayCents\nPICKRV-WC-0001,1A2B3C,2025,Winnebago,Travato,,CA,Los Angeles,24900"
          }
          value={raw}
          data-testid="import-csv"
          onChange={(e) => onChange({ raw: e.target.value })}
        />
      </Field>
      {error && <div className="text-sm text-red-300">{error}</div>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Importing…" : "Import"}
        </button>
      </div>
    </form>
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

/**
 * Minimal CSV parser for the admin bulk-import textarea. Handles header
 * row + simple comma-quoted values (no embedded commas/newlines inside
 * quoted fields). Sufficient for an admin-paste workflow; production
 * imports go through the supplier sync worker.
 */
function parseCsv(text: string): Record<string, string>[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return [];
  const header = lines[0].split(",").map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(",").map((c) => c.trim());
    const row: Record<string, string> = {};
    header.forEach((h, idx) => {
      row[h] = cells[idx] ?? "";
    });
    rows.push(row);
  }
  return rows;
}
