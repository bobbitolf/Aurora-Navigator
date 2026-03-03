import { useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import { ITINERARIES } from "@/lib/itinerary-data";
import type { Itinerary, ItineraryDay, ItineraryStop } from "@/lib/itinerary-data";

function CostBreakdown({ itinerary }: { itinerary: Itinerary }) {
  const total = itinerary.totalCost;
  const fuelPct = Math.round((itinerary.fuelCost / total) * 100);
  const campPct = Math.round((itinerary.campgroundCost / total) * 100);
  const actPct = 100 - fuelPct - campPct;

  return (
    <GlassCard style={cbStyles.card}>
      <Text style={cbStyles.title}>Trip Cost Breakdown</Text>
      <Text style={cbStyles.total}>${itinerary.totalCost}</Text>
      <Text style={cbStyles.totalLabel}>estimated total</Text>

      <View style={cbStyles.barTrack}>
        <View style={[cbStyles.barSeg, { width: `${fuelPct}%` as any, backgroundColor: Colors.auroraBlue }]} />
        <View style={[cbStyles.barSeg, { width: `${campPct}%` as any, backgroundColor: Colors.auroraGreen }]} />
        <View style={[cbStyles.barSeg, { width: `${actPct}%` as any, backgroundColor: Colors.auroraPurple }]} />
      </View>

      <View style={cbStyles.legend}>
        <View style={cbStyles.legendItem}>
          <View style={[cbStyles.legendDot, { backgroundColor: Colors.auroraBlue }]} />
          <Text style={cbStyles.legendLabel}>Fuel</Text>
          <Text style={cbStyles.legendValue}>${itinerary.fuelCost}</Text>
        </View>
        <View style={cbStyles.legendItem}>
          <View style={[cbStyles.legendDot, { backgroundColor: Colors.auroraGreen }]} />
          <Text style={cbStyles.legendLabel}>Camping</Text>
          <Text style={cbStyles.legendValue}>${itinerary.campgroundCost}</Text>
        </View>
        <View style={cbStyles.legendItem}>
          <View style={[cbStyles.legendDot, { backgroundColor: Colors.auroraPurple }]} />
          <Text style={cbStyles.legendLabel}>Activities</Text>
          <Text style={cbStyles.legendValue}>${itinerary.activityCost}</Text>
        </View>
      </View>
    </GlassCard>
  );
}

const cbStyles = StyleSheet.create({
  card: { padding: 14, gap: 6, marginBottom: 8 },
  title: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  total: { fontFamily: "Outfit_700Bold", fontSize: 28, color: Colors.auroraGreen },
  totalLabel: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, marginTop: -4 },
  barTrack: { flexDirection: "row", height: 10, borderRadius: 5, overflow: "hidden", marginTop: 4 },
  barSeg: { height: "100%" },
  legend: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
  legendValue: { fontFamily: "DMSans_500Medium", fontSize: 10, color: Colors.snow },
});

