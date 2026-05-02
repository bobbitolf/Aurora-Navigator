/**
 * Cruise America adapter — STUB.
 *
 * To complete:
 *   1. Sign Cruise America's partner API agreement.
 *   2. Add `CRUISE_AMERICA_API_KEY` to Replit secrets and reference it via
 *      `supplier.credentials_ref`.
 *   3. Implement fetchInventory / fetchAvailability / fetchUpdates /
 *      createBooking / cancelBooking against the documented endpoints.
 */
import type { SupplierAdapter } from "./types";

export const cruiseAmericaAdapter: SupplierAdapter = {
  type: "cruise_america",
  async fetchInventory() {
    throw new Error(
      "cruise_america adapter not implemented — configure credentials and replace this stub.",
    );
  },
};
