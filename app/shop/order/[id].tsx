import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, Stack, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlassCard } from "@/components/GlassCard";
import { OrderItemRow, OrderRow, ORDER_STATUS_TONE, formatCents } from "@/lib/shop";

interface FullOrder extends OrderRow {
  shipping: number;
  tax: number;
  shippingAddress?: { line1: string; line2?: string; city: string; state: string; postalCode: string; country: string } | null;
  fulfillmentRefs?: { printfulOrderId?: string; trackingNumber?: string; trackingUrl?: string; carrier?: string } | null;
}

export default function OrderDetailScreen() {
  const { id, token } = useLocalSearchParams<{ id: string; token?: string }>();
  const router = useRouter();
  const tokenSuffix = token ? `?token=${encodeURIComponent(token)}` : "";
  const q = useQuery<{ order: FullOrder; items: OrderItemRow[] }>({
    queryKey: [`/api/shop/orders/${id}${tokenSuffix}`],
  });

  if (!q.data) {
    return (
      <View style={[styles.container, { padding: 24 }]}>
        <Stack.Screen options={{ title: "Order" }} />
        <Text style={styles.empty}>{q.isLoading ? "Loading order…" : "Order not found."}</Text>
      </View>
    );
  }

  const { order, items } = q.data;
  const tone = ORDER_STATUS_TONE[order.status];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 60 }}>
      <Stack.Screen options={{ title: `#${order.orderNumber}` }} />

      <GlassCard style={styles.card}>
        <View style={styles.rowTop}>
          <Text style={styles.orderNum}>#{order.orderNumber}</Text>
          <View style={[styles.statusPill, { backgroundColor: tone.color + "20", borderColor: tone.color }]}>
            <Text style={[styles.statusText, { color: tone.color }]}>{tone.label}</Text>
          </View>
        </View>
        <Text style={styles.placedAt}>Placed {new Date(order.createdAt).toLocaleString()}</Text>
        {order.paidAt && <Text style={styles.placedAt}>Paid {new Date(order.paidAt).toLocaleString()}</Text>}
        {order.fulfillmentRefs?.printfulOrderId && (
          <Text style={styles.placedAt}>Printful: {order.fulfillmentRefs.printfulOrderId}</Text>
        )}
      </GlassCard>

      <Text style={styles.h2}>Items</Text>
      <GlassCard style={styles.card}>
        {items.map((it) => (
          <View key={it.id} style={styles.itemRow}>
            <View style={styles.thumb}>
              {it.imageUrl ? (
                <Image source={{ uri: it.imageUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
              ) : (
                <Ionicons name={it.itemType === "merch" ? "shirt-outline" : "cube-outline"} size={22} color={Colors.frost} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle} numberOfLines={2}>{it.title}</Text>
              <Text style={styles.itemMeta}>
                {it.variantLabel ?? ""} {it.size ? `· ${it.size}` : ""}
              </Text>
              <Text style={styles.itemMeta}>
                {it.quantity} × {formatCents(it.unitPrice)}
              </Text>
            </View>
            <Text style={styles.itemTotal}>{formatCents(it.lineTotal)}</Text>
          </View>
        ))}
      </GlassCard>

      <Text style={styles.h2}>Totals</Text>
      <GlassCard style={styles.card}>
        <SumRow label="Subtotal" value={formatCents(order.subtotal)} />
        <SumRow label="Shipping" value={formatCents(order.shipping)} />
        <SumRow label="Tax" value={formatCents(order.tax)} />
        <View style={styles.divider} />
        <SumRow label="Total" value={formatCents(order.total)} bold />
      </GlassCard>

      {order.shippingAddress && (
        <>
          <Text style={styles.h2}>Shipping</Text>
          <GlassCard style={styles.card}>
            <Text style={styles.addrName}>{order.customerName}</Text>
            <Text style={styles.addr}>{order.shippingAddress.line1}</Text>
            {order.shippingAddress.line2 && <Text style={styles.addr}>{order.shippingAddress.line2}</Text>}
            <Text style={styles.addr}>
              {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
            </Text>
            <Text style={styles.addr}>{order.shippingAddress.country}</Text>
          </GlassCard>
        </>
      )}

      <AnimatedPressable onPress={() => router.replace("/shop")} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnLabel}>Back to shop</Text>
      </AnimatedPressable>
    </ScrollView>
  );
}

function SumRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.sumRow}>
      <Text style={[styles.sumLabel, bold && { color: Colors.snow, fontFamily: "Outfit_700Bold" }]}>{label}</Text>
      <Text style={[styles.sumValue, bold && { fontSize: 18 }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  card: { padding: 14, gap: 10 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderNum: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  statusText: { fontFamily: "DMSans_700Bold", fontSize: 10, letterSpacing: 0.5 },
  placedAt: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  h2: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.snow, marginTop: 6 },
  itemRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  thumb: {
    width: 56, height: 56, borderRadius: 10, backgroundColor: Colors.arcticNight,
    overflow: "hidden", alignItems: "center", justifyContent: "center",
  },
  itemTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  itemMeta: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  itemTotal: { fontFamily: "Outfit_700Bold", fontSize: 13, color: Colors.snow },
  sumRow: { flexDirection: "row", justifyContent: "space-between" },
  sumLabel: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost },
  sumValue: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.snow },
  divider: { height: 1, backgroundColor: Colors.glassBorder },
  addrName: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  addr: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.ice },
  primaryBtn: { backgroundColor: Colors.auroraGreen, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  primaryBtnLabel: { fontFamily: "Outfit_700Bold", color: Colors.midnight, fontSize: 14 },
  empty: { fontFamily: "DMSans_400Regular", color: Colors.frost },
});
