import { useState, useMemo } from "react";
import { ScrollView, StyleSheet, View, Text, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import {
  EVENTS, SALMON_RUNS, WILDLIFE_SEASONS, MONTHS,
  CATEGORY_META, getEventsForMonth, getEventsByCategory,
  getEventsNearRoute,
} from "@/lib/events-data";
import type { EventCategory, AlaskaEvent } from "@/lib/events-data";
import { ALASKA_ROUTES } from "@/lib/routes-data";

type ViewMode = "calendar" | "category" | "wildlife";

function UrgencyBadge({ urgency }: { urgency: AlaskaEvent["urgency"] }) {
  if (!urgency) return null;
  const config = {
    dont_miss: { label: "Don't Miss", color: Colors.danger, icon: "flame-outline" as const },
    popular: { label: "Popular", color: Colors.gold, icon: "star-outline" as const },
    seasonal: { label: "All Summer", color: Colors.auroraBlue, icon: "time-outline" as const },
  };
  const c = config[urgency];
  return (
    <View style={[urgencyStyles.badge, { borderColor: c.color + "40" }]}>
      <Ionicons name={c.icon} size={9} color={c.color} />
      <Text style={[urgencyStyles.text, { color: c.color }]}>{c.label}</Text>
    </View>
  );
}

const urgencyStyles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: Colors.glass,
  },
  text: {
    fontFamily: "DMSans_500Medium",
    fontSize: 9,
  },
});

function EventCard({ event, index }: { event: AlaskaEvent; index: number }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(350)}>
      <Pressable onPress={() => setExpanded(!expanded)}>
        <GlassCard style={styles.eventCard}>
          <LinearGradient
            colors={[event.color + "08", "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.eventTop}>
            <View style={[styles.eventIconWrap, { backgroundColor: event.color + "18" }]}>
              <Ionicons name={event.icon as any} size={20} color={event.color} />
            </View>
            <View style={styles.eventInfo}>
              <View style={styles.eventNameRow}>
                <Text style={styles.eventName} numberOfLines={1}>{event.name}</Text>
                <Ionicons
                  name={expanded ? "chevron-up" : "chevron-down"}
                  size={14}
                  color={Colors.frost}
                />
              </View>
              <View style={styles.eventMetaRow}>
                <Ionicons name="calendar-outline" size={10} color={event.color} />
                <Text style={[styles.eventDate, { color: event.color }]}>
                  {event.startDate === event.endDate ? event.startDate : `${event.startDate} – ${event.endDate}`}
                </Text>
              </View>
              <View style={styles.eventMetaRow}>
                <Ionicons name="location-outline" size={10} color={Colors.frost} />
                <Text style={styles.eventLocation}>{event.location}</Text>
              </View>
            </View>
          </View>

          <View style={styles.badgeRow}>
            <UrgencyBadge urgency={event.urgency} />
            <View style={[urgencyStyles.badge, { borderColor: CATEGORY_META[event.category].color + "30" }]}>
              <Ionicons name={CATEGORY_META[event.category].icon as any} size={9} color={CATEGORY_META[event.category].color} />
              <Text style={[urgencyStyles.text, { color: CATEGORY_META[event.category].color }]}>
                {CATEGORY_META[event.category].label}
              </Text>
            </View>
          </View>

          <Text style={styles.eventDesc}>{event.description}</Text>

          {expanded && (
            <Animated.View entering={FadeIn.duration(250)} style={styles.expandedContent}>
              <Text style={styles.tipsTitle}>Tips</Text>
              {event.tips.map((tip) => (
                <View key={tip} style={styles.tipRow}>
                  <Ionicons name="checkmark-circle-outline" size={12} color={Colors.auroraGreen} />
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              ))}
              <View style={styles.routeTag}>
                <Ionicons name="navigate-outline" size={11} color={Colors.frost} />
                <Text style={styles.routeTagText}>{event.nearestHighway}</Text>
              </View>
            </Animated.View>
          )}
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

function SalmonRunTimeline() {
  return (
    <Animated.View entering={FadeInDown.delay(100).duration(400)}>
      <GlassCard style={styles.salmonCard}>
        <LinearGradient
          colors={[Colors.auroraBlue + "08", "transparent"]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.salmonHeader}>
          <Ionicons name="fish-outline" size={18} color={Colors.auroraBlue} />
          <Text style={styles.salmonTitle}>Salmon Run Calendar</Text>
        </View>
        {SALMON_RUNS.map((run) => (
          <View key={run.id} style={styles.salmonRow}>
            <View style={styles.salmonMonthCol}>
              <View style={[styles.salmonDot, { backgroundColor: run.color }]} />
              <Text style={[styles.salmonMonth, { color: run.color }]}>{run.monthLabel}</Text>
            </View>
            <View style={styles.salmonSpeciesCol}>
              <Text style={styles.salmonSpecies}>{run.species}</Text>
              <Text style={styles.salmonRivers}>{run.rivers.join(" · ")}</Text>
            </View>
          </View>
        ))}
      </GlassCard>
    </Animated.View>
  );
}

function WildlifeSeasonCard({ season, index }: { season: typeof WILDLIFE_SEASONS[number]; index: number }) {
  const activeMonths = MONTHS.filter((m) => season.months.includes(m.num));

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(350)}>
      <GlassCard style={styles.wildlifeCard}>
        <View style={styles.wildlifeTop}>
          <View style={[styles.wildlifeIcon, { backgroundColor: season.color + "18" }]}>
            <Ionicons name={season.icon as any} size={20} color={season.color} />
          </View>
          <View style={styles.wildlifeInfo}>
            <Text style={styles.wildlifeName}>{season.species}</Text>
            <Text style={[styles.wildlifeSeason, { color: season.color }]}>{season.season}</Text>
          </View>
        </View>
        <Text style={styles.wildlifeDesc}>{season.description}</Text>
        <View style={styles.monthBar}>
          {MONTHS.map((m) => {
            const active = season.months.includes(m.num);
            return (
              <View
                key={m.num}
                style={[styles.monthDot, active && { backgroundColor: season.color }]}
              >
                <Text style={[styles.monthLabel, active && { color: Colors.snow }]}>{m.short}</Text>
              </View>
            );
          })}
        </View>
        <View style={styles.wildlifeViewingRow}>
          <Ionicons name="eye-outline" size={11} color={season.color} />
          <Text style={[styles.wildlifeViewing, { color: season.color }]}>{season.bestViewing}</Text>
        </View>
        <View style={styles.locationChips}>
          {season.locations.map((loc) => (
            <View key={loc} style={styles.locationChip}>
              <Ionicons name="location-outline" size={9} color={Colors.frost} />
              <Text style={styles.locationChipText}>{loc}</Text>
            </View>
          ))}
        </View>
      </GlassCard>
    </Animated.View>
  );
}

