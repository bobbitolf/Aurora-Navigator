import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlassCard } from "@/components/GlassCard";
import { useCart, CartItem } from "@/contexts/CartContext";
import { formatCents } from "@/lib/shop";

export default function CartScreen() {
  const router = useRouter();
  const { items, subtotal, updateQuantity, removeItem, clear } = useCart();

  if (items.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="bag-handle-outline" size={48} color={Colors.frost} />
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <Text style={styles.emptySub}>Browse the equipment store or pick a state design.</Text>
        <View style={styles.emptyActions}>
          <AnimatedPressable onPress={() => router.push("/shop/equipment")} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnLabel}>Equipment</Text>
          </AnimatedPressable>
          <AnimatedPressable onPress={() => router.push("/shop/merch")} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnLabel}>State Merch</Text>
          </AnimatedPressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 200, gap: 12 }}>
        {items.map((it) => (
          <CartRow
            key={it.key}
            item={it}
            onChange={(n) => updateQuantity(it.key, n)}
            onRemove={() => removeItem(it.key)}
          />
        ))}
        <AnimatedPressable onPress={clear} style={styles.clearLink}>
          <Ionicons name="trash-outline" size={14} color={Colors.danger} />
          <Text style={styles.clearLabel}>Clear cart</Text>
        </AnimatedPressable>
      </ScrollView>

      <View style={styles.summary}>
        <View style={styles.row}>
          <Text style={styles.sumLabel}>Items</Text>
          <Text style={styles.sumValue}>{items.reduce((s, i) => s + i.quantity, 0)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.sumLabel}>Subtotal</Text>
          <Text style={styles.sumValue}>{formatCents(subtotal)}</Text>
        </View>
        <Text style={styles.note}>Shipping & taxes calculated at checkout.</Text>
        <AnimatedPressable
          onPress={() => router.push("/shop/checkout")}
          style={styles.checkoutBtn}
          testID="cart-checkout-btn"
        >
          <Ionicons name="card-outline" size={18} color={Colors.midnight} />
          <Text style={styles.checkoutLabel}>Checkout</Text>
        </AnimatedPressable>
      </View>
    </View>
  );
}

function CartRow({ item, onChange, onRemove }: { item: CartItem; onChange: (n: number) => void; onRemove: () => void }) {
  return (
    <GlassCard style={styles.itemCard}>
      <View style={styles.itemRow}>
        <View style={styles.thumb}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          ) : (
            <Ionicons name={item.itemType === "merch" ? "shirt-outline" : "cube-outline"} size={28} color={Colors.frost} />
          )}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
          {item.itemType === "merch" && (
            <Text style={styles.itemMeta}>{item.color} · {item.size}</Text>
          )}
          {item.itemType === "equipment" && (
            <Text style={styles.itemMeta}>
              {item.saleType === "rent" ? `Rent · ${item.rentalDays ?? 1} day${(item.rentalDays ?? 1) === 1 ? "" : "s"}` : "Buy"}
            </Text>
          )}
          <Text style={styles.itemPrice}>{formatCents(item.unitPrice)} each</Text>
        </View>
        <AnimatedPressable onPress={onRemove} style={styles.removeBtn}>
          <Ionicons name="close" size={16} color={Colors.frost} />
        </AnimatedPressable>
      </View>
      <View style={styles.itemFoot}>
        <View style={styles.stepperRow}>
          <AnimatedPressable onPress={() => onChange(item.quantity - 1)} style={styles.stepperBtn}>
            <Ionicons name="remove" size={16} color={Colors.snow} />
          </AnimatedPressable>
          <Text style={styles.stepperValue}>{item.quantity}</Text>
          <AnimatedPressable onPress={() => onChange(item.quantity + 1)} style={styles.stepperBtn}>
            <Ionicons name="add" size={16} color={Colors.snow} />
          </AnimatedPressable>
        </View>
        <Text style={styles.lineTotal}>{formatCents(item.unitPrice * item.quantity)}</Text>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  center: { alignItems: "center", justifyContent: "center", padding: 24, gap: 10 },
  emptyTitle: { fontFamily: "Outfit_700Bold", fontSize: 20, color: Colors.snow },
  emptySub: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost, textAlign: "center" },
  emptyActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  primaryBtn: { backgroundColor: Colors.auroraGreen, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 },
  primaryBtnLabel: { fontFamily: "Outfit_700Bold", color: Colors.midnight },
  secondaryBtn: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.glassBorder },
  secondaryBtnLabel: { fontFamily: "Outfit_700Bold", color: Colors.snow },
  itemCard: { padding: 12, gap: 10 },
  itemRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: Colors.arcticNight,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  itemTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  itemMeta: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  itemPrice: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.snow, marginTop: 2 },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.glassLight,
  },
  itemFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepperRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepperBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.glassLight,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  stepperValue: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.snow, minWidth: 24, textAlign: "center" },
  lineTotal: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.auroraGreen },
  clearLink: {
    flexDirection: "row",
    alignSelf: "center",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
  },
  clearLabel: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.danger },
  summary: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 26,
    backgroundColor: Colors.midnight,
    borderTopWidth: 1,
    borderTopColor: Colors.glassBorder,
    gap: 6,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  sumLabel: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 13 },
  sumValue: { fontFamily: "Outfit_700Bold", color: Colors.snow, fontSize: 16 },
  note: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, marginTop: 2 },
  checkoutBtn: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.auroraGreen,
  },
  checkoutLabel: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.midnight },
});
