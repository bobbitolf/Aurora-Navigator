import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { InlineCalendar } from "@/components/marketplace/InlineCalendar";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest } from "@/lib/query-client";
import {
  CategorySlug,
  categoryAccent,
  diffDays,
  formatCents,
  isoDate,
  ListingDetailResponse,
} from "@/lib/marketplace";
import {
  usePriceQuote,
  loadBookingDraft,
  saveBookingDraft,
  clearBookingDraft,
} from "@/lib/usePriceQuote";
import {
  ADDON_CATALOG,
  INSURANCE_CATALOG,
  type AddonId,
  type InsuranceTier,
  type QuoteBreakdown,
} from "@shared/pricing";

const STEPS = ["Dates", "Pickup", "Extras", "Review"] as const;
type StepIndex = 0 | 1 | 2 | 3;

export default function NewBookingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ listingId: string }>();
  const listingId = String(params.listingId ?? "");

  const detailQ = useQuery<ListingDetailResponse>({
    queryKey: [`/api/listings/${listingId}/detail`],
    enabled: !!listingId,
  });

  const [step, setStep] = useState<StepIndex>(0);
  const [start, setStart] = useState<Date | null>(null);
  const [end, setEnd] = useState<Date | null>(null);
  const [pickup, setPickup] = useState<string>("");
  const [dropoff, setDropoff] = useState<string>("");
  const [addons, setAddons] = useState<AddonId[]>([]);
  const [insurance, setInsurance] = useState<InsuranceTier | null>("standard");
  const [notes, setNotes] = useState<string>("");
  const draftLoaded = useRef(false);

  const data = detailQ.data;
  const accent =
    data?.category?.accentColor ||
    categoryAccent(data?.category?.slug as CategorySlug | undefined) ||
    Colors.auroraGreen;

  // -------- Draft persistence (24h TTL) --------
  useEffect(() => {
    if (!listingId || draftLoaded.current) return;
    draftLoaded.current = true;
    loadBookingDraft(listingId).then((draft) => {
      if (!draft) return;
      if (draft.startDate) setStart(new Date(draft.startDate));
      if (draft.endDate) setEnd(new Date(draft.endDate));
      setPickup(draft.pickup ?? "");
      setDropoff(draft.dropoff ?? "");
      setAddons(draft.addons ?? []);
      setInsurance(draft.insurance ?? "standard");
      setNotes(draft.notes ?? "");
      setStep(Math.min(3, Math.max(0, draft.step ?? 0)) as StepIndex);
    });
  }, [listingId]);

  useEffect(() => {
    if (!listingId || !draftLoaded.current) return;
    saveBookingDraft(listingId, {
      startDate: start ? start.toISOString() : null,
      endDate: end ? end.toISOString() : null,
      pickup,
      dropoff,
      addons,
      insurance,
      notes,
      step,
    });
  }, [listingId, start, end, pickup, dropoff, addons, insurance, notes, step]);

  // -------- Live server quote (authoritative) --------
  const quoteQ = usePriceQuote({
    listingId,
    startDate: start ? isoDate(start) : null,
    endDate: end ? isoDate(end) : null,
    addons,
    insurance,
  });
  const quote = quoteQ.data?.quote ?? null;
  const days = start && end ? diffDays(start, end) : 0;

  // -------- Submit booking --------
  const mutation = useMutation({
    mutationFn: async () => {
      if (!data || !start || !end) throw new Error("Pick your dates");
      const body = {
        listingId: data.listing.id,
        startDate: isoDate(start),
        endDate: isoDate(end),
        pickupLocation: pickup || data.listing.pickupCity || "",
        dropoffLocation: dropoff || pickup || data.listing.pickupCity || "",
        addons,
        insurance,
        notes,
      };
      const res = await apiRequest("POST", "/api/bookings", body);
      return res.json();
    },
    onSuccess: async (resp: { booking: { id: string } }) => {
      qc.invalidateQueries({ queryKey: ["/api/bookings/mine"] });
      await clearBookingDraft(listingId);
      router.replace({ pathname: "/booking/[id]", params: { id: resp.booking.id } });
    },
    onError: (err: any) => {
      Alert.alert("Booking failed", err?.message ?? "Something went wrong. Try again.");
    },
  });

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.bodyText}>Please sign in to book.</Text>
        <View style={{ height: 12 }} />
        <AnimatedPressable
          onPress={() => router.replace("/auth")}
          style={[styles.confirm, { backgroundColor: Colors.auroraGreen }]}
        >
          <Text style={styles.confirmText}>Sign in</Text>
        </AnimatedPressable>
      </View>
    );
  }
  if (!data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top + 12;
  const stepValid: Record<StepIndex, boolean> = {
    0: !!start && !!end && days > 0,
    1: true, // pickup is optional, falls back to listing.pickupCity
    2: true, // extras optional
    3: !!quote && !quoteQ.isFetching && !quoteQ.isError && !mutation.isPending,
  };
  const canAdvance = stepValid[step];
  const isLast = step === 3;

  function next() {
    if (!canAdvance) return;
    if (isLast) {
      mutation.mutate();
    } else {
      setStep(((step + 1) as StepIndex));
    }
  }
  function back() {
    if (step === 0) router.back();
    else setStep(((step - 1) as StepIndex));
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]} testID="booking-wizard">
      {/* Header */}
      <View style={styles.headerBar}>
        <AnimatedPressable onPress={back} style={styles.iconBtn} testID="wizard-back">
          <Ionicons name={step === 0 ? "close" : "chevron-back"} size={20} color={Colors.snow} />
        </AnimatedPressable>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.headerEyebrow}>{`Step ${step + 1} of ${STEPS.length}`}</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {data.listing.title}
          </Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        {STEPS.map((label, i) => (
          <View
            key={label}
            style={[
              styles.progressSeg,
              {
                backgroundColor: i <= step ? accent : Colors.glassBorder,
                marginRight: i === STEPS.length - 1 ? 0 : 4,
              },
            ]}
          />
        ))}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 220, gap: 18 }}
        keyboardShouldPersistTaps="handled"
      >
        {step === 0 && (
          <StepDates
            accent={accent}
            start={start}
            end={end}
            onChange={(s, e) => {
              setStart(s);
              setEnd(e);
            }}
            minDays={data.listing as any}
          />
        )}
        {step === 1 && (
          <StepPickup
            accent={accent}
            defaultCity={data.listing.pickupCity ?? ""}
            pickup={pickup}
            setPickup={setPickup}
            dropoff={dropoff}
            setDropoff={setDropoff}
            notes={notes}
            setNotes={setNotes}
          />
        )}
        {step === 2 && (
          <StepExtras
            accent={accent}
            addons={addons}
            setAddons={setAddons}
            insurance={insurance}
            setInsurance={setInsurance}
            quote={quote}
          />
        )}
        {step === 3 && (
          <StepReview
            accent={accent}
            listingTitle={data.listing.title}
            stateName={data.state?.name ?? null}
            startISO={start ? isoDate(start) : null}
            endISO={end ? isoDate(end) : null}
            pickup={pickup || data.listing.pickupCity || ""}
            dropoff={dropoff || pickup || data.listing.pickupCity || ""}
            quote={quote}
            isFetching={quoteQ.isFetching}
          />
        )}
      </ScrollView>

      {/* Sticky CTA */}
      <View style={[styles.stickyCta, { paddingBottom: insets.bottom + 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.totalVal, { color: accent }]}>
            {quote ? formatCents(quote.total) : "—"}
          </Text>
          <Text style={styles.helper}>
            {days > 0
              ? `${days} ${days === 1 ? "day" : "days"} · taxes & fees included`
              : "Pick your dates"}
          </Text>
        </View>
        <AnimatedPressable
          onPress={next}
          disabled={!canAdvance}
          style={[styles.confirm, { backgroundColor: accent, opacity: canAdvance ? 1 : 0.4 }]}
          testID={isLast ? "confirm-booking" : "wizard-next"}
        >
          <Text style={styles.confirmText}>
            {isLast
              ? mutation.isPending
                ? "Reserving…"
                : "Confirm reservation"
              : "Continue"}
          </Text>
        </AnimatedPressable>
      </View>
    </View>
  );
}