export default function EventsScreen() {
  const insets = useSafeAreaInsets();
  const [viewMode, setViewMode] = useState<ViewMode>("calendar");
  const [selectedMonth, setSelectedMonth] = useState(7);
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | "all">("all");
  const [routeFilter, setRouteFilter] = useState<string | null>(null);

  const routeEventIds = useMemo(() => {
    if (!routeFilter) return null;
    const routeEvents = getEventsNearRoute(routeFilter);
    return new Set(routeEvents.map((e) => e.id));
  }, [routeFilter]);

  const filteredEvents = useMemo(() => {
    let results: AlaskaEvent[];

    if (viewMode === "calendar") {
      results = getEventsForMonth(selectedMonth);
    } else if (viewMode === "category" && selectedCategory !== "all") {
      results = getEventsByCategory(selectedCategory);
    } else {
      results = [...EVENTS];
    }

    if (routeEventIds) {
      results = results.filter((e) => routeEventIds.has(e.id));
    }

    const urgencyOrder = { dont_miss: 0, popular: 1, seasonal: 2 };
    results.sort((a, b) => {
      const ua = a.urgency ? urgencyOrder[a.urgency] : 3;
      const ub = b.urgency ? urgencyOrder[b.urgency] : 3;
      return ua - ub;
    });

    return results;
  }, [viewMode, selectedMonth, selectedCategory, routeEventIds]);

  const categories = Object.entries(CATEGORY_META) as [EventCategory, typeof CATEGORY_META[EventCategory]][];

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
        <Animated.View entering={FadeInDown.delay(80).duration(500)}>
          <Text style={styles.pageTitle}>Events & Activities</Text>
          <Text style={styles.pageSubtitle}>
            {EVENTS.length} events · May through September 2026
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).duration(400)} style={styles.viewToggle}>
          {([
            { key: "calendar" as ViewMode, label: "Calendar", icon: "calendar-outline" },
            { key: "category" as ViewMode, label: "Categories", icon: "grid-outline" },
            { key: "wildlife" as ViewMode, label: "Wildlife", icon: "paw-outline" },
          ]).map((mode) => (
            <Pressable
              key={mode.key}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setViewMode(mode.key);
              }}
              style={({ pressed }) => [styles.toggleBtn, viewMode === mode.key && styles.toggleBtnActive, pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] }]}
            >
              <Ionicons
                name={mode.icon as any}
                size={16}
                color={viewMode === mode.key ? Colors.auroraGreen : Colors.frost}
              />
              <Text style={[styles.toggleLabel, viewMode === mode.key && styles.toggleLabelActive]}>
                {mode.label}
              </Text>
            </Pressable>
          ))}
        </Animated.View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.routeFilterRow}
        >
          <Pressable
            onPress={() => setRouteFilter(null)}
            style={[styles.routeChip, !routeFilter && styles.routeChipActive]}
          >
            <Ionicons name="apps-outline" size={11} color={!routeFilter ? Colors.auroraGreen : Colors.frost} />
            <Text style={[styles.routeChipText, !routeFilter && styles.routeChipTextActive]}>All Areas</Text>
          </Pressable>
          {ALASKA_ROUTES.map((route) => (
            <Pressable
              key={route.id}
              onPress={() => setRouteFilter(route.id)}
              style={[
                styles.routeChip,
                routeFilter === route.id && { backgroundColor: route.color + "18", borderColor: route.color + "40" },
              ]}
            >
              <Ionicons
                name={route.icon as any}
                size={11}
                color={routeFilter === route.id ? route.color : Colors.frost}
              />
              <Text style={[styles.routeChipText, routeFilter === route.id && { color: route.color }]}>
                {route.name.split(" ")[0]}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {viewMode === "calendar" && (
          <>
            <Animated.View entering={FadeIn.duration(300)}>
              <View style={styles.monthStrip}>
                {MONTHS.map((m) => (
                  <Pressable
                    key={m.num}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedMonth(m.num);
                    }}
                    style={({ pressed }) => [styles.monthBtn, selectedMonth === m.num && styles.monthBtnActive, pressed && { opacity: 0.7 }]}
                  >
                    <Text style={[styles.monthBtnText, selectedMonth === m.num && styles.monthBtnTextActive]}>
                      {m.short}
                    </Text>
                    <View style={styles.monthEventCount}>
                      <Text style={[styles.monthCountText, selectedMonth === m.num && styles.monthCountTextActive]}>
                        {getEventsForMonth(m.num).length}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </Animated.View>

            <Text style={styles.sectionTitle}>
              {MONTHS.find((m) => m.num === selectedMonth)?.name} Events
            </Text>
            <Text style={styles.resultsText}>
              {filteredEvents.length} event{filteredEvents.length !== 1 ? "s" : ""}
              {routeFilter ? " near your route" : ""}
            </Text>

            {filteredEvents.map((event, i) => (
              <EventCard key={event.id} event={event} index={i} />
            ))}

            {filteredEvents.length === 0 && (
              <GlassCard style={styles.emptyCard}>
                <Ionicons name="calendar-outline" size={32} color={Colors.frost} />
                <Text style={styles.emptyText}>No events this month for your filters</Text>
              </GlassCard>
            )}

            <SalmonRunTimeline />
          </>
        )}

        {viewMode === "category" && (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedCategory("all");
                }}
                style={({ pressed }) => [styles.catChip, selectedCategory === "all" && styles.catChipActive, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name="apps-outline" size={12} color={selectedCategory === "all" ? Colors.auroraGreen : Colors.frost} />
                <Text style={[styles.catChipText, selectedCategory === "all" && styles.catChipTextActive]}>All</Text>
              </Pressable>
              {categories.map(([key, meta]) => (
                <Pressable
                  key={key}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedCategory(key);
                  }}
                  style={({ pressed }) => [
                    styles.catChip,
                    selectedCategory === key && { backgroundColor: meta.color + "15", borderColor: meta.color + "40" },
                  ]}
                >
                  <Ionicons
                    name={meta.icon as any}
                    size={12}
                    color={selectedCategory === key ? meta.color : Colors.frost}
                  />
                  <Text style={[styles.catChipText, selectedCategory === key && { color: meta.color }]}>
                    {meta.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.resultsText}>
              {filteredEvents.length} event{filteredEvents.length !== 1 ? "s" : ""}
            </Text>

            {filteredEvents.map((event, i) => (
              <EventCard key={event.id} event={event} index={i} />
            ))}
          </>
        )}

        {viewMode === "wildlife" && (
          <>
            <Animated.View entering={FadeInDown.delay(100).duration(400)}>
              <Text style={styles.sectionTitle}>Wildlife Viewing Seasons</Text>
              <Text style={styles.resultsText}>
                {WILDLIFE_SEASONS.length} species · peak viewing guides
              </Text>
            </Animated.View>

            {WILDLIFE_SEASONS.map((season, i) => (
              <WildlifeSeasonCard key={season.id} season={season} index={i} />
            ))}

            <Text style={styles.sectionTitle}>Salmon Run Calendar</Text>
            <SalmonRunTimeline />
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
    gap: 12,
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
  routeFilterRow: {
    gap: 6,
    paddingRight: 20,
  },
  routeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  routeChipActive: {
    backgroundColor: Colors.auroraGreen + "15",
    borderColor: Colors.auroraGreen + "40",
  },
  routeChipText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.frost,
  },
  routeChipTextActive: {
    color: Colors.auroraGreen,
  },
  monthStrip: {
    flexDirection: "row",
    gap: 6,
  },
  monthBtn: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  monthBtnActive: {
    backgroundColor: Colors.auroraGreen + "15",
    borderColor: Colors.auroraGreen + "40",
  },
  monthBtnText: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.frost,
  },
  monthBtnTextActive: {
    color: Colors.auroraGreen,
  },
  monthEventCount: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.glass,
    justifyContent: "center",
    alignItems: "center",
  },
  monthCountText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.frost,
  },
  monthCountTextActive: {
    color: Colors.auroraGreen,
  },
  sectionTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    color: Colors.snow,
    marginTop: 4,
  },
  resultsText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  eventCard: {
    padding: 14,
    gap: 8,
    overflow: "hidden",
    marginBottom: 8,
  },
  eventTop: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  eventIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  eventInfo: {
    flex: 1,
    gap: 3,
  },
  eventNameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  eventName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
    flex: 1,
  },
  eventMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  eventDate: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
  },
  eventLocation: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 6,
    marginLeft: 54,
  },
  eventDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    lineHeight: 18,
    marginLeft: 54,
  },
  expandedContent: {
    marginLeft: 54,
    gap: 6,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.glassBorder,
  },
  tipsTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 12,
    color: Colors.auroraGreen,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  tipText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.snow,
    flex: 1,
    lineHeight: 16,
  },
  routeTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    marginTop: 2,
  },
  routeTagText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  categoryRow: {
    gap: 6,
    paddingRight: 20,
  },
  catChip: {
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
  catChipActive: {
    backgroundColor: Colors.auroraGreen + "15",
    borderColor: Colors.auroraGreen + "40",
  },
  catChipText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.frost,
  },
  catChipTextActive: {
    color: Colors.auroraGreen,
  },
  salmonCard: {
    padding: 14,
    gap: 10,
    overflow: "hidden",
  },
  salmonHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  salmonTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.snow,
  },
  salmonRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    paddingVertical: 4,
  },
  salmonMonthCol: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    width: 60,
  },
  salmonDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  salmonMonth: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
  },
  salmonSpeciesCol: {
    flex: 1,
    gap: 2,
  },
  salmonSpecies: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 12,
    color: Colors.snow,
  },
  salmonRivers: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  wildlifeCard: {
    padding: 14,
    gap: 8,
    marginBottom: 8,
  },
  wildlifeTop: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  wildlifeIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },
  wildlifeInfo: {
    flex: 1,
    gap: 2,
  },
  wildlifeName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  wildlifeSeason: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
  },
  wildlifeDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    lineHeight: 18,
  },
  monthBar: {
    flexDirection: "row",
    gap: 4,
  },
  monthDot: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: Colors.glass,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  monthLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 9,
    color: Colors.frost,
  },
  wildlifeViewingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  wildlifeViewing: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
  },
  locationChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  locationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  locationChipText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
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
});
