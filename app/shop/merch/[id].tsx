import { useState, useMemo, useEffect } from "react";
import { Image, ScrollView, StyleSheet, Text, View, Alert } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlassCard } from "@/components/GlassCard";
import { useCart } from "@/contexts/CartContext";
import { MerchDesign, MerchVariant, MERCH_TYPE_LABELS, formatCents } from "@/lib/shop";

export default function MerchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addMerch } = useCart();
  const q = useQuery<{ design: MerchDesign; variants: MerchVariant[] }>({
    queryKey: [`/api/shop/merch/designs/${id}`],
  });

  const variants = q.data?.variants ?? [];
  const design = q.data?.design;
  const accent = design?.stateAccentColor || Colors.auroraGreen;

  const [variantId, setVariantId] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  // Pick first variant once data lands
  useEffect(() => {
    if (variants.length && !variantId) {
      const first = variants[0];
      setVariantId(first.id);
      setSize(first.sizes?.[0] ?? null);
    }
  }, [variants, variantId]);

  const variant = useMemo(() => variants.find((v) => v.id === variantId) ?? null, [variantId, variants]);

  // Reset size when switching variants
  useEffect(() => {
    if (variant && (!size || !variant.sizes?.includes(size))) {
      setSize(variant.sizes?.[0] ?? null);
    }
  }, [variant?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function onAdd() {
    if (!design || !variant || !size) return;
    addMerch({
      merchProductId: variant.id,
      designId: design.id,
      title: `${design.title} — ${MERCH_TYPE_LABELS[variant.productType].label}`,
      imageUrl: variant.mockupUrl ?? design.imageUrl,
      unitPrice: variant.price,
      quantity: qty,
      size,
      color: variant.color,
    });
    Alert.alert("Added to cart", `${qty} × ${design.title} (${size})`, [
      { text: "Keep shopping" },
      { text: "Go to cart", onPress: () => router.push("/shop/cart") },
    ]);
  }

  if (!design) {
    return (
      <View style={[styles.container, { padding: 20 }]}>
        <Stack.Screen options={{ title: "Design" }} />
        <Text style={styles.empty}>{q.isLoading ? "Loading…" : "Design not found."}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: design.title }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <View style={styles.cover}>
          <Image source={{ uri: variant?.mockupUrl ?? design.imageUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          <View style={[styles.badge, { borderColor: accent }]}>
            <Text style={[styles.badgeText, { color: accent }]}>{(design.stateCode ?? "PICKRV").toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.kicker}>{design.theme.toUpperCase()}</Text>
          <Text style={styles.title}>{design.title}</Text>
          {design.description && <Text style={styles.desc}>{design.description}</Text>}

          {/* Variants */}
          <GlassCard style={styles.section}>
            <Text style={styles.label}>Product</Text>
            <View style={styles.variantsRow}>
              {variants.map((v) => {
                const m = MERCH_TYPE_LABELS[v.productType];
                const active = v.id === variantId;
                return (
                  <AnimatedPressable
                    key={v.id}
                    onPress={() => setVariantId(v.id)}
                    style={[styles.variantChip, active && { backgroundColor: accent + "22", borderColor: accent }]}
                  >
                    <Ionicons name={m.icon} size={14} color={active ? accent : Colors.frost} />
                    <Text style={[styles.variantLabel, active && { color: accent }]}>{m.label}</Text>
                    <Text style={[styles.variantPrice, active && { color: accent }]}>{formatCents(v.price)}</Text>
                  </AnimatedPressable>
                );
              })}
            </View>
          </GlassCard>

          {/* Sizes */}
          {variant?.sizes && variant.sizes.length > 0 && (
            <GlassCard style={styles.section}>
              <Text style={styles.label}>Size</Text>
              <View style={styles.sizes}>
                {variant.sizes.map((s) => {
                  const active = size === s;
                  return (
                    <AnimatedPressable
                      key={s}
                      onPress={() => setSize(s)}
                      style={[styles.sizeChip, active && { backgroundColor: accent + "22", borderColor: accent }]}
                    >
                      <Text style={[styles.sizeLabel, active && { color: accent }]}>{s}</Text>
                    </AnimatedPressable>
                  );
                })}
              </View>
            </GlassCard>
          )}

          <GlassCard style={styles.section}>
            <Text style={styles.label}>Quantity</Text>
            <View style={styles.stepperRow}>
              <AnimatedPressable onPress={() => setQty((q) => Math.max(1, q - 1))} style={styles.stepperBtn}>
                <Ionicons name="remove" size={18} color={Colors.snow} />
              </AnimatedPressable>
              <Text style={styles.stepperValue}>{qty}</Text>
              <AnimatedPressable onPress={() => setQty((q) => Math.min(10, q + 1))} style={styles.stepperBtn}>
                <Ionicons name="add" size={18} color={Colors.snow} />
              </AnimatedPressable>
            </View>
          </GlassCard>
        </View>
      </ScrollView>

      <View style={styles.cta}>
        <View>
          <Text style={styles.ctaPrice}>{formatCents((variant?.price ?? 0) * qty)}</Text>
          <Text style={styles.ctaSub}>
            {variant ? MERCH_TYPE_LABELS[variant.productType].label : "—"}{size ? ` · ${size}` : ""}
          </Text>
        </View>
        <AnimatedPressable
          onPress={onAdd}
          style={[styles.ctaButton, { backgroundColor: accent, opacity: variant && size ? 1 : 0.5 }]}
          disabled={!variant || !size}
          testID="merch-add-to-cart"
        >
          <Ionicons name="bag-add-outline" size={18} color={Colors.midnight} />
          <Text style={styles.ctaLabel}>Add to cart</Text>
        </AnimatedPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  cover: { height: 320, backgroundColor: Colors.arcticNight, position: "relative" },
  badge: {
    position: "absolute",
    bottom: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "rgba(11,17,32,0.7)",
    borderWidth: 1,
  },
  badgeText: { fontFamily: "DMSans_700Bold", fontSize: 10, letterSpacing: 0.5 },
  body: { padding: 20, gap: 12 },
  kicker: { fontFamily: "DMSans_700Bold", fontSize: 11, color: Colors.frost, letterSpacing: 0.7 },
  title: { fontFamily: "Outfit_700Bold", fontSize: 24, color: Colors.snow },
  desc: { fontFamily: "DMSans_400Regular", fontSize: 14, color: Colors.ice, lineHeight: 20 },
  section: { padding: 14, gap: 10 },
  label: { fontFamily: "DMSans_700Bold", fontSize: 11, color: Colors.frost, letterSpacing: 0.6 },
  variantsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  variantChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.glassLight,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  variantLabel: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.snow },
  variantPrice: { fontFamily: "DMSans_700Bold", fontSize: 12, color: Colors.frost, marginLeft: 4 },
  sizes: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sizeChip: {
    minWidth: 50,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.glassLight,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  sizeLabel: { fontFamily: "DMSans_700Bold", fontSize: 12, color: Colors.snow },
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
