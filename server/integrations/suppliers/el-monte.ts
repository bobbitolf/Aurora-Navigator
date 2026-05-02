/**
 * El Monte RV adapter — STUB.
 *
 * To complete:
 *   1. Sign El Monte's partner agreement.
 *   2. Configure `EL_MONTE_PARTNER_ID` + `EL_MONTE_API_SECRET` Replit secrets.
 *   3. Replace this stub with a working implementation against the partner
 *      portal endpoints (rates, availability, reservations).
 */
import type { SupplierAdapter } from "./types";

export const elMonteAdapter: SupplierAdapter = {
  type: "el_monte",
  async fetchInventory() {
    throw new Error(
      "el_monte adapter not implemented — configure credentials and replace this stub.",
    );
  },
};
