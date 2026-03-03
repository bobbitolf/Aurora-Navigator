import { useState, useEffect } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeIn, useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import { ElevationProfile } from "@/components/ElevationProfile";
import Colors from "@/constants/colors";
import type { AlaskaRoute } from "@/lib/routes-data";
import { POI_ICONS } from "@/lib/routes-data";

interface Props {
  route: AlaskaRoute;
}

type TabKey = "overview" | "segments" | "gas" | "pois";

function DifficultySegment({ index, level, color }: { index: number; level: number; color: string }) {
  const segWidth = useSharedValue(0);
  useEffect(() => {
    segWidth.value = withDelay(
      index * 100,
      withTiming(index <= level ? 1 : 0.2, { duration: 500, easing: Easing.out(Easing.cubic) }),
    );
  }, [level]);
  const segStyle = useAnimatedStyle(() => ({
    opacity: segWidth.value,
    backgroundColor: index <= level ? color : Colors.glacier,
  }));
  return <Animated.View style={[styles.diffSeg, segStyle]} />;
}

function DifficultyMeter({ level, color }: { level: number; color: string }) {
  return (
    <View style={styles.diffRow}>
      {[1, 2, 3, 4, 5].map((i) => (
        <DifficultySegment key={i} index={i} level={level} color={color} />
      ))}
    </View>
  );
}

