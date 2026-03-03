import { View, Text, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import type { Campground, AmenityKey, AvailabilityStatus } from "@/lib/parks-data";
import { AMENITY_LIST, getParkTypeLabel, calculateMatchScore } from "@/lib/parks-data";
import type { TravelStyle } from "@/lib/types";

interface Props {
  campground: Campground;
  travelStyle: TravelStyle | null;
  onPress?: () => void;
  index?: number;
}

function AvailabilityDot({ status, count }: { status: AvailabilityStatus; count: number }) {
  const dotColors: Record<AvailabilityStatus, string> = {
    available: Colors.auroraGreen,
    limited: Colors.gold,
    full: Colors.danger,
    seasonal: Colors.frost,
  };
  const labels: Record<AvailabilityStatus, string> = {
    available: `${count} available`,
    limited: `${count} left`,
    full: "Full",
    seasonal: "Seasonal",
  };

  return (
    <View style={styles.availRow}>
      <View style={[styles.availDot, { backgroundColor: dotColors[status] }]} />
      <Text style={[styles.availText, { color: dotColors[status] }]}>{labels[status]}</Text>
    </View>
  );
}

function AmenityGrid({ amenities }: { amenities: AmenityKey[] }) {
  const displayAmenities = amenities.slice(0, 6);
  const remaining = amenities.length - 6;

  return (
    <View style={styles.amenityGrid}>
      {displayAmenities.map((key) => {
        const amenity = AMENITY_LIST.find((a) => a.key === key);
        if (!amenity) return null;
        return (
          <View key={key} style={styles.amenityChip}>
            <Ionicons name={amenity.icon as any} size={11} color={Colors.auroraGreen} />
            <Text style={styles.amenityLabel}>{amenity.label}</Text>
          </View>
        );
      })}
      {remaining > 0 && (
        <View style={styles.amenityChip}>
          <Text style={styles.amenityLabel}>+{remaining} more</Text>
        </View>
      )}
    </View>
  );
}

function MatchBadge({ score }: { score: number }) {
  if (score === 0) return null;
  const color = score >= 70 ? Colors.auroraGreen : score >= 40 ? Colors.gold : Colors.frost;
  const label = score >= 70 ? "Great Match" : score >= 40 ? "Good Match" : "Match";

  return (
    <View style={[styles.matchBadge, { borderColor: color + "40" }]}>
      <Ionicons name="sparkles-outline" size={10} color={color} />
      <Text style={[styles.matchText, { color }]}>{score}%</Text>
      <Text style={[styles.matchLabel, { color }]}>{label}</Text>
    </View>
  );
}

function StarRating({ rating, count }: { rating: number; count: number }) {
  return (
    <View style={styles.ratingRow}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Ionicons
          key={star}
          name={star <= Math.round(rating) ? "star" : "star-outline"}
          size={12}
          color={Colors.gold}
        />
      ))}
      <Text style={styles.ratingText}>{rating}</Text>
      <Text style={styles.reviewCount}>({count})</Text>
    </View>
  );
}

export function CampgroundCard({ campground, travelStyle, onPress, index = 0 }: Props) {
  const matchScore = calculateMatchScore(campground, travelStyle);

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(400)}>
      <Pressable onPress={onPress}>
        <GlassCard style={styles.card}>
          <View style={styles.cardTop}>
            <View style={styles.cardTopLeft}>
              <Text style={styles.name}>{campground.name}</Text>
              <Text style={styles.location}>{campground.location}</Text>
              <StarRating rating={campground.rating} count={campground.reviewCount} />
            </View>
            <View style={styles.cardTopRight}>
              <Text style={styles.price}>${campground.pricePerNight}</Text>
              <Text style={styles.priceUnit}>/night</Text>
              <AvailabilityDot status={campground.availability} count={campground.availableSites} />
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Ionicons name="resize-outline" size={10} color={Colors.frost} />
              <Text style={styles.metaText}>{campground.sites} sites</Text>
            </View>
            {campground.rvMaxLength > 0 && (
              <View style={styles.metaChip}>
                <Ionicons name="car-outline" size={10} color={Colors.frost} />
                <Text style={styles.metaText}>RV ≤{campground.rvMaxLength}ft</Text>
              </View>
            )}
            <View style={styles.metaChip}>
              <Ionicons name="calendar-outline" size={10} color={Colors.frost} />
              <Text style={styles.metaText}>{campground.seasonOpen} – {campground.seasonClose}</Text>
            </View>
            <View style={[styles.typeBadge, { backgroundColor: Colors.glass }]}>
              <Text style={styles.typeText}>{getParkTypeLabel(campground.parkType)}</Text>
            </View>
          </View>

          <AmenityGrid amenities={campground.amenities} />

          {matchScore > 0 && <MatchBadge score={matchScore} />}
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    gap: 10,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cardTopLeft: {
    flex: 1,
    gap: 3,
  },
  cardTopRight: {
    alignItems: "flex-end",
    gap: 3,
  },
  name: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  location: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  price: {
    fontFamily: "Outfit_700Bold",
    fontSize: 20,
    color: Colors.auroraGreen,
  },
  priceUnit: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
    marginTop: -2,
  },
  availRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  availDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  availText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginTop: 2,
  },
  ratingText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.snow,
    marginLeft: 4,
  },
  reviewCount: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.glass,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  metaText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  typeBadge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  typeText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 9,
    color: Colors.auroraBlue,
  },
  amenityGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  amenityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.auroraGreen + "10",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.auroraGreen + "15",
  },
  amenityLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.auroraGreen,
  },
  matchBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: Colors.glass,
  },
  matchText: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 12,
  },
  matchLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
  },
});
