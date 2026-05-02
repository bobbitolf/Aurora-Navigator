/**
 * RVshare adapter — STUB.
 *
 * RVshare is the largest US peer-to-peer RV marketplace by listing volume
 * (~100k vehicles). Like Outdoorsy they don't expose a public listings API;
 * a B2B partnership grants access to a partner-scoped feed.
 *
 * To complete this adapter:
 *  1. Sign the RVshare marketplace partnership agreement.
 *  2. Configure `RVSHARE_PARTNER_KEY` Replit secret.
 *  3. Implement the partner inventory + booking endpoints.
 */
import type { SupplierAdapter } from "./types";

export const rvshareAdapter: SupplierAdapter = {
  type: "rvshare",
  async fetchInventory() {
    throw new Error(
      "RVshare adapter is not yet implemented. A signed marketplace partnership and partner key are required before activating this supplier.",
    );
  },
};