function SegmentRow({ seg, index, isLast, color }: { seg: AlaskaRoute["segments"][number]; index: number; isLast: boolean; color: string }) {
  const lineProgress = useSharedValue(0);
  useEffect(() => {
    lineProgress.value = withDelay(
      index * 200,
      withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }),
    );
  }, []);
  const lineStyle = useAnimatedStyle(() => ({
    height: `${lineProgress.value * 100}%` as any,
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 120).duration(400)}
      style={styles.segmentRow}
    >
      <View style={styles.segmentTimeline}>
        <View style={[styles.segmentDot, { backgroundColor: color }]} />
        {!isLast && (
          <View style={styles.segmentLineTrack}>
            <Animated.View style={[styles.segmentLineFill, { backgroundColor: color }, lineStyle]} />
          </View>
        )}
      </View>
      <View style={styles.segmentContent}>
        <Text style={styles.segmentName}>{seg.name}</Text>
        <Text style={styles.segmentMiles}>Mi {seg.fromMile} – {seg.toMile}</Text>
        <Text style={styles.segmentDesc}>{seg.description}</Text>
        <View style={styles.segmentHighlight}>
          <Ionicons name="star-outline" size={10} color={color} />
          <Text style={[styles.segmentHighlightText, { color }]}>{seg.highlight}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

function SegmentTimeline({ route }: { route: AlaskaRoute }) {
  return (
    <View style={styles.segmentList}>
      {route.segments.map((seg, i) => (
        <SegmentRow
          key={seg.name}
          seg={seg}
          index={i}
          isLast={i === route.segments.length - 1}
          color={route.color}
        />
      ))}
    </View>
  );
}

export function RouteDetailCard({ route }: Props) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const tabs: { key: TabKey; label: string; icon: string }[] = [
    { key: "overview", label: "Overview", icon: "information-circle-outline" },
    { key: "segments", label: "Segments", icon: "git-branch-outline" },
    { key: "gas", label: "Gas", icon: "car-outline" },
    { key: "pois", label: "Along Way", icon: "location-outline" },
  ];

  return (
    <GlassCard style={styles.card}>
      <LinearGradient
        colors={[route.color + "10", "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.cardHeader}>
        <View style={[styles.routeIcon, { backgroundColor: route.color + "20" }]}>
          <Ionicons name={route.icon as any} size={22} color={route.color} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.routeName}>{route.name}</Text>
          <Text style={styles.routeCode}>{route.code ? `${route.code} · ` : ""}{route.from} → {route.to}</Text>
        </View>
        {route.scenicByway && (
          <View style={styles.scenicBadge}>
            <Ionicons name="ribbon-outline" size={10} color={Colors.gold} />
            <Text style={styles.scenicText}>Scenic</Text>
          </View>
        )}
      </View>

      <View style={styles.quickStats}>
        {[
          { icon: "speedometer-outline", value: `${route.distance} mi`, label: "Distance" },
          { icon: "time-outline", value: route.driveTime, label: "Drive" },
          { icon: "shield-checkmark-outline", value: route.rvDifficultyLabel, label: "RV Level" },
          { icon: "car-outline", value: route.gasStopFrequency.split(" ")[1] || "Varies", label: "Gas Stops" },
        ].map((stat) => (
          <View key={stat.label} style={styles.quickStatItem}>
            <Ionicons name={stat.icon as any} size={14} color={route.color} />
            <Text style={styles.quickStatValue}>{stat.value}</Text>
            <Text style={styles.quickStatLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.tabBar}>
        {tabs.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={[styles.tab, activeTab === tab.key && { backgroundColor: route.color + "20", borderColor: route.color + "40" }]}
          >
            <Ionicons name={tab.icon as any} size={14} color={activeTab === tab.key ? route.color : Colors.frost} />
            <Text style={[styles.tabLabel, activeTab === tab.key && { color: route.color }]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>

      {activeTab === "overview" && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.tabContent}>
          <Text style={styles.description}>{route.description}</Text>
          <View style={styles.difficultyRow}>
            <Text style={styles.difficultyLabel}>RV Difficulty</Text>
            <DifficultyMeter level={route.rvDifficulty} color={route.color} />
            <Text style={[styles.difficultyValue, { color: route.color }]}>{route.rvDifficultyLabel}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={12} color={Colors.frost} />
            <Text style={styles.infoText}>Best months: {route.bestMonths}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="car-outline" size={12} color={Colors.frost} />
            <Text style={styles.infoText}>Gas: {route.gasStopFrequency}</Text>
          </View>
          <ElevationProfile data={route.elevation} color={route.color} totalDistance={route.distance} />
        </Animated.View>
      )}

      {activeTab === "segments" && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.tabContent}>
          <SegmentTimeline route={route} />
        </Animated.View>
      )}

      {activeTab === "gas" && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.tabContent}>
          {route.gasStations.map((gs, i) => (
            <Animated.View key={gs.name} entering={FadeInDown.delay(i * 80).duration(300)} style={styles.gasRow}>
              <View style={styles.gasIcon}>
                <Ionicons name="car-outline" size={14} color={Colors.auroraGreen} />
              </View>
              <View style={styles.gasInfo}>
                <Text style={styles.gasName}>{gs.name}</Text>
                <Text style={styles.gasLocation}>Mile {gs.mile} · {gs.location}</Text>
              </View>
              <View style={styles.gasTags}>
                {gs.hasDiesel && <View style={styles.gasTag}><Text style={styles.gasTagText}>Diesel</Text></View>}
                {gs.hasPropane && <View style={[styles.gasTag, { backgroundColor: Colors.auroraPurple + "20" }]}><Text style={[styles.gasTagText, { color: Colors.auroraPurple }]}>Propane</Text></View>}
              </View>
            </Animated.View>
          ))}
        </Animated.View>
      )}

      {activeTab === "pois" && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.tabContent}>
          {route.pois.map((poi, i) => {
            const poiStyle = POI_ICONS[poi.type] || { icon: "location-outline", color: Colors.frost };
            return (
              <Animated.View key={poi.name} entering={FadeInDown.delay(i * 80).duration(300)} style={styles.poiRow}>
                <View style={[styles.poiIcon, { backgroundColor: poiStyle.color + "18" }]}>
                  <Ionicons name={poiStyle.icon as any} size={16} color={poiStyle.color} />
                </View>
                <View style={styles.poiInfo}>
                  <Text style={styles.poiName}>{poi.name}</Text>
                  <Text style={styles.poiDesc}>{poi.description}</Text>
                  <Text style={styles.poiMile}>Mile {poi.mile}</Text>
                </View>
              </Animated.View>
            );
          })}
        </Animated.View>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 14,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  routeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  headerText: {
    flex: 1,
  },
  routeName: {
    fontFamily: "Outfit_700Bold",
    fontSize: 18,
    color: Colors.snow,
  },
  routeCode: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    marginTop: 2,
  },
  scenicBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.gold + "15",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.gold + "30",
  },
  scenicText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.gold,
  },
  quickStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.glassBorder,
  },
  quickStatItem: {
    alignItems: "center",
    gap: 3,
    flex: 1,
  },
  quickStatValue: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 12,
    color: Colors.snow,
  },
  quickStatLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
  },
  tabBar: {
    flexDirection: "row",
    gap: 6,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  tabLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.frost,
  },
  tabContent: {
    gap: 10,
  },
  description: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: Colors.frost,
    lineHeight: 20,
  },
  difficultyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  difficultyLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  diffRow: {
    flexDirection: "row",
    gap: 3,
  },
  diffSeg: {
    width: 16,
    height: 6,
    borderRadius: 3,
  },
  difficultyValue: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  segmentList: {
    gap: 0,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 12,
    minHeight: 70,
  },
  segmentTimeline: {
    alignItems: "center",
    width: 16,
  },
  segmentDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  segmentLineTrack: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.glacier,
    marginTop: 4,
    overflow: "hidden",
  },
  segmentLineFill: {
    width: "100%",
  },
  segmentContent: {
    flex: 1,
    paddingBottom: 12,
    gap: 2,
  },
  segmentName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.snow,
  },
  segmentMiles: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  segmentDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
    lineHeight: 16,
    marginTop: 2,
  },
  segmentHighlight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  segmentHighlightText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
  },
  gasRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.glassBorder,
  },
  gasIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.auroraGreen + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  gasInfo: {
    flex: 1,
    gap: 1,
  },
  gasName: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.snow,
  },
  gasLocation: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  gasTags: {
    flexDirection: "row",
    gap: 4,
  },
  gasTag: {
    backgroundColor: Colors.auroraGreen + "20",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  gasTagText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.auroraGreen,
  },
  poiRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.glassBorder,
  },
  poiIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  poiInfo: {
    flex: 1,
    gap: 2,
  },
  poiName: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    color: Colors.snow,
  },
  poiDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
    lineHeight: 16,
  },
  poiMile: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
    marginTop: 2,
  },
});
