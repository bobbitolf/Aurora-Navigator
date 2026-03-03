import { useState, useMemo, useCallback } from "react";
import { ScrollView, StyleSheet, View, Text, Pressable, Platform, TextInput, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { GlassCard } from "@/components/GlassCard";
import { CampgroundCard } from "@/components/CampgroundCard";
import { CampgroundDetail } from "@/components/CampgroundDetail";
import { CampgroundComparison } from "@/components/CampgroundComparison";
import { ItineraryBuilder } from "@/components/ItineraryBuilder";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { PARKS, CAMPGROUNDS, getCampgroundsByPark, getCampgroundById, getCampgroundsNearRoute, getParkTypeLabel, calculateMatchScore } from "@/lib/parks-data";
import type { ParkType, Campground } from "@/lib/parks-data";
import { ALASKA_ROUTES } from "@/lib/routes-data";

type TopView = "campgrounds" | "itineraries";
type ViewMode = "browse" | "search" | "compare";
type FilterType = "all" | ParkType | "near_route";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function PlannerScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const travelStyle = user?.travelStyle || null;

  const [topView, setTopView] = useState<TopView>("campgrounds");
  const [viewMode, setViewMode] = useState<ViewMode>("browse");
  const [searchText, setSearchText] = useState("");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedRouteFilter, setSelectedRouteFilter] = useState<string>("parks");
  const [selectedCampground, setSelectedCampground] = useState<string | null>(null);
  const [compareA, setCompareA] = useState<string>("riley-creek");
  const [compareB, setCompareB] = useState<string>("copper-center");

  const filteredCampgrounds = useMemo(() => {
    let results = [...CAMPGROUNDS];

    if (filterType === "near_route") {
      results = getCampgroundsNearRoute(selectedRouteFilter);
    } else if (filterType !== "all") {
      results = results.filter((c) => c.parkType === filterType);
    }

    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      results = results.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          c.nearestHighway.toLowerCase().includes(q),
      );
    }

    if (travelStyle) {
      results.sort((a, b) => calculateMatchScore(b, travelStyle) - calculateMatchScore(a, travelStyle));
    }

    return results;
  }, [filterType, searchText, selectedRouteFilter, travelStyle]);

  const detailCampground = selectedCampground ? getCampgroundById(selectedCampground) : null;
  const campA = getCampgroundById(compareA);
  const campB = getCampgroundById(compareB);

  if (detailCampground) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={[Colors.midnight, Colors.arcticNight]} style={StyleSheet.absoluteFill} />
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
          <CampgroundDetail
            campground={detailCampground}
            travelStyle={travelStyle}
            onClose={() => setSelectedCampground(null)}
          />
        </ScrollView>
      </View>
    );
  }

  const filterOptions: { key: FilterType; label: string; icon: string }[] = [
    { key: "all", label: "All", icon: "apps-outline" },
    { key: "near_route", label: "Near Route", icon: "navigate-outline" },
    { key: "national_park", label: "Nat'l Parks", icon: "leaf-outline" },
    { key: "state_park", label: "State Parks", icon: "flower-outline" },
    { key: "national_wildlife", label: "Wildlife", icon: "paw-outline" },
    { key: "state_rec", label: "Rec Sites", icon: "flag-outline" },
    { key: "private", label: "Private", icon: "business-outline" },
  ];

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
          <Text style={styles.pageTitle}>Trip Planner</Text>
          <Text style={styles.pageSubtitle}>
            Plan your Alaska RV adventure
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).duration(500)} style={styles.topToggle}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setTopView("campgrounds");
            }}
            style={({ pressed }) => [styles.topToggleBtn, topView === "campgrounds" && styles.topToggleBtnActive, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]}
          >
            <Ionicons name="trail-sign-outline" size={16} color={topView === "campgrounds" ? Colors.auroraGreen : Colors.frost} />
            <Text style={[styles.topToggleLabel, topView === "campgrounds" && styles.topToggleLabelActive]}>Campgrounds</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setTopView("itineraries");
            }}
            style={({ pressed }) => [styles.topToggleBtn, topView === "itineraries" && styles.topToggleBtnActive, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]}
          >
            <Ionicons name="map-outline" size={16} color={topView === "itineraries" ? Colors.auroraGreen : Colors.frost} />
            <Text style={[styles.topToggleLabel, topView === "itineraries" && styles.topToggleLabelActive]}>Itineraries</Text>
          </Pressable>
        </Animated.View>

        {topView === "itineraries" && (
          <ItineraryBuilder />
        )}

        {topView === "campgrounds" && (
        <>
        <Animated.View entering={FadeInDown.delay(150).duration(500)} style={styles.viewToggle}>
          {(["browse", "search", "compare"] as ViewMode[]).map((mode) => {
            const icons = { browse: "grid-outline", search: "search-outline", compare: "git-compare-outline" };
            const labels = { browse: "Browse", search: "Search", compare: "Compare" };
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
                  size={16}
                  color={viewMode === mode ? Colors.auroraGreen : Colors.frost}
                />
                <Text style={[styles.toggleLabel, viewMode === mode && styles.toggleLabelActive]}>
                  {labels[mode]}
                </Text>
              </Pressable>
            );
          })}
        </Animated.View>

        {(viewMode === "browse" || viewMode === "search") && (
          <>
            {viewMode === "search" && (
              <Animated.View entering={FadeIn.duration(300)}>
                <View style={styles.searchBar}>
                  <Ionicons name="search-outline" size={18} color={Colors.frost} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search campgrounds, parks, highways..."
                    placeholderTextColor={Colors.frost + "80"}
                    value={searchText}
                    onChangeText={setSearchText}
                  />
                  {searchText.length > 0 && (
                    <Pressable onPress={() => setSearchText("")}>
                      <Ionicons name="close-circle" size={18} color={Colors.frost} />
                    </Pressable>
                  )}
                </View>
              </Animated.View>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {filterOptions.map((opt) => (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setFilterType(opt.key);
                  }}
                  style={({ pressed }) => [styles.filterChip, filterType === opt.key && styles.filterChipActive, pressed && { opacity: 0.7 }]}
                >
                  <Ionicons
                    name={opt.icon as any}
                    size={12}
                    color={filterType === opt.key ? Colors.auroraGreen : Colors.frost}
                  />
                  <Text style={[styles.filterChipText, filterType === opt.key && styles.filterChipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {filterType === "near_route" && (
              <Animated.View entering={FadeIn.duration(300)}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.routeFilterRow}
                >
                  {ALASKA_ROUTES.map((route) => (
                    <Pressable
                      key={route.id}
                      onPress={() => setSelectedRouteFilter(route.id)}
                      style={[
                        styles.routeChip,
                        selectedRouteFilter === route.id && { backgroundColor: route.color + "25", borderColor: route.color },
                      ]}
                    >
                      <Ionicons
                        name={route.icon as any}
                        size={12}
                        color={selectedRouteFilter === route.id ? route.color : Colors.frost}
                      />
                      <Text style={[styles.routeChipText, selectedRouteFilter === route.id && { color: route.color }]}>
                        {route.name.split(" ")[0]}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </Animated.View>
            )}

            {viewMode === "browse" && filterType === "all" && (
              <Animated.View entering={FadeInDown.delay(200).duration(500)}>
                {PARKS.map((park, pi) => {
                  const parkCampgrounds = getCampgroundsByPark(park.id);
                  if (parkCampgrounds.length === 0) return null;
                  return (
                    <Animated.View key={park.id} entering={FadeInDown.delay(pi * 80).duration(400)}>
                      <GlassCard style={styles.parkHeader}>
                        <LinearGradient
                          colors={[park.accentColor + "10", "transparent"]}
                          style={StyleSheet.absoluteFill}
                        />
                        <View style={[styles.parkIcon, { backgroundColor: park.accentColor + "18" }]}>
                          <Ionicons name={park.icon as any} size={20} color={park.accentColor} />
                        </View>
                        <View style={styles.parkInfo}>
                          <Text style={styles.parkName}>{park.name}</Text>
                          <Text style={styles.parkLocation}>{park.location} · {park.nearestHighway}</Text>
                          <Text style={styles.parkDesc} numberOfLines={2}>{park.description}</Text>
                        </View>
                      </GlassCard>

                      {parkCampgrounds.map((cg, ci) => (
                        <CampgroundCard
                          key={cg.id}
                          campground={cg}
                          travelStyle={travelStyle}
                          index={ci}
                          onPress={() => setSelectedCampground(cg.id)}
                        />
                      ))}
                    </Animated.View>
                  );
                })}
              </Animated.View>
            )}

            {(viewMode === "search" || filterType !== "all") && (
              <Animated.View entering={FadeIn.duration(300)}>
                <Text style={styles.resultsText}>
                  {filteredCampgrounds.length} campground{filteredCampgrounds.length !== 1 ? "s" : ""} found
                  {travelStyle ? " · sorted by match" : ""}
                </Text>
                {filteredCampgrounds.map((cg, i) => (
                  <CampgroundCard
                    key={cg.id}
                    campground={cg}
                    travelStyle={travelStyle}
                    index={i}
                    onPress={() => setSelectedCampground(cg.id)}
                  />
                ))}
                {filteredCampgrounds.length === 0 && (
                  <GlassCard style={styles.emptyCard}>
                    <Ionicons name="search-outline" size={32} color={Colors.frost} />
                    <Text style={styles.emptyText}>No campgrounds match your filters</Text>
                  </GlassCard>
                )}
              </Animated.View>
            )}
          </>
        )}

        {viewMode === "compare" && campA && campB && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.compareView}>
            <Text style={styles.sectionTitle}>Select Campgrounds</Text>
            <View style={styles.comparePickers}>
              <View style={styles.pickerCol}>
                <Text style={styles.pickerLabel}>Campground A</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerChips}>
                  {CAMPGROUNDS.map((c) => (
                    <Pressable
                      key={c.id}
                      onPress={() => setCompareA(c.id)}
                      style={[styles.pickerChip, compareA === c.id && styles.pickerChipActive]}
                    >
                      <Text style={[styles.pickerChipText, compareA === c.id && styles.pickerChipTextActive]} numberOfLines={1}>
                        {c.name.replace(" Campground", "").replace(" State Rec Site", "")}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.pickerCol}>
                <Text style={styles.pickerLabel}>Campground B</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerChips}>
                  {CAMPGROUNDS.map((c) => (
                    <Pressable
                      key={c.id}
                      onPress={() => setCompareB(c.id)}
                      style={[styles.pickerChip, compareB === c.id && styles.pickerChipActive]}
                    >
                      <Text style={[styles.pickerChipText, compareB === c.id && styles.pickerChipTextActive]} numberOfLines={1}>
                        {c.name.replace(" Campground", "").replace(" State Rec Site", "")}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </View>
            <CampgroundComparison campA={campA} campB={campB} travelStyle={travelStyle} />
          </Animated.View>
        )}
        </>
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
    gap: 14,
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
  topToggle: {
    flexDirection: "row",
    gap: 6,
    backgroundColor: Colors.glass,
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  topToggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  topToggleBtnActive: {
    backgroundColor: Colors.auroraGreen + "15",
    borderWidth: 1,
    borderColor: Colors.auroraGreen + "25",
  },
  topToggleLabel: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.frost,
  },
  topToggleLabelActive: {
    color: Colors.auroraGreen,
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
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.glass,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  searchInput: {
    flex: 1,
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.snow,
  },
  filterRow: {
    gap: 6,
    paddingRight: 20,
  },
  filterChip: {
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
  filterChipActive: {
    backgroundColor: Colors.auroraGreen + "15",
    borderColor: Colors.auroraGreen + "40",
  },
  filterChipText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.frost,
  },
  filterChipTextActive: {
    color: Colors.auroraGreen,
  },
  routeFilterRow: {
    gap: 6,
    paddingRight: 20,
  },
  routeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  routeChipText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.frost,
  },
  parkHeader: {
    flexDirection: "row",
    padding: 14,
    gap: 12,
    marginBottom: 10,
    overflow: "hidden",
    alignItems: "flex-start",
  },
  parkIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  parkInfo: {
    flex: 1,
    gap: 3,
  },
  parkName: {
    fontFamily: "Outfit_700Bold",
    fontSize: 16,
    color: Colors.snow,
  },
  parkLocation: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  parkDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
    lineHeight: 16,
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    color: Colors.snow,
    marginBottom: 4,
  },
  resultsText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    marginBottom: 4,
  },
  emptyCard: {
    padding: 28,
    alignItems: "center",
    gap: 10,
  },
  emptyText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.frost,
    textAlign: "center",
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  pickerChipActive: {
    backgroundColor: Colors.auroraGreen + "15",
    borderColor: Colors.auroraGreen + "40",
  },
  pickerChipText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.frost,
    maxWidth: 100,
  },
  pickerChipTextActive: {
    color: Colors.auroraGreen,
  },
});
