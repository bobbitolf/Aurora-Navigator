// Booking price quote hook + draft persistence helpers.
//
// Usage:
//   const { data, isFetching } = usePriceQuote({ listingId, startDate, endDate, addons, insurance });
//   data?.quote.total // cents
//
// The wizard ALWAYS uses the server quote as the authoritative price so the
// number on the Review step matches what gets charged. The local calculator
// (shared/pricing.ts) is used only for instant card / "from $X / day" previews
// where round-tripping to the server would feel laggy.

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "@/lib/query-client";
import {
  ADDON_CATALOG,
  INSURANCE_CATALOG,
  type AddonId,
  type AddonDef,
  type InsuranceTier,
  type InsuranceDef,
  type QuoteBreakdown,
} from "@shared/pricing";

export interface QuoteRequest {
  listingId: string;
  startDate: string | null;
  endDate: string | null;
  addons: AddonId[];
  insurance: InsuranceTier | null;
}

export interface QuoteResponse {
  quote: QuoteBreakdown;
  catalog: { addons: AddonDef[]; insurance: InsuranceDef[] };
}

/**
 * Debounce hook that delays the value by N ms. Useful so add-on toggles don't
 * trigger a network request on every tap.
 */
export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

export function usePriceQuote(req: QuoteRequest) {
  // Stable key — ordered addons so "[a,b]" and "[b,a]" cache the same.
  const stableAddons = useMemo(() => [...req.addons].sort(), [req.addons]);
  const debounced = useDebouncedValue(
    { ...req, addons: stableAddons },
    250,
  );

  const enabled = !!debounced.listingId && !!debounced.startDate && !!debounced.endDate;

  return useQuery<QuoteResponse>({
    queryKey: [
      "/api/bookings/quote",
      debounced.listingId,
      debounced.startDate,
      debounced.endDate,
      debounced.addons.join(","),
      debounced.insurance ?? "",
    ],
    enabled,
    queryFn: async () => {
      const res = await apiRequest("POST", "/api/bookings/quote", {
        listingId: debounced.listingId,
        startDate: debounced.startDate,
        endDate: debounced.endDate,
        addons: debounced.addons,
        insurance: debounced.insurance,
      });
      return res.json();
    },
    // Keep the previous quote visible while the next one is fetched so the UI
    // doesn't flicker between $— and the new total.
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
}

/* ------------------------------------------------------------------------ *
 * Draft persistence: keep the wizard's in-progress state in AsyncStorage
 * with a 24-hour TTL so a customer who backgrounds the app or signs in
 * mid-flow doesn't lose what they already entered.
 * ------------------------------------------------------------------------ */

export interface BookingDraft {
  startDate: string | null;
  endDate: string | null;
  pickup: string;
  dropoff: string;
  addons: AddonId[];
  insurance: InsuranceTier | null;
  notes: string;
  step: number;
  savedAt: number;
}

const DRAFT_PREFIX = "pickrv:booking_draft:v1:";
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

const draftKey = (listingId: string) => `${DRAFT_PREFIX}${listingId}`;

export async function loadBookingDraft(listingId: string): Promise<BookingDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(draftKey(listingId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BookingDraft;
    if (!parsed?.savedAt || Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
      await AsyncStorage.removeItem(draftKey(listingId));
      return null;
    }
    // Defensive: drop any addons / insurance values that are no longer in the
    // catalog (shipped a deprecation since the draft was saved).
    const validAddonIds = new Set(ADDON_CATALOG.map((a) => a.id));
    const validInsuranceIds = new Set(INSURANCE_CATALOG.map((i) => i.id));
    return {
      ...parsed,
      addons: (parsed.addons ?? []).filter((id) => validAddonIds.has(id)),
      insurance:
        parsed.insurance && validInsuranceIds.has(parsed.insurance)
          ? parsed.insurance
          : null,
    };
  } catch {
    return null;
  }
}

export async function saveBookingDraft(
  listingId: string,
  draft: Omit<BookingDraft, "savedAt">,
): Promise<void> {
  try {
    const payload: BookingDraft = { ...draft, savedAt: Date.now() };
    await AsyncStorage.setItem(draftKey(listingId), JSON.stringify(payload));
  } catch {
    // Storage failures are non-fatal; the wizard still works in-memory.
  }
}

export async function clearBookingDraft(listingId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(draftKey(listingId));
  } catch {
    // ignore
  }
}
