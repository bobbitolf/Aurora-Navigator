import { ScrollView, StyleSheet, Text, View, FlatList, Image } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlassCard } from "@/components/GlassCard";
import { ProductCard } from "@/components/shop/ProductCard";
import { MerchCard } from "@/components/shop/MerchCard";
import { useCart } from "@/contexts/CartContext";
import { ShopProduct, MerchDesign } from "@/lib/shop";

export default function ShopHomeScreen() {
  const router = useRouter();
  const { count } = useCart();

  const featuredProducts = useQuery<{ products: ShopProduct[] }>({
    queryKey: ["/api/shop/products/featured"],
  });
  const globalDesigns = useQuery<{ designs: MerchDesign[] }>({
    queryKey: ["/api/shop/merch/designs", "?global=true&limit=12"],
    queryFn: async () => {
      const { fetch } = await import("expo/fetch");
      const { getApiUrl } = await import("@/lib/query-client");
      const url = new URL("/api/shop/merch/designs?global=true&limit=12", getApiUrl());
      const res = await fetch(url.toString(), { credentials: "include" });
      return res.json();
    },
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 60 }}>
      {/* Hero tiles */}
      <View style={styles.tiles}>
        <AnimatedPressable
          onPress={() => router.push("/shop/equipment")}
          style={[styles.tile, { borderColor: Colors.gold + "55" }]}
          testID="shop-tile-equipment"
        >
          <View style={[styles.tileIcon, { backgroundColor: Colors.gold + "20" }]}>
            <Ionicons name="construct-outline" size={28} color={Colors.gold} />
          </View>
          <Text style={styles.tileKicker}>RENT · BUY</Text>
          <Text style={styles.tileTitle}>Equipment Store</Text>
          <Text style={styles.tileSub}>Coolers, kayaks, snowboards & more</Text>
        </AnimatedPressable>
        <AnimatedPressable
          onPress={() => router.push("/shop/merch")}
          style={[styles.tile, { borderColor: Colors.auroraGreen + "55" }]}
          testID="shop-tile-merch"
        >
          <View style={[styles.tileIcon, { backgroundColor: Colors.auroraGreen + "20" }]}>
            <Ionicons name="shirt-outline" size={28} color={Colors.auroraGreen} />
          </View>
          <Text style={styles.tileKicker}>PER-STATE · PRINT-ON-DEMAND</Text>
          <Text style={styles.tileTitle}>State Merch</Text>
          <Text style={styles.tileSub}>50 states, fresh tees, hoodies, mugs</Text>
        </AnimatedPressable>
      </View>

      {/* Cart + orders shortcut */}
      <View style={styles.actions}>
        <AnimatedPressable
          onPress={() => router.push("/shop/cart")}
          style={styles.actionPill}
          testID="shop-cart-shortcut"
        >
          <Ionicons name="bag-handle-outline" size={18} color={Colors.snow} />
          <Text style={styles.actionLabel}>Cart</Text>
          {count > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{count}</Text>
            </View>
          )}
        </AnimatedPressable>
        <AnimatedPressable
          onPress={() => router.push("/shop/orders")}
          style={styles.actionPill}
          testID="shop-orders-shortcut"
        >
          <Ionicons name="receipt-outline" size={18} color={Colors.snow} />
          <Text style={styles.actionLabel}>My Orders</Text>
        </AnimatedPressable>
      </View>

      {/* Featured equipment */}
      <SectionHeader
        title="Featured equipment"
        actionLabel="See all"
        onAction={() => router.push("/shop/equipment")}
      />
      <FlatList
        horizontal
        data={featuredProducts.data?.products ?? []}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.hList}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() => router.push({ pathname: "/shop/product/[id]", params: { id: item.id } })}
          />
        )}
        ListEmptyComponent={
          <GlassCard style={styles.empty}>
            <Text style={styles.emptyText}>
              {featuredProducts.isLoading ? "Loading equipment…" : "No featured products yet."}
            </Text>
          </GlassCard>
        }
      />

      {/* PickRV brand merch */}
      <SectionHeader
        title="PickRV brand merch"
        actionLabel="All states"
        onAction={() => router.push("/shop/merch")}
      />
      <FlatList
        horizontal
        data={globalDesigns.data?.designs ?? []}
        keyExtractor={(d) => d.id}
        contentContainerStyle={styles.hList}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <MerchCard
            design={item}
            fromCents={1799}
            onPress={() => router.push({ pathname: "/shop/merch/[id]", params: { id: item.id } })}
          />
        )}
        ListEmptyComponent={
          <GlassCard style={styles.empty}>
            <Text style={styles.emptyText}>
              {globalDesigns.isLoading ? "Loading designs…" : "No designs yet."}
            </Text>
          </GlassCard>
        }
      />
    </ScrollView>
  );
}

function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel && (
        <AnimatedPressable onPress={onAction} haptic="none">
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </AnimatedPressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  tiles: { paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  tile: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    gap: 6,
  },
  tileIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  tileKicker: { fontFamily: "DMSans_700Bold", fontSize: 10, color: Colors.frost, letterSpacing: 0.7 },
  tileTitle: { fontFamily: "Outfit_700Bold", fontSize: 22, color: Colors.snow },
  tileSub: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost },
  actions: { flexDirection: "row", paddingHorizontal: 20, gap: 10, marginTop: 14 },
  actionPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    backgroundColor: Colors.glass,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  actionLabel: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  cartBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: Colors.auroraGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  cartBadgeText: { fontFamily: "DMSans_700Bold", fontSize: 11, color: Colors.midnight },
  sectionHead: {
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  sectionTitle: { fontFamily: "Outfit_700Bold", fontSize: 18, color: Colors.snow },
  sectionAction: { fontFamily: "DMSans_600SemiBold", color: Colors.auroraGreen, fontSize: 13 },
  hList: { paddingHorizontal: 20, gap: 12 },
  empty: { marginHorizontal: 20, padding: 18 },
  emptyText: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 13 },
});
