import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import type { ApiBooking } from "@/contexts/BookingContext";
import { apiRequest } from "@/lib/query-client";
import { formatCents, ListingDetailResponse } from "@/lib/marketplace";

interface CheckoutSessionResponse {
  sessionId: string;
  url: string;
  amount: number;
  currency: string;
  applicationFeeAmount: number;
}

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const bookingsQ = useQuery<{ bookings: ApiBooking[] }>({ queryKey: ["/api/bookings/mine"] });
  const booking = bookingsQ.data?.bookings.find((b) => b.id === id) ?? null;

  const detailQ = useQuery<ListingDetailResponse>({
    queryKey: [`/api/listings/${booking?.listingId}/detail`],
    enabled: !!booking?.listingId,
  });

  const cancelMut = useMutation({
    mutationFn: async () => {
      if (!booking) return;
      await apiRequest("PATCH", `/api/bookings/${booking.id}/status`, { status: "cancelled" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/bookings/mine"] }),
  });

  const reviewMut = useMutation({
    mutationFn: async (input: { rating: number; title: string; body: string }) => {
      if (!booking) throw new Error("No booking");
      await apiRequest("POST", `/api/bookings/${booking.id}/review`, input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/reviews/mine"] });
      qc.invalidateQueries({ queryKey: [`/api/listings/${booking?.listingId}/detail`] });
      Alert.alert("Thanks!", "Your review has been published.");
      setReviewForm(null);
    },
    onError: (err: any) => Alert.alert("Could not submit review", err?.message ?? "Try again."),
  });

  // -- Stripe Checkout flow --
  // 1. Hit /api/bookings/:id/checkout-session → get hosted Checkout url
  // 2. Open in WebBrowser (in-app on iOS/Android, new tab on web)
  // 3. On dismiss, refetch /api/bookings/mine — webhook may have flipped status
  const [paying, setPaying] = useState(false);

  const payMut = useMutation<CheckoutSessionResponse>({
    mutationFn: async () => {
      if (!booking) throw new Error("No booking");
      const res = await apiRequest("POST", `/api/bookings/${booking.id}/checkout-session`, {});
      return res.json();
    },
  });

  async function startPayment() {
    if (!booking || paying) return;
    setPaying(true);
    try {
      const session = await payMut.mutateAsync();
      if (!session.url) throw new Error("Checkout URL missing from server response");
      if (Platform.OS === "web") {
        // On web open in the same tab so cookies/session continuity is preserved.
        window.location.href = session.url;
        return;
      }
      // iOS/Android: open in an in-app browser. The user closing it returns
      // control here; we then refetch the booking — the webhook may have
      // already flipped the status to "confirmed".
      await WebBrowser.openBrowserAsync(session.url, {
        dismissButtonStyle: "close",
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      });
      await qc.invalidateQueries({ queryKey: ["/api/bookings/mine"] });
    } catch (err: any) {
      Alert.alert(
        "Payment unavailable",
        err?.message ?? "We couldn't start checkout. Please try again.",
      );
    } finally {
      setPaying(false);
    }
  }

  // When the screen regains focus (e.g. user closed the in-app browser),
  // refetch in case the webhook fired in the background.
  useFocusEffect(
    useCallback(() => {
      qc.invalidateQueries({ queryKey: ["/api/bookings/mine"] });
    }, [qc]),
  );

  // Light polling (every 4s, max ~30s) right after payment kick-off so the
  // user sees status flip to "confirmed" without manual pull-to-refresh.
  const [pollUntil, setPollUntil] = useState<number>(0);
  useEffect(() => {
    if (paying) setPollUntil(Date.now() + 30_000);
  }, [paying]);
  useEffect(() => {
    if (Date.now() > pollUntil) return;
    const t = setInterval(() => {
      qc.invalidateQueries({ queryKey: ["/api/bookings/mine"] });
      if (Date.now() > pollUntil) clearInterval(t);
    }, 4000);
    return () => clearInterval(t);
  }, [pollUntil, qc]);

  const [reviewForm, setReviewForm] = useState<{ rating: number; title: string; body: string } | null>(null);

  if (bookingsQ.isLoading || !booking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.auroraGreen} />
      </View>
    );
  }

  const listing = detailQ.data?.listing ?? null;
  const accent = listing?.accentColor || Colors.auroraGreen;
  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top + 12;
  const canCancel = ["pending", "confirmed"].includes(booking.status);
  const canReview = ["completed"].includes(booking.status);
  const canPay = booking.status === "pending";

  return (
    <View style={[styles.container, { paddingTop: topPad }]} testID="booking-detail-screen">
      <View style={styles.headerBar}>
        <AnimatedPressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.snow} />
        </AnimatedPressable>
        <Text style={styles.headerTitle}>Booking</Text>
        <View style={{ width: 36 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 200 }}>
        <View style={[styles.statusCard, { borderColor: accent }]}>
          <Text style={styles.kicker}>Confirmation</Text>
          <Text style={styles.confCode}>{booking.confirmationCode || booking.id.slice(0, 8).toUpperCase()}</Text>
          <Text style={[styles.statusBadge, { color: accent }]}>{booking.status.replace("_", " ").toUpperCase()}</Text>
        </View>

        {listing && (
          <AnimatedPressable
            onPress={() => router.push({ pathname: "/listing/[id]", params: { id: listing.id } })}
            style={styles.listingCard}
          >
            <Text style={styles.bodyKicker}>RENTAL</Text>
            <Text style={styles.bodyTitle}>{listing.title}</Text>
            <Text style={styles.bodySub}>{listing.pickupCity || ""}</Text>
          </AnimatedPressable>
        )}

        <View style={styles.row}>
          <Field label="Pickup" value={new Date(booking.startDate).toLocaleDateString()} />
          <Field label="Return" value={new Date(booking.endDate).toLocaleDateString()} />
        </View>
        <View style={styles.row}>
          <Field label="Days" value={String(booking.daysCount)} />
          <Field label="Pickup at" value={booking.pickupLocation || "TBD"} />
        </View>

        <View style={styles.priceCard}>
          <Text style={styles.bodyTitle}>Charges</Text>
          <PriceRow label={`${formatCents(booking.pricePerDay)} × ${booking.daysCount} days`} value={formatCents(booking.subtotal)} />
          {booking.cleaningFee > 0 && <PriceRow label="Cleaning" value={formatCents(booking.cleaningFee)} />}
          {booking.serviceFee > 0 && <PriceRow label="Service fee" value={formatCents(booking.serviceFee)} />}
          {booking.taxes > 0 && <PriceRow label="Taxes" value={formatCents(booking.taxes)} />}
          {booking.securityDeposit > 0 && <PriceRow label="Security deposit (held)" value={formatCents(booking.securityDeposit)} muted />}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={[styles.totalVal, { color: accent }]}>{formatCents(booking.totalPrice)}</Text>
          </View>
        </View>

        {/* Pay now → Stripe Checkout */}
        {canPay && (
          <>
            <AnimatedPressable
              onPress={startPayment}
              disabled={paying}
              style={[styles.cta, { backgroundColor: accent, opacity: paying ? 0.6 : 1 }]}
              testID="pay-now"
            >
              <Ionicons
                name={paying ? "hourglass-outline" : "card-outline"}
                size={16}
                color={Colors.midnight}
              />
              <Text style={styles.ctaText}>
                {paying ? "Opening checkout…" : `Pay ${formatCents(booking.totalPrice)} with Stripe`}
              </Text>
            </AnimatedPressable>
            <View style={[styles.notice, { borderColor: Colors.glassBorder }]}>
              <Ionicons name="lock-closed" size={14} color={Colors.frost} />
              <Text style={styles.noticeText}>
                Payments are processed securely by Stripe. You won't be charged until you confirm
                in the next screen.
              </Text>
            </View>
          </>
        )}

        {booking.status === "confirmed" && (
          <View style={[styles.notice, { borderColor: accent }]}>
            <Ionicons name="checkmark-circle" size={18} color={accent} />
            <Text style={styles.noticeText}>
              Payment received. The host has been notified — get ready for your trip!
            </Text>
          </View>
        )}

        {canReview && !reviewForm && (
          <AnimatedPressable
            onPress={() => setReviewForm({ rating: 5, title: "", body: "" })}
            style={[styles.cta, { backgroundColor: accent }]}
            testID="open-review-form"
          >
            <Ionicons name="star-outline" size={16} color={Colors.midnight} />
            <Text style={styles.ctaText}>Leave a review</Text>
          </AnimatedPressable>
        )}

        {reviewForm && (
          <View style={styles.priceCard}>
            <Text style={styles.bodyTitle}>How was your trip?</Text>
            <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <AnimatedPressable key={s} onPress={() => setReviewForm({ ...reviewForm, rating: s })} haptic="light">
                  <Ionicons name={s <= reviewForm.rating ? "star" : "star-outline"} size={26} color={Colors.gold} />
                </AnimatedPressable>
              ))}
            </View>
            <TextInput
              placeholder="Title"
              placeholderTextColor={Colors.frost}
              value={reviewForm.title}
              onChangeText={(t) => setReviewForm({ ...reviewForm, title: t })}
              style={styles.input}
            />
            <TextInput
              placeholder="Tell other travelers about your experience"
              placeholderTextColor={Colors.frost}
              value={reviewForm.body}
              onChangeText={(t) => setReviewForm({ ...reviewForm, body: t })}
              multiline
              style={[styles.input, { height: 100, textAlignVertical: "top" }]}
            />
            <AnimatedPressable
              onPress={() => reviewMut.mutate(reviewForm)}
              disabled={reviewMut.isPending}
              style={[styles.cta, { backgroundColor: accent }]}
              testID="submit-review"
            >
              <Text style={styles.ctaText}>{reviewMut.isPending ? "Posting…" : "Post review"}</Text>
            </AnimatedPressable>
          </View>
        )}

        {canCancel && (
          <AnimatedPressable
            onPress={() => Alert.alert("Cancel booking?", "This action cannot be undone.", [
              { text: "Keep", style: "cancel" },
              { text: "Cancel booking", style: "destructive", onPress: () => cancelMut.mutate() },
            ])}
            style={[styles.cta, { backgroundColor: "transparent", borderWidth: 1, borderColor: Colors.danger }]}
          >
            <Text style={[styles.ctaText, { color: Colors.danger }]}>Cancel booking</Text>
          </AnimatedPressable>
        )}
      </ScrollView>
    </View>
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

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.midnight },
  headerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 8 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder },
  headerTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  statusCard: { padding: 16, borderRadius: 16, borderWidth: 1, backgroundColor: Colors.glass, alignItems: "center", gap: 4 },
  kicker: { fontFamily: "DMSans_700Bold", fontSize: 10, color: Colors.frost, letterSpacing: 0.6 },
  confCode: { fontFamily: "Outfit_700Bold", fontSize: 24, color: Colors.snow, letterSpacing: 1 },
  statusBadge: { fontFamily: "DMSans_700Bold", fontSize: 11, marginTop: 4, letterSpacing: 0.6 },
  listingCard: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: Colors.glassBorder, backgroundColor: Colors.glass, gap: 4 },
  bodyKicker: { fontFamily: "DMSans_700Bold", fontSize: 9, color: Colors.frost, letterSpacing: 0.5 },
  bodyTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.snow },
  bodySub: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  row: { flexDirection: "row", gap: 10 },
  field: { flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.glassBorder, backgroundColor: Colors.glass },
  fieldLabel: { fontFamily: "DMSans_500Medium", fontSize: 11, color: Colors.frost },
  fieldVal: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow, marginTop: 4 },
  priceCard: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: Colors.glassBorder, backgroundColor: Colors.glass, gap: 6 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  priceLabel: { fontFamily: "DMSans_500Medium", fontSize: 13, color: Colors.snow },
  priceVal: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.glassBorder },
  totalLabel: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.snow },
  totalVal: { fontFamily: "Outfit_700Bold", fontSize: 18 },
  notice: { flexDirection: "row", gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  noticeText: { flex: 1, fontFamily: "DMSans_500Medium", fontSize: 12, color: Colors.snow, lineHeight: 18 },
  cta: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 24 },
  ctaText: { fontFamily: "Outfit_700Bold", color: Colors.midnight, fontSize: 14 },
  input: {
    marginTop: 8,
    backgroundColor: Colors.midnight, borderWidth: 1, borderColor: Colors.glassBorder,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    color: Colors.snow, fontFamily: "DMSans_500Medium", fontSize: 14,
  },
});
