import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ListingCard } from "@/components/marketplace/ListingCard";
import { useAuth } from "@/contexts/AuthContext";
import type { ApiBooking } from "@/contexts/BookingContext";
import { formatCents, MarketplaceListing } from "@/lib/marketplace";

type Tab = "trips" | "favorites" | "reviews";

export default function BookingsTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isGuest } = useAuth();
  const [tab, setTab] = useState<Tab>("trips");
  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) + 8 : insets.top + 12;

  if (!user && !isGuest) {
    return <SignInPrompt onPress={() => router.push("/auth")} topPad={topPad} />;
  }
  if (isGuest) {
    return <SignInPrompt onPress={() => router.push("/auth")} topPad={topPad} guest />;
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]} testID="bookings-screen">
      <Text style={styles.h1}>My trips</Text>
      <View style={styles.tabs}>
        {([
          { id: "trips", label: "Bookings" },
          { id: "favorites", label: "Favorites" },
          { id: "reviews", label: "Reviews" },
        ] as Array<{ id: Tab; label: string }>).map((t) => (
          <AnimatedPressable
            key={t.id}
            onPress={() => setTab(t.id)}
            style={[styles.tab, tab === t.id && styles.tabActive]}
            testID={`tab-${t.id}`}
          >
            <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.label}</Text>
          </AnimatedPressable>
        ))}
      </View>
      {tab === "trips" && <TripsList />}
      {tab === "favorites" && <FavoritesList />}
      {tab === "reviews" && <ReviewsList />}
    </View>
  );
}

function TripsList() {
  const router = useRouter();
  const q = useQuery<{ bookings: ApiBooking[] }>({ queryKey: ["/api/bookings/mine"] });

  if (q.isLoading) return <Loader />;
  const list = q.data?.bookings ?? [];
  if (list.length === 0) {
    return (
      <Empty
        icon="calendar-outline"
        text="No trips yet"
        actionLabel="Find a rental"
        onAction={() => router.push("/(tabs)/search")}
      />
    );
  }
  return (
    <FlatList
      data={list}
      keyExtractor={(b) => b.id}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={q.isFetching} onRefresh={q.refetch} tintColor={Colors.auroraGreen} />}
      renderItem={({ item }) => (
        <BookingRow booking={item} onPress={() => router.push({ pathname: "/booking/[id]", params: { id: item.id } })} />
      )}
    />
  );
}

function BookingRow({ booking, onPress }: { booking: ApiBooking; onPress: () => void }) {
  const status = booking.status;
  const statusColor =
    status === "confirmed" || status === "pickup" || status === "on_road" || status === "return"
      ? Colors.auroraGreen
      : status === "completed"
      ? Colors.auroraBlue
      : status === "cancelled" || status === "refunded"
      ? Colors.danger
      : Colors.gold;
  const dateRange = `${new Date(booking.startDate).toLocaleDateString()} – ${new Date(booking.endDate).toLocaleDateString()}`;
  return (
    <AnimatedPressable onPress={onPress} style={styles.bookingCard} testID={`booking-row-${booking.id}`}>
      <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.bookingTitle}>{booking.confirmationCode || booking.id.slice(0, 8)}</Text>
        <Text style={styles.bookingSub}>{dateRange}</Text>
        <Text style={styles.bookingMeta}>{booking.pickupLocation || "Pickup TBD"} · {booking.daysCount} days</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={styles.bookingTotal}>{formatCents(booking.totalPrice)}</Text>
        <Text style={[styles.bookingStatus, { color: statusColor }]}>{status.replace("_", " ").toUpperCase()}</Text>
      </View>
    </AnimatedPressable>
  );
}

function FavoritesList() {
  const router = useRouter();
  const q = useQuery<{ favorites: MarketplaceListing[] }>({ queryKey: ["/api/favorites"] });
  if (q.isLoading) return <Loader />;
  const list = q.data?.favorites ?? [];
  if (list.length === 0) {
    return <Empty icon="heart-outline" text="No favorites yet" actionLabel="Browse" onAction={() => router.push("/(tabs)/search")} />;
  }
  return (
    <FlatList
      data={list}
      keyExtractor={(it) => it.id}
      contentContainerStyle={[styles.scroll, { gap: 12 }]}
      refreshControl={<RefreshControl refreshing={q.isFetching} onRefresh={q.refetch} tintColor={Colors.auroraGreen} />}
      renderItem={({ item }) => (
        <ListingCard
          listing={item}
          variant="wide"
          onPress={() => router.push({ pathname: "/listing/[id]", params: { id: item.id } })}
        />
      )}
    />
  );
}

