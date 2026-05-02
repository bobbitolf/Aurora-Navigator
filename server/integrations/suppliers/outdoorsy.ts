/**
 * Outdoorsy adapter — STUB.
 *
 * Outdoorsy is a peer-to-peer RV marketplace with ~50,000 listings. They do
 * NOT publish a generally-available inventory API; partner integrations are
 * negotiated case-by-case (typically a webhook + a polled JSON feed for the
 * subset of vehicles the partner is allowed to surface).
 *
 * To complete this adapter:
 *  1. Negotiate a marketplace partnership agreement (revenue share + the
 *     specific listing inventory we are allowed to mirror).
 *  2. Configure `OUTDOORSY_OAUTH_CLIENT_ID` / `OUTDOORSY_OAUTH_CLIENT_SECRET`.
 *  3. Implement OAuth client-credentials flow + the `/v2/listings` and
 *     `/v2/bookings` endpoints they grant access to.
 */
import type { SupplierAdapter } from "./types";

export const outdoorsyAdapter: SupplierAdapter = {
  type: "outdoorsy",
  async fetchInventory() {
    throw new Error(
      "Outdoorsy adapter is not yet implemented. A signed marketplace partnership and OAuth credentials are required before activating this supplier.",
    );
  },
};
