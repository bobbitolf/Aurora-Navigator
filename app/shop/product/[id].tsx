import { useEffect, useState, useMemo } from "react";
import { Image, ScrollView, StyleSheet, Text, View, Alert } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlassCard } from "@/components/GlassCard";
import { useCart } from "@/contexts/CartContext";
import { formatCents, ShopProduct, STORE_CATEGORIES } from "@/lib/shop";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addEquipment } = useCart();
  const productQ = useQuery<{ product: ShopProduct }>({ queryKey: [`/api/shop/products/${id}`] });
  const product = productQ.data?.product;

  const supportsRent = product?.saleType !== "buy" && product?.pricePerDay != null;
  const supportsBuy = product?.saleType !== "rent" && product?.price != null;
  const [mode, setMode] = useState<"rent" | "buy" | null>(null);
  const [days, setDays] = useState<number>(3);
  const [qty, setQty] = useState<number>(1);

  // Sync mode once product loads; honor existing user choice if still valid.
  useEffect(() => {
    if (!product) return;
    if (mode === "rent" && supportsRent) return;
    if (mode === "buy" && supportsBuy) return;
    setMode(supportsRent ? "rent" : supportsBuy ? "buy" : null);
  }, [product, supportsRent, supportsBuy, mode]);

  const cat = STORE_CATEGORIES.find((c) => c.slug === product?.storeCategory);
  const accent = product?.accentColor || cat?.color || Colors.brand;

  const effectiveMode: "rent" | "buy" | null =
    mode ?? (supportsRent ? "rent" : supportsBuy ? "buy" : null);

  const unitPrice = useMemo(() => {
    if (!product || !effectiveMode) return 0;
    if (effectiveMode === "rent") return (product.pricePerDay ?? 0) * days;
    return product.price ?? 0;
  }, [product, effectiveMode, days]);

  function onAdd() {
    if (!product || !effectiveMode) return;
    addEquipment({
      productId: product.id,
      title: product.title,
      imageUrl: product.coverUrl,
      unitPrice,
      quantity: qty,
      saleType: effectiveMode,
      rentalDays: effectiveMode === "rent" ? days : undefined,
    });
    Alert.alert("Added to cart", `${qty} × ${product.title} (${effectiveMode})`, [
      { text: "Keep shopping" },
      { text: "Go to cart", onPress: () => router.push("/shop/cart") },
    ]);
  }

  if (!product) {
    return (
      <View style={[styles.container, { padding: 20 }]}>
        <Stack.Screen options={{ title: "Product" }} />
        <Text style={styles.empty}>{productQ.isLoading ? "Loading…" : "Product not found."}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: product.title }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <View style={styles.cover}>
          {product.coverUrl ? (
            <Image source={{ uri: product.coverUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          ) : (
            <View style={[StyleSheet.absoluteFillObject, { backgroundColor: accent + "30" }]} />
          )}
          <View style={[styles.badge, { borderColor: accent }]}>
            <Ionicons name={(cat?.icon ?? "cube-outline") as any} size={12} color={accent} />
            <Text style={[styles.badgeText, { color: accent }]}>{cat?.label.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.brand}>{product.brand}</Text>
          <Text style={styles.title}>{product.title}</Text>
          {product.description && <Text style={styles.desc}>{product.description}</Text>}

          {/* Mode toggle */}
          {(supportsRent && supportsBuy) && (
            <View style={styles.modeRow}>
              <ModeChip label={`Rent · ${formatCents(product.pricePerDay)}/day`} active={effectiveMode === "rent"} onPress={() => setMode("rent")} accent={accent} />
              <ModeChip label={`Buy · ${formatCents(product.price)}`} active={effectiveMode === "buy"} onPress={() => setMode("buy")} accent={accent} />
            </View>
          )}

          {/* Rent days */}
          {effectiveMode === "rent" && (
            <GlassCard style={styles.section}>
              <Text style={styles.label}>Rental days</Text>
              <View style={styles.stepper}>
                <Stepper
                  value={days}
                  onChange={(v) => setDays(Math.max(1, Math.min(30, v)))}
                />
                <Text style={styles.stepperHint}>Total {formatCents((product.pricePerDay ?? 0) * days)}</Text>
              </View>
            </GlassCard>
          )}

          {/* Specs */}
          {product.specs && product.specs.length > 0 && (
            <GlassCard style={styles.section}>
              <Text style={styles.label}>Specs</Text>
              <View style={styles.specs}>
                {product.specs.map((s, i) => (
                  <View key={i} style={styles.specPill}>
                    {s.icon && <Ionicons name={s.icon as any} size={14} color={Colors.frost} />}
                    <Text style={styles.specLabel}>{s.label}</Text>
                    <Text style={styles.specValue}>{s.value}</Text>
                  </View>
                ))}
              </View>
            </GlassCard>
          )}

          {/* Qty + add to cart */}
          <GlassCard style={styles.section}>
            <Text style={styles.label}>Quantity</Text>
            <Stepper value={qty} onChange={(v) => setQty(Math.max(1, Math.min(10, v)))} />
          </GlassCard>
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <View style={styles.cta}>
        <View>
          <Text style={styles.ctaPrice}>{formatCents(unitPrice * qty)}</Text>
          <Text style={styles.ctaSub}>
            {effectiveMode === "rent" ? `${days} day${days === 1 ? "" : "s"} × ${qty}` : `${qty} unit${qty === 1 ? "" : "s"}`}
          </Text>
        </View>
        <AnimatedPressable
          onPress={onAdd}
          style={[styles.ctaButton, { backgroundColor: accent }]}
          testID="product-add-to-cart"
        >
          <Ionicons name="bag-add-outline" size={18} color={Colors.midnight} />
          <Text style={styles.ctaLabel}>Add to cart</Text>
        </AnimatedPressable>
      </View>
    </View>
  );
}

function ModeChip({ label, active, onPress, accent }: { label: string; active: boolean; onPress: () => void; accent: string }) {
  return (
    <AnimatedPressable
      onPress={onPress}
      style={[styles.modeChip, active && { backgroundColor: accent + "22", borderColor: accent }]}
    >
      <Text style={[styles.modeChipLabel, active && { color: accent }]}>{label}</Text>
    </AnimatedPressable>
  );
}

function Stepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={styles.stepperRow}>
      <AnimatedPressable onPress={() => onChange(value - 1)} style={styles.stepperBtn}>
        <Ionicons name="remove" size={18} color={Colors.snow} />
      </AnimatedPressable>
      <Text style={styles.stepperValue}>{value}</Text>
      <AnimatedPressable onPress={() => onChange(value + 1)} style={styles.stepperBtn}>
        <Ionicons name="add" size={18} color={Colors.snow} />
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  cover: { height: 280, backgroundColor: Colors.arcticNight, position: "relative" },
  badge: {
    position: "absolute",
    bottom: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "rgba(11,17,32,0.7)",
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  badgeText: { fontFamily: "DMSans_700Bold", fontSize: 10, letterSpacing: 0.5 },
  body: { padding: 20, gap: 12 },
  brand: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.frost },
  title: { fontFamily: "Outfit_700Bold", fontSize: 24, color: Colors.snow },
  desc: { fontFamily: "DMSans_400Regular", fontSize: 14, color: Colors.ice, lineHeight: 20 },
  modeRow: { flexDirection: "row", gap: 8, marginTop: 6 },
  modeChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  modeChipLabel: { fontFamily: "DMSans_600SemiBold", fontSize: 13, color: Colors.frost },
  section: { padding: 14, gap: 10 },
  label: { fontFamily: "DMSans_700Bold", fontSize: 11, color: Colors.frost, letterSpacing: 0.6 },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  stepperHint: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 13 },
  stepperRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.glassLight,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  stepperValue: { fontFamily: "Outfit_700Bold", fontSize: 18, color: Colors.snow, minWidth: 30, textAlign: "center" },
  specs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  specPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.glassLight,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  specLabel: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  specValue: { fontFamily: "DMSans_700Bold", fontSize: 11, color: Colors.snow },
  cta: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 26,
    backgroundColor: Colors.midnight,
    borderTopWidth: 1,
    borderTopColor: Colors.glassBorder,
  },
  ctaPrice: { fontFamily: "Outfit_700Bold", fontSize: 22, color: Colors.snow },
  ctaSub: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  ctaLabel: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.midnight },
  empty: { fontFamily: "DMSans_400Regular", color: Colors.frost },
});
