---
title: PickRV Vendor Agreement
version: 2026-05-01
effectiveDate: 2026-05-01
summary: The agreement between PickRV and each Vendor listing rentals on the marketplace.
---

# PickRV Vendor Agreement

**Effective:** May 1, 2026

This Vendor Agreement ("Agreement") supplements the PickRV Terms of Service and governs the relationship between PickRV, Inc. ("PickRV") and any independent rental business ("Vendor") that lists vehicles or equipment for rent on the PickRV marketplace.

## 1. Independent Contractor Relationship

Vendor is an independent third-party operator. **Nothing in this Agreement creates a partnership, joint venture, employment, agency, or franchise relationship between Vendor and PickRV.** Vendor sets its own pricing (subject to platform minimums), availability, vehicle condition standards, pickup/return policies, and rental terms. PickRV provides only a marketplace, payment processing, and related software services.

## 2. Vendor Eligibility and KYC

Vendor must be a U.S.-based individual sole proprietor or a registered legal entity in good standing in its state of formation. Before any payouts are released, Vendor must complete identity verification ("KYC") through Stripe Connect Express, including:

- Legal name and date of birth (for individuals) or legal entity name and EIN (for entities);
- Beneficial-ownership disclosure required by Stripe and applicable banking regulations;
- A connected bank account in the legal name of the Vendor (no third-party accounts);
- Tax-reporting information necessary for IRS Form 1099-K issuance.

Vendor authorizes Stripe and PickRV to share KYC data necessary to satisfy regulatory obligations.

## 3. Vehicle and Operational Standards

Vendor represents and warrants that for every listed vehicle:

1. Vendor holds clear legal title or a valid lease/rental authority that permits sub-rental;
2. The vehicle is currently registered and inspected in accordance with the laws of the state in which it operates;
3. The vehicle is mechanically sound, roadworthy, and free of defects that would create a safety hazard;
4. Commercial liability insurance is in force and covers rental use, with minimum coverage required by state law (and not less than the limits PickRV may publish from time to time);
5. Required state and local permits (commercial registration, sales-tax license, tourism levies, etc.) are valid;
6. Listing photos and descriptions are current and accurate.

Vendor will keep maintenance, inspection, and insurance records for at least three (3) years and provide them on request.

## 4. Commission and Payouts

PickRV charges a commission of fifteen percent (15%) of the booking subtotal as the "Platform Fee", unless a different rate is set by written addendum or in the Vendor's account settings. The Platform Fee is automatically deducted by Stripe at the time of charge through the marketplace `application_fee_amount` mechanism. Customer-facing service fees are separate and retained by PickRV. Net proceeds are paid to Vendor's connected bank account on a weekly schedule (or per Stripe's default), subject to chargeback or fraud holds.

## 5. Refunds, Disputes, Chargebacks

Vendor agrees to honor PickRV's published Refund & Cancellation Policy. When a refund is issued at Vendor's direction or required by policy, the corresponding amount (including any portion of the Platform Fee, at PickRV's discretion) will be reversed from Vendor's available balance or future payouts. If Vendor's balance is insufficient, Vendor will reimburse PickRV on demand. **Vendor is solely responsible for chargebacks and the underlying transactions; PickRV will pass chargeback losses through to Vendor.**

## 6. Anti-Disintermediation

Vendor will not solicit, accept, or facilitate any payment for a rental discovered through the Platform outside of the Platform's payment system, will not share off-platform contact information in messenger threads prior to the Customer paying in full through the Platform, and will not list the same vehicle on the Platform under terms more favorable than Vendor offers off-platform during overlapping calendar periods. Violation is grounds for immediate suspension and forfeiture of any unreleased balance.

## 7. Taxes

Vendor is solely responsible for collecting and remitting all applicable sales, use, lodging, occupancy, and other transactional taxes on rentals. Stripe will issue an annual IRS Form 1099-K to Vendors meeting the federal threshold; Vendor is responsible for income tax reporting based on gross receipts before Platform Fees.

## 8. Liability and Indemnification

VENDOR DEFENDS, INDEMNIFIES, AND HOLDS HARMLESS PICKRV FROM AND AGAINST ANY AND ALL CLAIMS, LOSSES, DAMAGES, FINES, PENALTIES, AND EXPENSES (INCLUDING REASONABLE ATTORNEYS' FEES) ARISING OUT OF (A) ANY RENTAL FACILITATED THROUGH THE PLATFORM, (B) THE CONDITION OR OPERATION OF ANY LISTED VEHICLE, (C) VENDOR'S BREACH OF THIS AGREEMENT, OR (D) VENDOR'S VIOLATION OF ANY LAW OR THIRD-PARTY RIGHT.

## 9. Termination

Either party may terminate this Agreement at any time. PickRV may suspend or terminate immediately for violation of these terms, fraud, safety concerns, repeated negative reviews, or failure to maintain insurance or KYC. On termination, Vendor remains liable for completing all booked rentals scheduled prior to termination.

## 10. Versioning

PickRV may publish updated versions of this Agreement. Vendor will be required to re-accept material updates before continuing to receive payouts. Acceptance is recorded in the `vendor_agreements` audit table with timestamp and IP address.

## 11. Contact

vendors@pickrv.com.
