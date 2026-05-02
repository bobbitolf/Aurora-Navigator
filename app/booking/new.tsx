import { useMemo, useState } from "react";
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

  const [start, setStart] = useState<Date | null>(null);
  const [end, setEnd] = useState<Date | null>(null);
  const [pickup, setPickup] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const data = detailQ.data;
  const accent = data?.category?.accentColor || categoryAccent(data?.category?.slug as CategorySlug | undefined) || Colors.auroraGreen;
  const days = start && end ? diffDays(start, end) : 0;

  const subtotal = (data?.listing.pricePerDay ?? 0) * days;
  const cleaning = data?.listing.cleaningFee ?? 0;
  const deposit = data?.listing.securityDeposit ?? 0;
  const serviceFeeRate = 0.12;
  const serviceFee = Math.round(subtotal * serviceFeeRate);
  const taxRate = 0.08;
  const taxes = Math.round((subtotal + cleaning) * taxRate);
  const total = subtotal + cleaning + serviceFee + taxes;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!data || !start || !end) throw new Error("Pick your dates");
      const body = {
        listingId: data.listing.id,
        startDate: isoDate(start),
        endDate: isoDate(end),
        pickupLocation: pickup || data.listing.pickupCity || "",
        dropoffLocation: pickup || data.listing.pickupCity || "",
        notes,
      };
      const res = await apiRequest("POST", "/api/bookings", body);
      return res.json();
    },
    onSuccess: (resp: { booking: { id: string } }) => {
      qc.invalidateQueries({ queryKey: ["/api/bookings/mine"] });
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
  return (
    <View style={[styles.container, { paddingTop: topPad }]} testID="booking-new-screen">
      <View style={styles.headerBar}>
        <AnimatedPressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="close" size={20} color={Colors.snow} />
        </AnimatedPressable>
        <Text style={styles.headerTitle}>Reserve {data.listing.title}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 200, gap: 20 }}>
        <View>
          <Text style={styles.sectionTitle}>1. Choose dates</Text>
          <Text style={styles.helper}>
            {!start
              ? "Tap a start date"
              : !end
              ? "Now tap an end date"
              : `${days} ${days === 1 ? "night" : "nights"} selected`}
          </Text>
          <View style={{ height: 12 }} />
          <InlineCalendar startDate={start} endDate={end} onChange={(s, e) => { setStart(s); setEnd(e); }} accent={accent} />
        </View>

        <View>
          <Text style={styles.sectionTitle}>2. Pickup location</Text>
          <TextInput
            placeholder={data.listing.pickupCity || "City, State"}
            placeholderTextColor={Colors.frost}
            value={pickup}
            onChangeText={setPickup}
            style={styles.input}
          />
        </View>

        <View>
          <Text style={styles.sectionTitle}>3. Notes for the host (optional)</Text>
          <TextInput
            placeholder="Tell the host about your trip"
            placeholderTextColor={Colors.frost}
            value={notes}
            onChangeText={setNotes}
            multiline
            style={[styles.input, { height: 80, textAlignVertical: "top" }]}
          />
        </View>

        {days > 0 && (
          <View style={styles.priceCard}>
            <Text style={styles.sectionTitle}>Pricing</Text>
            <PriceRow label={`${formatCents(data.listing.pricePerDay)} × ${days} days`} value={formatCents(subtotal)} />
            {cleaning > 0 && <PriceRow label="Cleaning fee" value={formatCents(cleaning)} />}
            <PriceRow label="Service fee (12%)" value={formatCents(serviceFee)} />
            <PriceRow label="Estimated taxes" value={formatCents(taxes)} />
            {deposit > 0 && (
              <PriceRow label="Security deposit (refundable)" value={formatCents(deposit)} muted />
            )}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total due</Text>
              <Text style={[styles.totalVal, { color: accent }]}>{formatCents(total)}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={[styles.stickyCta, { paddingBottom: insets.bottom + 12 }]}>
        <View>
          <Text style={[styles.totalVal, { color: accent }]}>{formatCents(total)}</Text>
          <Text style={styles.helper}>{days > 0 ? `${days} ${days === 1 ? "day" : "days"}` : "Pick your dates"}</Text>
        </View>
        <AnimatedPressable
          onPress={() => mutation.mutate()}
          disabled={!start || !end || mutation.isPending}
          style={[styles.confirm, { backgroundColor: accent, opacity: !start || !end ? 0.4 : 1 }]}
          testID="confirm-booking"
        >
          <Text style={styles.confirmText}>{mutation.isPending ? "Reserving…" : "Confirm reservation"}</Text>
        </AnimatedPressable>
      </View>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.midnight },
  headerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 6 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder },
  headerTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow, flex: 1, textAlign: "center" },
  sectionTitle: { fontFamily: "Outfit_700Bold", fontSize: 15, color: Colors.snow, marginBottom: 6 },
  helper: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  input: {
    backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    color: Colors.snow, fontFamily: "DMSans_500Medium", fontSize: 14,
  },
  bodyText: { fontFamily: "DMSans_500Medium", color: Colors.snow, fontSize: 14 },
  priceCard: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: Colors.glassBorder, backgroundColor: Colors.glass, gap: 6 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  priceLabel: { fontFamily: "DMSans_500Medium", fontSize: 13, color: Colors.snow },
  priceVal: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.glassBorder },
  totalLabel: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.snow },
  totalVal: { fontFamily: "Outfit_700Bold", fontSize: 18 },
  stickyCta: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 14,
    backgroundColor: Colors.midnight, borderTopWidth: 1, borderTopColor: Colors.glassBorder,
  },
  confirm: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 24 },
  confirmText: { fontFamily: "Outfit_700Bold", color: Colors.midnight, fontSize: 14 },
});