/* ----------------------- Step components ------------------------------- */

function StepDates({
  accent,
  start,
  end,
  onChange,
  minDays,
}: {
  accent: string;
  start: Date | null;
  end: Date | null;
  onChange: (s: Date | null, e: Date | null) => void;
  minDays: { minRentalDays?: number | null; maxRentalDays?: number | null };
}) {
  const days = start && end ? diffDays(start, end) : 0;
  const minDaysHint =
    minDays.minRentalDays && minDays.minRentalDays > 1
      ? `Min ${minDays.minRentalDays} days`
      : null;
  return (
    <>
      <View>
        <Text style={styles.sectionTitle}>When are you going?</Text>
        <Text style={styles.helper}>
          {!start
            ? "Tap a start date to begin"
            : !end
              ? "Now tap an end date"
              : `${days} ${days === 1 ? "night" : "nights"} selected`}
          {minDaysHint ? ` · ${minDaysHint}` : ""}
        </Text>
      </View>
      <View style={{ height: 4 }} />
      <InlineCalendar startDate={start} endDate={end} onChange={onChange} accent={accent} />
    </>
  );
}

function StepPickup({
  accent,
  defaultCity,
  pickup,
  setPickup,
  dropoff,
  setDropoff,
  notes,
  setNotes,
}: {
  accent: string;
  defaultCity: string;
  pickup: string;
  setPickup: (s: string) => void;
  dropoff: string;
  setDropoff: (s: string) => void;
  notes: string;
  setNotes: (s: string) => void;
}) {
  const [sameAsDropoff, setSameAsDropoff] = useState(!dropoff);
  return (
    <>
      <View>
        <Text style={styles.sectionTitle}>Where are you picking up?</Text>
        <Text style={styles.helper}>
          {defaultCity ? `Host suggests ${defaultCity}` : "Tell the host your preferred city"}
        </Text>
      </View>
      <TextInput
        placeholder={defaultCity || "City, State"}
        placeholderTextColor={Colors.frost}
        value={pickup}
        onChangeText={setPickup}
        style={styles.input}
        testID="wizard-pickup"
      />

      <Pressable
        onPress={() => setSameAsDropoff((v) => !v)}
        style={styles.checkRow}
        testID="wizard-same-dropoff"
      >
        <View style={[styles.checkbox, sameAsDropoff && { backgroundColor: accent, borderColor: accent }]}>
          {sameAsDropoff && <Ionicons name="checkmark" size={14} color={Colors.midnight} />}
        </View>
        <Text style={styles.checkLabel}>Return to the same location</Text>
      </Pressable>

      {!sameAsDropoff && (
        <TextInput
          placeholder="Drop-off city, state"
          placeholderTextColor={Colors.frost}
          value={dropoff}
          onChangeText={setDropoff}
          style={styles.input}
        />
      )}

      <View>
        <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Notes for the host (optional)</Text>
        <TextInput
          placeholder="Tell the host about your trip — pets, route, gear, anything else."
          placeholderTextColor={Colors.frost}
          value={notes}
          onChangeText={setNotes}
          multiline
          style={[styles.input, { height: 90, textAlignVertical: "top" }]}
        />
      </View>
    </>
  );
}