function StopItem({ stop }: { stop: ItineraryStop }) {
  const typeColors: Record<string, string> = {
    drive: Colors.auroraBlue,
    camp: Colors.auroraGreen,
    activity: Colors.auroraPurple,
    sightseeing: Colors.gold,
    town: Colors.auroraPink,
  };

  return (
    <View style={stopStyles.row}>
      <View style={stopStyles.timeline}>
        <View style={[stopStyles.dot, { backgroundColor: typeColors[stop.type] || Colors.frost }]} />
        <View style={stopStyles.line} />
      </View>
      <View style={stopStyles.content}>
        <View style={stopStyles.header}>
          <Ionicons name={stop.icon as any} size={13} color={typeColors[stop.type] || Colors.frost} />
          <Text style={stopStyles.title}>{stop.title}</Text>
        </View>
        {stop.drivingMiles > 0 && (
          <View style={stopStyles.driveMeta}>
            <Ionicons name="speedometer-outline" size={9} color={Colors.auroraBlue} />
            <Text style={stopStyles.driveText}>{stop.drivingMiles} mi · {stop.drivingTime}</Text>
          </View>
        )}
        <Text style={stopStyles.notes}>{stop.notes}</Text>
        {stop.cost > 0 && (
          <View style={stopStyles.costBadge}>
            <Text style={stopStyles.costText}>${stop.cost}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const stopStyles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  timeline: { alignItems: "center", width: 16 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 3 },
  line: { flex: 1, width: 2, backgroundColor: Colors.glassBorder, marginTop: 2 },
  content: { flex: 1, gap: 3, paddingBottom: 10 },
  header: { flexDirection: "row", alignItems: "center", gap: 5 },
  title: { fontFamily: "DMSans_500Medium", fontSize: 12, color: Colors.snow },
  driveMeta: { flexDirection: "row", alignItems: "center", gap: 3 },
  driveText: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.auroraBlue },
  notes: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost, lineHeight: 15 },
  costBadge: { alignSelf: "flex-start", backgroundColor: Colors.auroraGreen + "12", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  costText: { fontFamily: "DMSans_500Medium", fontSize: 9, color: Colors.auroraGreen },
});

function DayCard({ day, itineraryColor, index }: { day: ItineraryDay; itineraryColor: string; index: number }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
      <Pressable onPress={() => setExpanded(!expanded)}>
        <GlassCard style={dayStyles.card}>
          <View style={dayStyles.header}>
            <View style={[dayStyles.dayBadge, { backgroundColor: itineraryColor + "18", borderColor: itineraryColor + "30" }]}>
              <Text style={[dayStyles.dayNum, { color: itineraryColor }]}>Day {day.dayNumber}</Text>
            </View>
            <View style={dayStyles.headerInfo}>
              <Text style={dayStyles.dayTitle}>{day.title}</Text>
              <View style={dayStyles.dayMeta}>
                {day.totalMiles > 0 && (
                  <>
                    <Ionicons name="speedometer-outline" size={10} color={Colors.frost} />
                    <Text style={dayStyles.dayMetaText}>{day.totalMiles} mi</Text>
                  </>
                )}
                {day.totalDriveTime !== "0" && (
                  <>
                    <Ionicons name="time-outline" size={10} color={Colors.frost} />
                    <Text style={dayStyles.dayMetaText}>{day.totalDriveTime}</Text>
                  </>
                )}
                <Ionicons name="wallet-outline" size={10} color={Colors.auroraGreen} />
                <Text style={[dayStyles.dayMetaText, { color: Colors.auroraGreen }]}>${day.dayCost}</Text>
              </View>
            </View>
            <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={16} color={Colors.frost} />
          </View>

          <View style={dayStyles.overnightRow}>
            <Ionicons name="moon-outline" size={10} color={Colors.auroraPurple} />
            <Text style={dayStyles.overnightText}>{day.overnightLocation}</Text>
          </View>

          {expanded && (
            <Animated.View entering={FadeIn.duration(200)} style={dayStyles.stopsContainer}>
              {day.stops.map((stop) => (
                <StopItem key={stop.id} stop={stop} />
              ))}
            </Animated.View>
          )}
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

const dayStyles = StyleSheet.create({
  card: { padding: 12, gap: 8, marginBottom: 8 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  dayBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  dayNum: { fontFamily: "Outfit_600SemiBold", fontSize: 12 },
  headerInfo: { flex: 1, gap: 3 },
  dayTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  dayMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  dayMetaText: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost, marginRight: 4 },
  overnightRow: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: Colors.auroraPurple + "08", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  overnightText: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.auroraPurple },
  stopsContainer: { borderTopWidth: 1, borderTopColor: Colors.glassBorder, paddingTop: 10 },
});

function ItineraryPreviewCard({ itinerary, onSelect, index }: { itinerary: Itinerary; onSelect: () => void; index: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(350)}>
      <Pressable onPress={onSelect}>
        <GlassCard style={previewStyles.card}>
          <LinearGradient
            colors={[itinerary.color + "10", "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={previewStyles.top}>
            <View style={[previewStyles.iconWrap, { backgroundColor: itinerary.color + "18" }]}>
              <Ionicons name={itinerary.icon as any} size={22} color={itinerary.color} />
            </View>
            <View style={previewStyles.info}>
              <Text style={previewStyles.name}>{itinerary.name}</Text>
              <View style={previewStyles.badges}>
                <View style={previewStyles.badge}>
                  <Ionicons name="calendar-outline" size={10} color={Colors.frost} />
                  <Text style={previewStyles.badgeText}>{itinerary.duration} days</Text>
                </View>
                <View style={previewStyles.badge}>
                  <Ionicons name="speedometer-outline" size={10} color={Colors.frost} />
                  <Text style={previewStyles.badgeText}>{itinerary.totalMiles} mi</Text>
                </View>
                <View style={[previewStyles.badge, { borderColor: Colors.auroraGreen + "30" }]}>
                  <Text style={[previewStyles.badgeText, { color: Colors.auroraGreen }]}>${itinerary.totalCost}</Text>
                </View>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
          </View>
          <Text style={previewStyles.desc} numberOfLines={2}>{itinerary.description}</Text>
          <View style={previewStyles.highlights}>
            {itinerary.highlights.slice(0, 3).map((h) => (
              <View key={h} style={previewStyles.highlightChip}>
                <Text style={previewStyles.highlightText}>{h}</Text>
              </View>
            ))}
            {itinerary.highlights.length > 3 && (
              <View style={previewStyles.highlightChip}>
                <Text style={previewStyles.highlightText}>+{itinerary.highlights.length - 3}</Text>
              </View>
            )}
          </View>
          <View style={previewStyles.bestRow}>
            <Ionicons name="time-outline" size={10} color={Colors.frost} />
            <Text style={previewStyles.bestText}>{itinerary.bestMonths}</Text>
          </View>
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

const previewStyles = StyleSheet.create({
  card: { padding: 14, gap: 8, marginBottom: 10, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: { width: 46, height: 46, borderRadius: 15, justifyContent: "center", alignItems: "center" },
  info: { flex: 1, gap: 4 },
  name: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow },
  badges: { flexDirection: "row", gap: 6 },
  badge: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder },
  badgeText: { fontFamily: "DMSans_500Medium", fontSize: 10, color: Colors.frost },
  desc: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, lineHeight: 17 },
  highlights: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  highlightChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: Colors.auroraGreen + "10", borderWidth: 1, borderColor: Colors.auroraGreen + "15" },
  highlightText: { fontFamily: "DMSans_400Regular", fontSize: 9, color: Colors.auroraGreen },
  bestRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  bestText: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
});

function ItineraryDetail({ itinerary, onBack }: { itinerary: Itinerary; onBack: () => void }) {
  return (
    <View style={detailStyles.container}>
      <View style={detailStyles.header}>
        <Pressable onPress={onBack} style={detailStyles.backBtn}>
          <Ionicons name="chevron-back" size={20} color={Colors.snow} />
        </Pressable>
        <View style={detailStyles.headerInfo}>
          <Text style={detailStyles.name}>{itinerary.name}</Text>
          <Text style={detailStyles.subtitle}>
            {itinerary.duration} days · {itinerary.totalMiles} miles · {itinerary.bestMonths}
          </Text>
        </View>
      </View>

      <Text style={detailStyles.description}>{itinerary.description}</Text>

      <GlassCard style={detailStyles.summaryCard}>
        <View style={detailStyles.summaryRow}>
          <View style={detailStyles.summaryItem}>
            <Ionicons name="calendar-outline" size={16} color={itinerary.color} />
            <Text style={detailStyles.summaryValue}>{itinerary.duration}</Text>
            <Text style={detailStyles.summaryLabel}>Days</Text>
          </View>
          <View style={detailStyles.summaryItem}>
            <Ionicons name="speedometer-outline" size={16} color={itinerary.color} />
            <Text style={detailStyles.summaryValue}>{itinerary.totalMiles}</Text>
            <Text style={detailStyles.summaryLabel}>Miles</Text>
          </View>
          <View style={detailStyles.summaryItem}>
            <Ionicons name="wallet-outline" size={16} color={Colors.auroraGreen} />
            <Text style={[detailStyles.summaryValue, { color: Colors.auroraGreen }]}>${itinerary.totalCost}</Text>
            <Text style={detailStyles.summaryLabel}>Total Cost</Text>
          </View>
          <View style={detailStyles.summaryItem}>
            <Ionicons name="car-outline" size={16} color={Colors.auroraBlue} />
            <Text style={detailStyles.summaryValue}>${itinerary.fuelCost}</Text>
            <Text style={detailStyles.summaryLabel}>Fuel</Text>
          </View>
        </View>
      </GlassCard>

      <CostBreakdown itinerary={itinerary} />

      <Text style={detailStyles.sectionTitle}>Day-by-Day Itinerary</Text>
      <Text style={detailStyles.sectionSub}>Tap a day to see the full schedule</Text>

      {itinerary.days.map((day, i) => (
        <DayCard key={day.id} day={day} itineraryColor={itinerary.color} index={i} />
      ))}

      <GlassCard style={detailStyles.highlightsCard}>
        <Text style={detailStyles.highlightsTitle}>Trip Highlights</Text>
        {itinerary.highlights.map((h) => (
          <View key={h} style={detailStyles.highlightRow}>
            <Ionicons name="star-outline" size={11} color={itinerary.color} />
            <Text style={detailStyles.highlightText}>{h}</Text>
          </View>
        ))}
      </GlassCard>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  container: { gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder, justifyContent: "center", alignItems: "center" },
  headerInfo: { flex: 1, gap: 2 },
  name: { fontFamily: "Outfit_700Bold", fontSize: 22, color: Colors.snow },
  subtitle: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  description: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost, lineHeight: 20 },
  summaryCard: { padding: 14 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  summaryItem: { alignItems: "center", gap: 3 },
  summaryValue: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow },
  summaryLabel: { fontFamily: "DMSans_400Regular", fontSize: 9, color: Colors.frost },
  sectionTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 16, color: Colors.snow, marginTop: 4 },
  sectionSub: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, marginTop: -8 },
  highlightsCard: { padding: 14, gap: 6 },
  highlightsTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  highlightRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 3 },
  highlightText: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.snow },
});

interface Props {
  onBack?: () => void;
}

export function ItineraryBuilder({ onBack }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedItinerary = selectedId ? ITINERARIES.find((i) => i.id === selectedId) : null;

  if (selectedItinerary) {
    return (
      <ItineraryDetail
        itinerary={selectedItinerary}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(300)} style={styles.container}>
      <Text style={styles.sectionTitle}>Suggested Itineraries</Text>
      <Text style={styles.sectionSub}>
        {ITINERARIES.length} pre-built trips · 3 to 14 days
      </Text>

      {ITINERARIES.map((itin, i) => (
        <ItineraryPreviewCard
          key={itin.id}
          itinerary={itin}
          onSelect={() => setSelectedId(itin.id)}
          index={i}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  sectionTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 16, color: Colors.snow },
  sectionSub: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, marginTop: -8 },
});
