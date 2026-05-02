import { Image, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { formatCents, ShopProduct, STORE_CATEGORIES } from "@/lib/shop";

interface Props {
  product: ShopProduct;
  onPress?: () => void;
  variant?: "wide" | "compact";
  style?: ViewStyle;
}

export function ProductCard({ product, onPress, variant = "compact", style }: Props) {
  const cat = STORE_CATEGORIES.find((c) => c.slug === product.storeCategory);
  const accent = product.accentColor || cat?.color || Colors.brand;
  const isWide = variant === "wide";
  const showRent = product.saleType !== "buy" && product.pricePerDay != null;
  const showBuy = product.saleType !== "rent" && product.price != null;

  return (
    <AnimatedPressable
      onPress={onPress}
      style={[styles.card, isWide && styles.wideCard, style]}
      testID={`product-card-${product.id}`}
    >
      <View style={[styles.cover, isWide && styles.wideCover]}>
        {product.coverUrl ? (
          <Image source={{ uri: product.coverUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        ) : (
          <View style={[StyleSheet.absoluteFillObject, { backgroundColor: accent + "30" }]} />
        )}
        <View style={[styles.pill, { borderColor: accent }]}>
          <Ionicons name={(cat?.icon ?? "cube-outline") as any} size={10} color={accent} />
          <Text style={[styles.pillText, { color: accent }]}>{cat?.label.toUpperCase() ?? "GEAR"}</Text>
        </View>
        {product.isFeatured && (
          <View style={styles.featuredBadge}>
            <Ionicons name="star" size={10} color={Colors.midnight} />
            <Text style={styles.featuredText}>Featured</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
        {product.brand && <Text style={styles.brand} numberOfLines={1}>{product.brand}</Text>}
        <View style={styles.priceRow}>
          {showRent && (
            <View style={styles.priceBlock}>
              <Text style={[styles.price, { color: accent }]}>{formatCents(product.pricePerDay)}</Text>
              <Text style={styles.priceUnit}>/ day</Text>
            </View>
          )}
          {showBuy && (
            <View style={styles.priceBlock}>
              <Text style={styles.price}>{formatCents(product.price)}</Text>
              <Text style={styles.priceUnit}>buy</Text>
            </View>
          )}
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 180,
    borderRadius: 18,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: "hidden",
  },
  wideCard: { width: "100%" },
  cover: { height: 130, backgroundColor: Colors.arcticNight, position: "relative" },
  wideCover: { height: 160 },
  pill: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: "rgba(11,17,32,0.7)",
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  pillText: { fontFamily: "DMSans_700Bold", fontSize: 9, letterSpacing: 0.5 },
  featuredBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: Colors.gold,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  featuredText: { fontFamily: "DMSans_700Bold", fontSize: 9, color: Colors.midnight },
  body: { padding: 12, gap: 4 },
  title: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  brand: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 12, marginTop: 6, flexWrap: "wrap" },
  priceBlock: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  price: { fontFamily: "Outfit_700Bold", fontSize: 15, color: Colors.snow },
  priceUnit: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
});
