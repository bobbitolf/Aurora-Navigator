/**
 * Outdoorsy adapter — STUB.
 *
 * To complete:
 *   1. Negotiate a marketplace partnership (revenue share + permitted
 *      inventory scope).
 *   2. Configure `OUTDOORSY_OAUTH_CLIENT_ID` + `OUTDOORSY_OAUTH_CLIENT_SECRET`.
 *   3. Implement OAuth client-credentials flow + the granted listing /
 *      booking endpoints.
 */
import type { SupplierAdapter } from "./types";

export const outdoorsyAdapter: SupplierAdapter = {
  type: "outdoorsy",
  async fetchInventory() {
    throw new Error(
      "outdoorsy adapter not implemented — configure credentials and replace this stub.",
    );
  },
};
