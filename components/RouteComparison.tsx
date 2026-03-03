import { View, Text, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import type { AlaskaRoute } from "@/lib/routes-data";

interface Props {
  routeA: AlaskaRoute;
  routeB: AlaskaRoute;
}

export function RouteComparison({ routeA, routeB }: Props) {
  const rows: { label: string; icon: string; a: string; b: string }[] = [
    { label: "Distance", icon: "speedometer-outline", a: `${routeA.distance} mi`, b: `${routeB.distance} mi` },
    { label: "Drive Time", icon: "time-outline", a: routeA.driveTime, b: routeB.driveTime },
    { label: "RV Difficulty", icon: "shield-checkmark-outline", a: routeA.rvDifficultyLabel, b: routeB.rvDifficultyLabel },
    { label: "Gas Stops", icon: "car-outline", a: `${routeA.gasStations.length} stations`, b: `${routeB.gasStations.length} stations` },
    { label: "Points of Interest", icon: "location-outline", a: `${routeA.pois.length} spots`, b: `${routeB.pois.length} spots` },
    { label: "Scenic Byway", icon: "ribbon-outline", a: routeA.scenicByway ? "Yes" : "No", b: routeB.scenicByway ? "Yes" : "No" },
    { label: "Best Months", icon: "calendar-outline", a: routeA.bestMonths, b: routeB.bestMonths },
    { label: "Segments", icon: "git-branch-outline", a: `${routeA.segments.length}`, b: `${routeB.segments.length}` },
  ];

  return (
    <GlassCard style={styles.container}>
      <Text style={styles.title}>Route Comparison</Text>

      <View style={styles.headerRow}>
        <View style={styles.labelCol} />
        <View style={[styles.routeHeader, { borderColor: routeA.color + "40" }]}>
          <View style={[styles.routeDot, { backgroundColor: routeA.color }]} />
          <Text style={[styles.routeHeaderText, { color: routeA.color }]} numberOfLines={1}>{routeA.name}</Text>
        </View>
        <View style={[styles.routeHeader, { borderColor: routeB.color + "40" }]}>
          <View style={[styles.routeDot, { backgroundColor: routeB.color }]} />
          <Text style={[styles.routeHeaderText, { color: routeB.color }]} numberOfLines={1}>{routeB.name}</Text>
        </View>
      </View>

      {rows.map((row, i) => (
        <Animated.View
          key={row.label}
          entering={FadeInDown.delay(i * 50).duration(300)}
          style={[styles.dataRow, i % 2 === 0 && styles.dataRowAlt]}
        >
          <View style={styles.labelCol}>
            <Ionicons name={row.icon as any} size={12} color={Colors.frost} />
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
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 14,
    gap: 10,
  },
  title: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  headerRow: {
    flexDirection: "row",
    gap: 6,
  },
  labelCol: {
    flex: 1.2,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  routeHeader: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: Colors.glass,
  },
  routeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  routeHeaderText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    flex: 1,
  },
  dataRow: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.glassBorder,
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
});
