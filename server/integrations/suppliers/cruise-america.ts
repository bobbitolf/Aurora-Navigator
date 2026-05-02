/**
 * Cruise America adapter — STUB.
 *
 * Cruise America operates the largest RV rental fleet in North America (~4500
 * units across ~130 dealer locations). Their partner API is granted under a
 * regional dealer agreement; until PickRV signs that agreement we ship a
 * stub that fails fast with a clear error so the admin UI surfaces the
 * "needs API credentials" status instead of silently corrupting data.
 *
 * To complete this adapter:
 *  1. Sign Cruise America's API partner agreement (legal team)
 *  2. Add `CRUISE_AMERICA_API_KEY` (and any other credentials they issue) to
 *     Replit secrets and reference them via `supplier.credentials_ref`.
 *  3. Implement `fetchInventory`, `fetchAvailability`, `fetchUpdates`,
 *     `createBooking`, and `cancelBooking` against the documented endpoints.
 */
import type { SupplierAdapter } from "./types";

export const cruiseAmericaAdapter: SupplierAdapter = {
  type: "cruise_america",
  async fetchInventory() {
    throw new Error(
      "Cruise America adapter is not yet implemented. Sign the partner agreement and configure CRUISE_AMERICA_API_KEY before activating this supplier.",
    );
  },
};
