import { FlatList, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlassCard } from "@/components/GlassCard";
import { useAuth } from "@/contexts/AuthContext";
import { OrderRow, ORDER_STATUS_TONE, formatCents } from "@/lib/shop";

export default function OrdersScreen() {
  const router = useRouter();
  const { user, isGuest } = useAuth();

  const q = useQuery<{ orders: OrderRow[] }>({
    queryKey: ["/api/shop/orders/mine"],
    enabled: !!user && !isGuest,
  });

  if (!user || isGuest) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="person-circle-outline" size={48} color={Colors.frost} />
        <Text style={styles.title}>Sign in to view your orders</Text>
        <Text style={styles.sub}>You can still place a guest order — we'll email you the receipt.</Text>
        <AnimatedPressable onPress={() => router.push("/auth")} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnLabel}>Sign in</Text>
        </AnimatedPressable>
      </View>
    );
  }

  const orders = q.data?.orders ?? [];

  if (orders.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="receipt-outline" size={48} color={Colors.frost} />
        <Text style={styles.title}>No orders yet</Text>
        <Text style={styles.sub}>{q.isLoading ? "Loading your orders…" : "Place your first PickRV shop order to see it here."}</Text>
        <AnimatedPressable onPress={() => router.push("/shop")} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnLabel}>Go to shop</Text>
        </AnimatedPressable>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      data={orders}
      keyExtractor={(o) => o.id}
      contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 60 }}
      renderItem={({ item }) => {
        const tone = ORDER_STATUS_TONE[item.status];
        return (
          <AnimatedPressable
            onPress={() => router.push({ pathname: "/shop/order/[id]", params: { id: item.id } })}
            testID={`order-row-${item.orderNumber}`}
          >
            <GlassCard style={styles.card}>
              <View style={styles.rowTop}>
                <Text style={styles.orderNum}>#{item.orderNumber}</Text>
                <View style={[styles.statusPill, { backgroundColor: tone.color + "20", borderColor: tone.color }]}>
                  <Text style={[styles.statusText, { color: tone.color }]}>{tone.label}</Text>
                </View>
              </View>
              <Text style={styles.placedAt}>{new Date(item.createdAt).toLocaleString()}</Text>
              <View style={styles.rowBottom}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{formatCents(item.total)}</Text>
              </View>
            </GlassCard>
          </AnimatedPressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  center: { alignItems: "center", justifyContent: "center", padding: 24, gap: 10 },
  title: { fontFamily: "Outfit_700Bold", fontSize: 18, color: Colors.snow },
  sub: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost, textAlign: "center" },
  primaryBtn: { backgroundColor: Colors.auroraGreen, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, marginTop: 6 },
  primaryBtnLabel: { fontFamily: "Outfit_700Bold", color: Colors.midnight },
  card: { padding: 14, gap: 6 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderNum: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.snow },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  statusText: { fontFamily: "DMSans_700Bold", fontSize: 10, letterSpacing: 0.5 },
  placedAt: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  rowBottom: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  totalLabel: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  totalValue: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.auroraGreen },
});
