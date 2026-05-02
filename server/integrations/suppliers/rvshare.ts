/**
 * RVshare adapter — STUB.
 *
 * To complete:
 *   1. Sign the RVshare partnership agreement.
 *   2. Configure `RVSHARE_PARTNER_KEY` Replit secret.
 *   3. Implement the partner inventory + booking endpoints.
 */
import type { SupplierAdapter } from "./types";

export const rvshareAdapter: SupplierAdapter = {
  type: "rvshare",
  async fetchInventory() {
    throw new Error(
      "rvshare adapter not implemented — configure credentials and replace this stub.",
    );
  },
};