function StepExtras({
  accent,
  addons,
  setAddons,
  insurance,
  setInsurance,
  quote,
}: {
  accent: string;
  addons: AddonId[];
  setAddons: (xs: AddonId[]) => void;
  insurance: InsuranceTier | null;
  setInsurance: (t: InsuranceTier | null) => void;
  quote: QuoteBreakdown | null;
}) {
  function toggleAddon(id: AddonId) {
    setAddons(addons.includes(id) ? addons.filter((a) => a !== id) : [...addons, id]);
  }
  return (
    <>
      <View>
        <Text style={styles.sectionTitle}>Add-ons</Text>
        <Text style={styles.helper}>Per-day extras — toggle anything you'd like.</Text>
      </View>
      <View style={{ gap: 10 }}>
        {ADDON_CATALOG.map((a) => {
          const on = addons.includes(a.id);
          return (
            <Pressable
              key={a.id}
              onPress={() => toggleAddon(a.id)}
              style={[
                styles.optionCard,
                on && { borderColor: accent, backgroundColor: "rgba(0,232,157,0.08)" },
              ]}
              testID={`addon-${a.id}`}
            >
              <View style={[styles.optionIcon, { backgroundColor: on ? accent : Colors.glass }]}>
                <Ionicons
                  name={a.icon as any}
                  size={18}
                  color={on ? Colors.midnight : Colors.snow}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>{a.label}</Text>
                <Text style={styles.optionBlurb}>{a.blurb}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.optionPrice}>{`+${formatCents(a.pricePerDay)}`}</Text>
                <Text style={styles.optionUnit}>/ day</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ height: 8 }} />
      <View>
        <Text style={styles.sectionTitle}>Protection plan</Text>
        <Text style={styles.helper}>
          Required for every booking — pick the coverage that's right for your trip.
        </Text>
      </View>
      <View style={{ gap: 10 }}>
        {INSURANCE_CATALOG.map((tier) => {
          const on = insurance === tier.id;
          return (
            <Pressable
              key={tier.id}
              onPress={() => setInsurance(tier.id)}
              style={[
                styles.optionCard,
                on && { borderColor: accent, backgroundColor: "rgba(0,232,157,0.08)" },
              ]}
              testID={`insurance-${tier.id}`}
            >
              <View
                style={[
                  styles.radioOuter,
                  on && { borderColor: accent },
                ]}
              >
                {on && <View style={[styles.radioInner, { backgroundColor: accent }]} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>{tier.label}</Text>
                <Text style={styles.optionBlurb}>{tier.blurb}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.optionPrice}>{`+${formatCents(tier.pricePerDay)}`}</Text>
                <Text style={styles.optionUnit}>/ day</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {quote && quote.addons.length + (quote.insurance ? 1 : 0) > 0 && (
        <View style={[styles.priceCard, { marginTop: 8 }]}>
          <Text style={styles.sectionTitle}>Extras subtotal</Text>
          {quote.addons.map((a) => (
            <PriceRow
              key={a.id}
              label={`${a.label} × ${a.days} days`}
              value={formatCents(a.total)}
            />
          ))}
          {quote.insurance && (
            <PriceRow
              label={`${quote.insurance.label} × ${quote.insurance.days} days`}
              value={formatCents(quote.insurance.total)}
            />
          )}
        </View>
      )}
    </>
  );
}

function StepReview({
  accent,
  listingTitle,
  stateName,
  startISO,
  endISO,
  pickup,
  dropoff,
  quote,
  isFetching,
}: {
  accent: string;
  listingTitle: string;
  stateName: string | null;
  startISO: string | null;
  endISO: string | null;
  pickup: string;
  dropoff: string;
  quote: QuoteBreakdown | null;
  isFetching: boolean;
}) {
  return (
    <>
      <View>
        <Text style={styles.sectionTitle}>Review your trip</Text>
        <Text style={styles.helper}>
          Final price · charged once you confirm.
        </Text>
      </View>

      <View style={styles.reviewCard}>
        <Text style={styles.reviewTitle}>{listingTitle}</Text>
        {stateName && <Text style={styles.reviewLine}>{stateName}</Text>}
        <View style={{ height: 8 }} />
        <Row label="Trip" value={`${startISO ?? "—"} → ${endISO ?? "—"}`} />
        <Row label="Pickup" value={pickup || "—"} />
        <Row label="Drop-off" value={dropoff || pickup || "—"} />
      </View>

      <View style={styles.priceCard}>
        <Text style={styles.sectionTitle}>Pricing</Text>
        {!quote ? (
          <View style={{ paddingVertical: 16, alignItems: "center" }}>
            <ActivityIndicator color={accent} />
          </View>
        ) : (
          <>
            <PriceRow
              label={`${formatCents(quote.effectiveDailyRate)} × ${quote.days} ${
                quote.days === 1 ? "day" : "days"
              }`}
              value={formatCents(quote.rentalSubtotal)}
            />
            {quote.cleaningFee > 0 && (
              <PriceRow label="Cleaning fee" value={formatCents(quote.cleaningFee)} />
            )}
            {quote.addons.map((a) => (
              <PriceRow
                key={a.id}
                label={`${a.label} × ${a.days} days`}
                value={formatCents(a.total)}
              />
            ))}
            {quote.insurance && (
              <PriceRow
                label={`${quote.insurance.label} × ${quote.insurance.days} days`}
                value={formatCents(quote.insurance.total)}
              />
            )}
            <PriceRow
              label={`Service fee (${(quote.serviceFeeBps / 100).toFixed(0)}%)`}
              value={formatCents(quote.serviceFee)}
            />
            <PriceRow
              label={`Sales tax (${(quote.taxRateBps / 100).toFixed(2)}%)`}
              value={formatCents(quote.taxes)}
            />
            {quote.securityDeposit > 0 && (
              <PriceRow
                label="Security deposit (refundable)"
                value={formatCents(quote.securityDeposit)}
                muted
              />
            )}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total today</Text>
              <Text style={[styles.totalVal, { color: accent }]}>
                {formatCents(quote.total)}
                {isFetching && (
                  <Text style={{ fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost }}>
                    {"  updating…"}
                  </Text>
                )}
              </Text>
            </View>
          </>
        )}
      </View>

      <View style={[styles.reviewCard, { borderColor: accent }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Ionicons name="shield-checkmark" size={18} color={accent} />
          <Text style={[styles.reviewTitle, { fontSize: 14 }]}>You're covered</Text>
        </View>
        <Text style={styles.reviewLine}>
          Free cancellation up to 48h before pickup. Secure payment by Stripe. PickRV verified host.
        </Text>
      </View>
    </>
  );
}

function PriceRow({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <View style={styles.priceRow}>
      <Text style={[styles.priceLabel, muted && { color: Colors.frost }]}>{label}</Text>
      <Text style={[styles.priceVal, muted && { color: Colors.frost }]}>{value}</Text>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewRowLabel}>{label}</Text>
      <Text style={styles.reviewRowVal} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.midnight, padding: 20 },
  headerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 4, paddingBottom: 6 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder },
  headerEyebrow: { fontFamily: "DMSans_500Medium", color: Colors.frost, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  headerTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow, textAlign: "center", maxWidth: 240 },
  progressTrack: { flexDirection: "row", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  progressSeg: { flex: 1, height: 3, borderRadius: 2 },
  sectionTitle: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow, marginBottom: 6 },
  helper: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, lineHeight: 18 },
  input: {
    backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    color: Colors.snow, fontFamily: "DMSans_500Medium", fontSize: 14,
  },
  bodyText: { fontFamily: "DMSans_500Medium", color: Colors.snow, fontSize: 14, textAlign: "center" },
  optionCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 12, paddingHorizontal: 12,
    backgroundColor: Colors.glass, borderRadius: 14,
    borderWidth: 1, borderColor: Colors.glassBorder,
  },
  optionIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  optionTitle: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 14 },
  optionBlurb: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 11, marginTop: 2 },
  optionPrice: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 14 },
  optionUnit: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 10 },
  radioOuter: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: Colors.glassBorder, alignItems: "center", justifyContent: "center" },
  radioInner: { width: 10, height: 10, borderRadius: 5 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: Colors.glassBorder, alignItems: "center", justifyContent: "center" },
  checkLabel: { fontFamily: "DMSans_500Medium", color: Colors.snow, fontSize: 13 },
  priceCard: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: Colors.glassBorder, backgroundColor: Colors.glass, gap: 6 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  priceLabel: { fontFamily: "DMSans_500Medium", fontSize: 13, color: Colors.snow, flex: 1, paddingRight: 12 },
  priceVal: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.glassBorder, alignItems: "center" },
  totalLabel: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.snow },
  totalVal: { fontFamily: "Outfit_700Bold", fontSize: 22 },
  reviewCard: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: Colors.glassBorder, backgroundColor: Colors.glass, gap: 6 },
  reviewTitle: { fontFamily: "Outfit_700Bold", color: Colors.snow, fontSize: 16 },
  reviewLine: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 12 },
  reviewRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  reviewRowLabel: { fontFamily: "DMSans_500Medium", color: Colors.frost, fontSize: 12 },
  reviewRowVal: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 13, maxWidth: "65%", textAlign: "right" },
  stickyCta: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12,
    paddingHorizontal: 20, paddingTop: 14,
    backgroundColor: Colors.midnight, borderTopWidth: 1, borderTopColor: Colors.glassBorder,
  },
  confirm: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 24, minWidth: 150, alignItems: "center" },
  confirmText: { fontFamily: "Outfit_700Bold", color: Colors.midnight, fontSize: 14 },
});
