import { useState, useCallback } from "react";
import { ScrollView, StyleSheet, View, Text, Pressable, Platform, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { GlassCard } from "@/components/GlassCard";
import { RouteMap } from "@/components/RouteMap";
import { RouteDetailCard } from "@/components/RouteDetailCard";
import { RouteComparison } from "@/components/RouteComparison";
import { WeatherAuroraView } from "@/components/WeatherAuroraView";
import Colors from "@/constants/colors";
import { ALASKA_ROUTES } from "@/lib/routes-data";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type ViewMode = "map" | "list" | "compare" | "weather";

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("map");
  const [showPOIs, setShowPOIs] = useState(true);
  const [showGas, setShowGas] = useState(true);
  const [compareA, setCompareA] = useState<string>("parks");
  const [compareB, setCompareB] = useState<string>("seward");

  const selectedRoute = ALASKA_ROUTES.find((r) => r.id === selectedRouteId);
  const routeA = ALASKA_ROUTES.find((r) => r.id === compareA);
  const routeB = ALASKA_ROUTES.find((r) => r.id === compareB);

  const handleSelectRoute = useCallback((id: string) => {
    setSelectedRouteId((prev) => (prev === id ? null : id));
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.midnight, Colors.arcticNight]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16 + (Platform.OS === "web" ? 67 : 0),
            paddingBottom: 100 + (Platform.OS === "web" ? 34 : 0),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).duration(600)}>
          <Text style={styles.pageTitle}>Explore Alaska</Text>
          <Text style={styles.pageSubtitle}>6 curated highways across America's Last Frontier</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(500)} style={styles.viewToggle}>
          {(["map", "list", "compare", "weather"] as ViewMode[]).map((mode) => {
            const icons: Record<ViewMode, string> = { map: "map-outline", list: "list-outline", compare: "git-compare-outline", weather: "partly-sunny-outline" };
            const labels: Record<ViewMode, string> = { map: "Map", list: "Routes", compare: "Compare", weather: "Weather" };
            return (
              <Pressable
                key={mode}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setViewMode(mode);
                }}
                style={({ pressed }) => [styles.toggleBtn, viewMode === mode && styles.toggleBtnActive, pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] }]}
              >
                <Ionicons
                  name={icons[mode] as any}
                  size={14}
                  color={viewMode === mode ? Colors.auroraGreen : Colors.frost}
                />
                <Text style={[styles.toggleLabel, viewMode === mode && styles.toggleLabelActive]}>
                  {labels[mode]}
                </Text>
              </Pressable>
            );
          })}
        </Animated.View>

        {viewMode === "map" && (
          <>
            <Animated.View entering={FadeIn.duration(400)}>
              <RouteMap
                routes={ALASKA_ROUTES}
                selectedRouteId={selectedRouteId}
                onSelectRoute={handleSelectRoute}
                showPOIs={showPOIs}
                showGasStations={showGas}
              />
            </Animated.View>

            <View style={styles.mapControls}>
              <Pressable
                onPress={() => setShowPOIs(!showPOIs)}
                style={[styles.mapToggle, showPOIs && styles.mapToggleActive]}
              >
                <Ionicons name="location-outline" size={14} color={showPOIs ? Colors.auroraGreen : Colors.frost} />
                <Text style={[styles.mapToggleText, showPOIs && { color: Colors.auroraGreen }]}>POIs</Text>
              </Pressable>
              <Pressable
                onPress={() => setShowGas(!showGas)}
                style={[styles.mapToggle, showGas && styles.mapToggleActive]}
              >
                <Ionicons name="car-outline" size={14} color={showGas ? Colors.auroraBlue : Colors.frost} />
                <Text style={[styles.mapToggleText, showGas && { color: Colors.auroraBlue }]}>Gas</Text>
              </Pressable>
            </View>

            <Animated.View entering={FadeInDown.delay(200).duration(500)}>
              <Text style={styles.sectionTitle}>Select a Route</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.routeChips}
              >
                {ALASKA_ROUTES.map((route) => (
                  <Pressable
                    key={route.id}
                    onPress={() => handleSelectRoute(route.id)}
                    style={[
                      styles.routeChip,
                      selectedRouteId === route.id && { backgroundColor: route.color + "25", borderColor: route.color + "50" },
                    ]}
                  >
                    <Ionicons
                      name={route.icon as any}
                      size={14}
                      color={selectedRouteId === route.id ? route.color : Colors.frost}
                    />
                    <Text style={[styles.routeChipText, selectedRouteId === route.id && { color: route.color }]}>
                      {route.name}
                    </Text>
                    <Text style={styles.routeChipDist}>{route.distance}mi</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </Animated.View>

            {selectedRoute && (
              <Animated.View entering={FadeInDown.duration(500)}>
                <RouteDetailCard route={selectedRoute} />
              </Animated.View>
            )}
          </>
        )}

        {viewMode === "list" && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.listView}>
            {ALASKA_ROUTES.map((route, i) => (
              <Animated.View key={route.id} entering={FadeInDown.delay(i * 80).duration(400)}>
                <Pressable onPress={() => { setSelectedRouteId(route.id); setViewMode("map"); }}>
                  <RouteDetailCard route={route} />
                </Pressable>
              </Animated.View>
            ))}
          </Animated.View>
        )}

        {viewMode === "compare" && routeA && routeB && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.compareView}>
            <Text style={styles.sectionTitle}>Choose Routes</Text>
            <View style={styles.comparePickers}>
              <View style={styles.pickerCol}>
                <Text style={styles.pickerLabel}>Route A</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerChips}>
                  {ALASKA_ROUTES.map((r) => (
                    <Pressable
                      key={r.id}
                      onPress={() => setCompareA(r.id)}
                      style={[styles.pickerChip, compareA === r.id && { backgroundColor: r.color + "25", borderColor: r.color }]}
                    >
                      <Text style={[styles.pickerChipText, compareA === r.id && { color: r.color }]}>{r.name.split(" ")[0]}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.pickerCol}>
                <Text style={styles.pickerLabel}>Route B</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerChips}>
                  {ALASKA_ROUTES.map((r) => (
                    <Pressable
                      key={r.id}
                      onPress={() => setCompareB(r.id)}
                      style={[styles.pickerChip, compareB === r.id && { backgroundColor: r.color + "25", borderColor: r.color }]}
                    >
                      <Text style={[styles.pickerChipText, compareB === r.id && { color: r.color }]}>{r.name.split(" ")[0]}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </View>
            <RouteComparison routeA={routeA} routeB={routeB} />
          </Animated.View>
        )}

        {viewMode === "weather" && (
          <WeatherAuroraView selectedRouteId={selectedRouteId} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.midnight,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 16,
  },
  pageTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 28,
    color: Colors.snow,
  },
  pageSubtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    color: Colors.frost,
    marginTop: 4,
  },
  viewToggle: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: Colors.glass,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  toggleBtnActive: {
    backgroundColor: Colors.auroraGreen + "15",
  },
  toggleLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    color: Colors.frost,
  },
  toggleLabelActive: {
    color: Colors.auroraGreen,
  },
  sectionTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    color: Colors.snow,
    marginBottom: 4,
  },
  mapControls: {
    flexDirection: "row",
    gap: 8,
  },
  mapToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  mapToggleActive: {
    borderColor: Colors.auroraGreen + "40",
  },
  mapToggleText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.frost,
  },
  routeChips: {
    gap: 8,
    paddingRight: 20,
  },
  routeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  routeChipText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.frost,
  },
  routeChipDist: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
    opacity: 0.7,
  },
  listView: {
    gap: 14,
  },
  compareView: {
    gap: 14,
  },
  comparePickers: {
    gap: 10,
  },
  pickerCol: {
    gap: 6,
  },
  pickerLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.frost,
  },
  pickerChips: {
    gap: 6,
  },
  pickerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  pickerChipText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.frost,
  },
});
