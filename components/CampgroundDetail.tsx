import { View, Text, StyleSheet, Pressable, Linking } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import type { Campground, AmenityKey, AvailabilityStatus } from "@/lib/parks-data";
import { AMENITY_LIST, getParkTypeLabel, calculateMatchScore } from "@/lib/parks-data";
import type { TravelStyle } from "@/lib/types";

interface Props {
  campground: Campground;
  travelStyle: TravelStyle | null;
  onClose: () => void;
}

export function CampgroundDetail({ campground, travelStyle, onClose }: Props) {
  const matchScore = calculateMatchScore(campground, travelStyle);
  const availColors: Record<AvailabilityStatus, string> = {
    available: Colors.auroraGreen,
    limited: Colors.gold,
    full: Colors.danger,
    seasonal: Colors.frost,
  };

  return (
    <Animated.View entering={FadeIn.duration(300)} style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onClose} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={20} color={Colors.snow} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.name}>{campground.name}</Text>
          <Text style={styles.location}>{campground.location}</Text>
        </View>
      </View>

      <GlassCard style={styles.overviewCard}>
        <LinearGradient
          colors={[Colors.auroraGreen + "08", "transparent"]}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.description}>{campground.description}</Text>

        <View style={styles.statsGrid}>
          {[
            { label: "Sites", value: String(campground.sites), icon: "grid-outline" },
            { label: "Price", value: `$${campground.pricePerNight}`, icon: "pricetag-outline" },
            { label: "Max RV", value: campground.rvMaxLength > 0 ? `${campground.rvMaxLength}ft` : "Tent", icon: "car-outline" },
            { label: "Rating", value: String(campground.rating), icon: "star-outline" },
            { label: "Elevation", value: `${campground.elevation}ft`, icon: "trending-up-outline" },
            { label: "Season", value: campground.seasonOpen.split(" ")[0], icon: "calendar-outline" },
          ].map((stat) => (
            <View key={stat.label} style={styles.statItem}>
              <Ionicons name={stat.icon as any} size={14} color={Colors.auroraGreen} />
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </GlassCard>

      <View style={styles.availSection}>
        <View style={styles.availHeader}>
          <View style={[styles.availDot, { backgroundColor: availColors[campground.availability] }]} />
          <Text style={[styles.availLabel, { color: availColors[campground.availability] }]}>
            {campground.availability === "available" ? `${campground.availableSites} sites available` :
             campground.availability === "limited" ? `Only ${campground.availableSites} sites left` :
             campground.availability === "full" ? "Currently full" : "Seasonal"}
          </Text>
        </View>
        {campground.reservable && (
          <Pressable
            onPress={() => Linking.openURL(campground.reservationUrl)}
            style={styles.reserveBtn}
          >
            <Ionicons name="open-outline" size={14} color={Colors.midnight} />
            <Text style={styles.reserveBtnText}>Reserve</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.sectionTitle}>Amenities</Text>
      <GlassCard style={styles.amenitiesCard}>
        <View style={styles.amenitiesGrid}>
          {campground.amenities.map((key) => {
            const amenity = AMENITY_LIST.find((a) => a.key === key);
            if (!amenity) return null;
            return (
              <View key={key} style={styles.amenityItem}>
                <View style={styles.amenityIconWrap}>
                  <Ionicons name={amenity.icon as any} size={18} color={Colors.auroraGreen} />
                </View>
                <Text style={styles.amenityName}>{amenity.label}</Text>
              </View>
            );
          })}
        </View>
      </GlassCard>

      {matchScore > 0 && (
        <>
          <Text style={styles.sectionTitle}>Match Score</Text>
          <GlassCard style={styles.matchCard}>
            <View style={styles.matchHeader}>
              <Ionicons name="sparkles-outline" size={20} color={matchScore >= 70 ? Colors.auroraGreen : Colors.gold} />
              <Text style={[styles.matchScore, { color: matchScore >= 70 ? Colors.auroraGreen : Colors.gold }]}>
                {matchScore}% Match
              </Text>
            </View>
            <View style={styles.matchBarTrack}>
              <View style={[styles.matchBarFill, { width: `${matchScore}%` as any, backgroundColor: matchScore >= 70 ? Colors.auroraGreen : Colors.gold }]} />
            </View>
            <Text style={styles.matchDesc}>
              Based on your "{travelStyle}" travel style
            </Text>
          </GlassCard>
        </>
      )}

      {campground.highlights.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Highlights</Text>
          <GlassCard style={styles.highlightsCard}>
            {campground.highlights.map((h, i) => (
              <View key={h} style={[styles.highlightRow, i < campground.highlights.length - 1 && styles.highlightBorder]}>
                <Ionicons name="star-outline" size={12} color={Colors.auroraGreen} />
                <Text style={styles.highlightText}>{h}</Text>
              </View>
            ))}
          </GlassCard>
        </>
      )}

      <Text style={styles.sectionTitle}>Reviews ({campground.reviewCount})</Text>
      {campground.reviews.map((review, i) => (
        <Animated.View key={review.author} entering={FadeInDown.delay(i * 80).duration(300)}>
          <GlassCard style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <View style={styles.reviewAvatar}>
                <Text style={styles.reviewAvatarText}>{review.author[0]}</Text>
              </View>
              <View style={styles.reviewHeaderText}>
                <Text style={styles.reviewAuthor}>{review.author}</Text>
                <Text style={styles.reviewDate}>{review.date}</Text>
              </View>
              <View style={styles.reviewStars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name={star <= review.rating ? "star" : "star-outline"}
                    size={10}
                    color={Colors.gold}
                  />
                ))}
              </View>
            </View>
            <Text style={styles.reviewText}>{review.text}</Text>
          </GlassCard>
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: "Outfit_700Bold",
    fontSize: 20,
    color: Colors.snow,
  },
  location: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  overviewCard: {
    padding: 16,
    gap: 14,
    overflow: "hidden",
  },
  description: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: Colors.frost,
    lineHeight: 20,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  statItem: {
    width: "30%" as any,
    alignItems: "center",
    gap: 3,
    paddingVertical: 8,
    backgroundColor: Colors.glass,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  statValue: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.snow,
  },
  statLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
  },
  availSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  availHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  availDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  availLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
  },
  reserveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.auroraGreen,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  reserveBtnText: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.midnight,
  },
  sectionTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
    marginTop: 4,
  },
  amenitiesCard: {
    padding: 14,
  },
  amenitiesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  amenityItem: {
    alignItems: "center",
    gap: 4,
    width: "22%" as any,
  },
  amenityIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.auroraGreen + "12",
    justifyContent: "center",
    alignItems: "center",
  },
  amenityName: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
    textAlign: "center",
  },
  matchCard: {
    padding: 14,
    gap: 8,
  },
  matchHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  matchScore: {
    fontFamily: "Outfit_700Bold",
    fontSize: 18,
  },
  matchBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.glacier,
    overflow: "hidden",
  },
  matchBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  matchDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  highlightsCard: {
    padding: 12,
    gap: 0,
  },
  highlightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
  },
  highlightBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.glassBorder,
  },
  highlightText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.snow,
  },
  reviewCard: {
    padding: 12,
    gap: 8,
    marginBottom: 8,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reviewAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.auroraPurple + "25",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewAvatarText: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 12,
    color: Colors.auroraPurple,
  },
  reviewHeaderText: {
    flex: 1,
    gap: 1,
  },
  reviewAuthor: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.snow,
  },
  reviewDate: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  reviewStars: {
    flexDirection: "row",
    gap: 1,
  },
  reviewText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    lineHeight: 18,
  },
});
