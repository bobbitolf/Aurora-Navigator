/**
 * El Monte RV adapter — STUB.
 *
 * El Monte RV operates ~25 nationwide locations and offers a fleet of Class A
 * and Class C motorhomes targeted at international travellers. Their B2B
 * partner programme provides a JSON inventory feed and a SOAP-based booking
 * push endpoint; this adapter will translate both into our normalised shape.
 *
 * To complete this adapter:
 *  1. Sign El Monte's marketplace partner agreement.
 *  2. Configure `EL_MONTE_PARTNER_ID` + `EL_MONTE_API_SECRET` Replit secrets.
 *  3. Replace this stub with a working implementation against the partner
 *     portal endpoints (rates, availability, reservations).
 */
import type { SupplierAdapter } from "./types";

export const elMonteAdapter: SupplierAdapter = {
  type: "el_monte",
  async fetchInventory() {
    throw new Error(
      "El Monte RV adapter is not yet implemented. Sign the partner agreement and configure credentials before activating this supplier.",
    );
  },
};
