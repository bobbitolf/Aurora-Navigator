/**
 * Supplier adapter registry.
 *
 * Maps the `supplier_adapter_type` enum value stored on a supplier row to the
 * concrete adapter implementation. The sync worker resolves an adapter via
 * `getSupplierAdapter()` before every job — adding a new adapter is a single
 * line of code here plus the new module.
 */
import type { SupplierAdapter } from "./types";
import type { SupplierAdapterType } from "@shared/schema";
import { genericFeedAdapter } from "./generic-feed";
import { cruiseAmericaAdapter } from "./cruise-america";
import { elMonteAdapter } from "./el-monte";
import { outdoorsyAdapter } from "./outdoorsy";
import { rvshareAdapter } from "./rvshare";

const REGISTRY: Record<SupplierAdapterType, SupplierAdapter> = {
  generic_feed: genericFeedAdapter,
  cruise_america: cruiseAmericaAdapter,
  el_monte: elMonteAdapter,
  outdoorsy: outdoorsyAdapter,
  rvshare: rvshareAdapter,
};

export function getSupplierAdapter(
  type: SupplierAdapterType,
): SupplierAdapter {
  const adapter = REGISTRY[type];
  if (!adapter) {
    throw new Error(`Unknown supplier adapter type: ${type}`);
  }
  return adapter;
}

export type { SupplierAdapter, SupplierAdapterContext } from "./types";
