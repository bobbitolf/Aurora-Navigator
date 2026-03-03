import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import type { Campground } from "@/lib/parks-data";
import { AMENITY_LIST, calculateMatchScore } from "@/lib/parks-data";
import type { TravelStyle } from "@/lib/types";

interface Props {
  campA: Campground;
  campB: Campground;
  travelStyle: TravelStyle | null;
}

export function CampgroundComparison({ campA, campB, travelStyle }: Props) {
  const scoreA = calculateMatchScore(campA, travelStyle);
  const scoreB = calculateMatchScore(campB, travelStyle);

  const allAmenityKeys = Array.from(new Set([...campA.amenities, ...campB.amenities]));
  const amenityRows = allAmenityKeys.map((key) => {
    const amenity = AMENITY_LIST.find((a) => a.key === key);
    return {
      label: amenity?.label || key,
      icon: amenity?.icon || "ellipse-outline",
      a: campA.amenities.includes(key),
      b: campB.amenities.includes(key),
    };
  });

  const statRows = [
    { label: "Price/Night", a: `$${campA.pricePerNight}`, b: `$${campB.pricePerNight}` },
    { label: "Sites", a: String(campA.sites), b: String(campB.sites) },
    { label: "Max RV Length", a: campA.rvMaxLength > 0 ? `${campA.rvMaxLength}ft` : "Tent", b: campB.rvMaxLength > 0 ? `${campB.rvMaxLength}ft` : "Tent" },
    { label: "Rating", a: `${campA.rating} ★`, b: `${campB.rating} ★` },
    { label: "Reviews", a: String(campA.reviewCount), b: String(campB.reviewCount) },
    { label: "Elevation", a: `${campA.elevation}ft`, b: `${campB.elevation}ft` },
    { label: "Season", a: `${campA.seasonOpen}–${campA.seasonClose}`, b: `${campB.seasonOpen}–${campB.seasonClose}` },
    { label: "Reservable", a: campA.reservable ? "Yes" : "No", b: campB.reservable ? "Yes" : "No" },
  ];

  if (travelStyle) {
    statRows.push({ label: "Match Score", a: `${scoreA}%`, b: `${scoreB}%` });
  }

  return (
    <GlassCard style={styles.container}>
      <Text style={styles.title}>Campground Comparison</Text>

      <View style={styles.headerRow}>
        <View style={styles.labelCol} />
        <View style={styles.nameCol}>
          <Text style={styles.campName} numberOfLines={2}>{campA.name}</Text>
        </View>
        <View style={styles.nameCol}>
          <Text style={styles.campName} numberOfLines={2}>{campB.name}</Text>
        </View>
      </View>

      {statRows.map((row, i) => (
        <Animated.View
          key={row.label}
          entering={FadeInDown.delay(i * 40).duration(250)}
          style={[styles.dataRow, i % 2 === 0 && styles.dataRowAlt]}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>{row.label}</Text>
          </View>
          <View style={styles.valueCol}>
            <Text style={styles.valueText}>{row.a}</Text>
          </View>
          <View style={styles.valueCol}>
            <Text style={styles.valueText}>{row.b}</Text>
          </View>
        </Animated.View>
      ))}

      <Text style={styles.amenityTitle}>Amenities</Text>
      {amenityRows.map((row, i) => (
        <View key={row.label} style={[styles.amenityRow, i % 2 === 0 && styles.dataRowAlt]}>
          <View style={styles.labelCol}>
            <Ionicons name={row.icon as any} size={11} color={Colors.frost} />
            <Text style={styles.amenityLabel}>{row.label}</Text>
          </View>
          <View style={styles.valueCol}>
            <Ionicons
              name={row.a ? "checkmark-circle" : "close-circle-outline"}
              size={16}
              color={row.a ? Colors.auroraGreen : Colors.frost + "40"}
            />
          </View>
          <View style={styles.valueCol}>
            <Ionicons
              name={row.b ? "checkmark-circle" : "close-circle-outline"}
              size={16}
              color={row.b ? Colors.auroraGreen : Colors.frost + "40"}
            />
          </View>
        </View>
      ))}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 14,
    gap: 8,
  },
  title: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  headerRow: {
    flexDirection: "row",
    gap: 6,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.glassBorder,
  },
  labelCol: {
    flex: 1.3,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  nameCol: {
    flex: 1,
    alignItems: "center",
  },
  campName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 11,
    color: Colors.auroraGreen,
    textAlign: "center",
  },
  dataRow: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 5,
  },
  dataRowAlt: {
    backgroundColor: Colors.glass,
    borderRadius: 6,
    paddingHorizontal: 4,
  },
  labelText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  valueCol: {
    flex: 1,
    alignItems: "center",
  },
  valueText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.snow,
    textAlign: "center",
  },
  amenityTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.snow,
    marginTop: 6,
  },
  amenityRow: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 4,
    alignItems: "center",
  },
  amenityLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
});
