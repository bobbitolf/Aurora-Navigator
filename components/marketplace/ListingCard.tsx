import { Image, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { categoryAccent, formatCents, MarketplaceListing } from "@/lib/marketplace";

interface ListingCardProps {
  listing: MarketplaceListing;
  onPress?: () => void;
  variant?: "wide" | "compact" | "feature";
  style?: ViewStyle;
}

export function ListingCard({ listing, onPress, variant = "compact", style }: ListingCardProps) {
  const accent = listing.accentColor || categoryAccent(listing.categorySlug);
  const cover = listing.coverUrl;
  const rating = listing.rating != null ? Number(listing.rating).toFixed(1) : null;
  const isFeature = variant === "feature";
  const isWide = variant === "wide";

  return (
    <AnimatedPressable
      onPress={onPress}
      style={[
        styles.card,
        isFeature && styles.featureCard,
        isWide && styles.wideCard,
        style,
      ]}
      testID={`listing-card-${variant}-${listing.id}`}
    >
      <View style={[styles.cover, isFeature && styles.featureCover, isWide && styles.wideCover]}>
        {cover ? (
          <Image source={{ uri: cover }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        ) : (
          <View style={[StyleSheet.absoluteFillObject, { backgroundColor: accent + "40" }]} />
        )}
        <View style={[styles.categoryPill, { borderColor: accent }]}>
          <Text style={[styles.categoryPillText, { color: accent }]}>
            {(listing.categoryName || listing.categorySlug || "Vehicle").toUpperCase()}
          </Text>
        </View>
        {listing.isFeatured && (
          <View style={styles.featuredBadge}>
            <Ionicons name="star" size={10} color={Colors.midnight} />
            <Text style={styles.featuredBadgeText}>Featured</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={styles.title} numberOfLines={1}>
            {listing.title}
          </Text>
          {rating ? (
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={12} color={Colors.gold} />
              <Text style={styles.ratingText}>{rating}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.subtitle} numberOfLines={1}>
          {listing.pickupCity || listing.stateName || listing.stateCode}
          {listing.vendorName ? ` · ${listing.vendorName}` : ""}
        </Text>
        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: accent }]}>
            {formatCents(listing.pricePerDay)}
            <Text style={styles.priceUnit}> / day</Text>
          </Text>
          {listing.reviewCount > 0 && (
            <Text style={styles.reviewCount}>{listing.reviewCount} reviews</Text>
          )}
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 240,
    borderRadius: 18,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: "hidden",
  },
  wideCard: { width: "100%" },
  featureCard: { width: 280 },
  cover: { height: 130, backgroundColor: Colors.arcticNight, position: "relative" },
  wideCover: { height: 170 },
  featureCover: { height: 170 },
  categoryPill: {
    position: "absolute",
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: "rgba(11,17,32,0.7)",
    borderWidth: 1,
  },
  categoryPillText: { fontFamily: "DMSans_700Bold", fontSize: 9, letterSpacing: 0.5 },
  featuredBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: Colors.gold,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  featuredBadgeText: { fontFamily: "DMSans_700Bold", fontSize: 9, color: Colors.midnight },
  body: { padding: 12, gap: 4 },
  title: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.snow, flex: 1, marginRight: 8 },
  subtitle: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 6 },
  price: { fontFamily: "Outfit_700Bold", fontSize: 16 },
  priceUnit: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingText: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.snow },
  reviewCount: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
});