function ReviewsList() {
  const q = useQuery<{ reviews: any[] }>({ queryKey: ["/api/reviews/mine"] });
  if (q.isLoading) return <Loader />;
  const list = q.data?.reviews ?? [];
  if (list.length === 0) {
    return <Empty icon="star-outline" text="You haven't reviewed any rentals yet" />;
  }
  return (
    <FlatList
      data={list}
      keyExtractor={(r) => r.review.id}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={q.isFetching} onRefresh={q.refetch} tintColor={Colors.auroraGreen} />}
      renderItem={({ item }) => (
        <View style={styles.reviewCard}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={styles.bookingTitle}>{item.listingTitle}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Ionicons name="star" size={12} color={Colors.gold} />
              <Text style={styles.bookingSub}>{item.review.rating}/5</Text>
            </View>
          </View>
          {item.review.title && <Text style={styles.reviewTitle}>{item.review.title}</Text>}
          {item.review.body && <Text style={styles.reviewBody}>{item.review.body}</Text>}
          <Text style={styles.bookingMeta}>{new Date(item.review.createdAt).toLocaleDateString()}</Text>
        </View>
      )}
    />
  );
}

function Empty({ icon, text, actionLabel, onAction }: { icon: any; text: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={36} color={Colors.frost} />
      <Text style={styles.emptyText}>{text}</Text>
      {actionLabel && (
        <AnimatedPressable onPress={onAction} style={styles.cta}>
          <Text style={styles.ctaText}>{actionLabel}</Text>
        </AnimatedPressable>
      )}
    </View>
  );
}

function Loader() {
  return (
    <View style={styles.empty}>
      <ActivityIndicator color={Colors.auroraGreen} />
    </View>
  );
}

function SignInPrompt({ onPress, topPad, guest }: { onPress: () => void; topPad: number; guest?: boolean }) {
  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.empty}>
        <Ionicons name={guest ? "log-in-outline" : "lock-closed-outline"} size={36} color={Colors.frost} />
        <Text style={styles.emptyText}>{guest ? "Sign in to track your trips and favorites." : "Sign in to view your trips."}</Text>
        <AnimatedPressable onPress={onPress} style={styles.cta}>
          <Text style={styles.ctaText}>Sign in or create account</Text>
        </AnimatedPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight, paddingHorizontal: 0 },
  h1: { paddingHorizontal: 20, fontFamily: "Outfit_700Bold", fontSize: 24, color: Colors.snow },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingVertical: 16 },
  tab: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder },
  tabActive: { backgroundColor: Colors.auroraGreen + "22", borderColor: Colors.auroraGreen },
  tabText: { fontFamily: "DMSans_600SemiBold", color: Colors.snow, fontSize: 12 },
  tabTextActive: { color: Colors.auroraGreen },
  scroll: { padding: 20, paddingBottom: 140, gap: 12 },
  bookingCard: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    backgroundColor: Colors.glass,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    alignItems: "center",
  },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  bookingTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  bookingSub: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, marginTop: 2 },
  bookingMeta: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, marginTop: 2 },
  bookingTotal: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow },
  bookingStatus: { fontFamily: "DMSans_700Bold", fontSize: 10, marginTop: 4, letterSpacing: 0.5 },
  reviewCard: {
    padding: 14,
    backgroundColor: Colors.glass,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    gap: 6,
  },
  reviewTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  reviewBody: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.ice, lineHeight: 18 },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 60, gap: 14 },
  emptyText: { fontFamily: "DMSans_500Medium", fontSize: 13, color: Colors.frost, textAlign: "center", paddingHorizontal: 40 },
  cta: { backgroundColor: Colors.auroraGreen, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 24 },
  ctaText: { fontFamily: "Outfit_600SemiBold", color: Colors.midnight, fontSize: 13 },
});
