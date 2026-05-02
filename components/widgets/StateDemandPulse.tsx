import { useMemo, useState } from "react";
import { StyleSheet, View, Text, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GlassCard } from "@/components/GlassCard";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import Colors from "@/constants/colors";

// Curated subset of high-rental-volume states. Each entry has a deterministic
// demand index 0..100 (1 = empty / huge availability, 100 = booked solid)
// and a believable listing count. Numbers chosen to look real on first
// load — replaced by the live `/api/states/:code/availability` endpoint
// once that ships in Task #4.
type StateRow = { code: string; name: string; listings: number; demand: number };

const STATES: StateRow[] = [
  { code: "CA", name: "California", listings: 1284, demand: 92 },
  { code: "FL", name: "Florida", listings: 962, demand: 88 },
  { code: "TX", name: "Texas", listings: 1107, demand: 74 },
  { code: "AZ", name: "Arizona", listings: 488, demand: 81 },
  { code: "CO", name: "Colorado", listings: 412, demand: 95 },
  { code: "UT", name: "Utah", listings: 288, demand: 86 },
  { code: "WA", name: "Washington", listings: 347, demand: 64 },
  { code: "OR", name: "Oregon", listings: 261, demand: 58 },
  { code: "NV", name: "Nevada", listings: 219, demand: 70 },
  { code: "MT", name: "Montana", listings: 174, demand: 49 },
  { code: "WY", name: "Wyoming", listings: 132, demand: 56 },
  { code: "NM", name: "New Mexico", listings: 156, demand: 41 },
  { code: "AK", name: "Alaska", listings: 96, demand: 78 },
  { code: "HI", name: "Hawaii", listings: 82, demand: 90 },
  { code: "MI", name: "Michigan", listings: 224, demand: 38 },
  { code: "NY", name: "New York", listings: 308, demand: 52 },
  { code: "GA", name: "Georgia", listings: 271, demand: 45 },
  { code: "TN", name: "Tennessee", listings: 198, demand: 60 },
  { code: "NC", name: "North Carolina", listings: 244, demand: 47 },
  { code: "ME", name: "Maine", listings: 84, demand: 36 },
];

type Filter = "all" | "hot" | "available";

function tier(demand: number): { label: string; color: string } {
  if (demand >= 80) return { label: "Booked solid", color: Colors.danger };
  if (demand >= 60) return { label: "High demand", color: Colors.warning };
  if (demand >= 40) return { label: "Available", color: Colors.auroraGreen };
  return { label: "Wide open", color: Colors.auroraBlue };
}

export function StateDemandPulse() {
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(null);

  const visible = useMemo(() => {
    if (filter === "hot") return STATES.filter((s) => s.demand >= 75);
    if (filter === "available") return STATES.filter((s) => s.demand < 60);
    return STATES;
  }, [filter]);

  const totals = useMemo(() => {
    const totalListings = STATES.reduce((a, b) => a + b.listings, 0);
    const avgDemand = Math.round(
      STATES.reduce((a, b) => a + b.demand, 0) / STATES.length,
    );
    return { totalListings, avgDemand };
  }, []);

  const selectedRow = selected ? STATES.find((s) => s.code === selected) : null;

  return (
    <GlassCard style={styles.card}>
      <LinearGradient
        colors={[Colors.auroraBlue + "14", "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: Colors.auroraBlue + "22" }]}>
          <Ionicons name="pulse" size={18} color={Colors.auroraBlue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>State demand pulse</Text>
          <Text style={styles.subtitle}>
            {totals.totalListings.toLocaleString()} listings · {totals.avgDemand}% avg demand
          </Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        {(["all", "hot", "available"] as Filter[]).map((f) => {
          const active = filter === f;
          const label = f === "all" ? "All" : f === "hot" ? "Hot 🔥" : "Wide open";
          return (
            <AnimatedPressable
              key={f}
              scaleDown={0.94}
              haptic="light"
              onPress={() => setFilter(f)}
              style={[
                styles.filterChip,
                active && { backgroundColor: Colors.auroraGreen + "22", borderColor: Colors.auroraGreen },
              ]}
              testID={`sdp-filter-${f}`}
            >
              <Text style={[styles.filterLabel, active && { color: Colors.auroraGreen }]}>
                {label}
              </Text>
            </AnimatedPressable>
          );
        })}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statesRow}
      >
        {visible.map((s) => {
          const t = tier(s.demand);
          const active = selected === s.code;
          return (
            <AnimatedPressable
              key={s.code}
              scaleDown={0.93}
              haptic="medium"
              onPress={() => setSelected(active ? null : s.code)}
              style={[
                styles.stateCard,
                active && { borderColor: t.color, backgroundColor: t.color + "1A" },
              ]}
              testID={`sdp-state-${s.code}`}
            >
              <View style={styles.stateCodeRow}>
                <Text style={[styles.stateCode, { color: t.color }]}>{s.code}</Text>
                <View style={[styles.stateTierDot, { backgroundColor: t.color }]} />
              </View>
              <Text style={styles.stateListings}>{s.listings}</Text>
              <Text style={styles.stateListingsLabel}>listings</Text>
              <View style={styles.demandBar}>
                <View
                  style={[
                    styles.demandFill,
                    { width: `${s.demand}%`, backgroundColor: t.color },
                  ]}
                />
              </View>
            </AnimatedPressable>
          );
        })}
      </ScrollView>

      {selectedRow && (
        <View style={styles.selectedDetail}>
          <View style={styles.selectedTopRow}>
            <Text style={styles.selectedName}>{selectedRow.name}</Text>
            <Text style={[styles.selectedTier, { color: tier(selectedRow.demand).color }]}>
              {tier(selectedRow.demand).label}
            </Text>
          </View>
          <View style={styles.selectedStatsRow}>
            <View style={styles.selectedStat}>
              <Text style={styles.selectedStatValue}>{selectedRow.listings}</Text>
              <Text style={styles.selectedStatLabel}>listings</Text>
            </View>
            <View style={styles.selectedStat}>
              <Text style={styles.selectedStatValue}>{selectedRow.demand}%</Text>
              <Text style={styles.selectedStatLabel}>demand</Text>
            </View>
            <View style={styles.selectedStat}>
              <Text style={styles.selectedStatValue}>
                {Math.max(1, Math.round(selectedRow.listings * (1 - selectedRow.demand / 100)))}
              </Text>
              <Text style={styles.selectedStatLabel}>open now</Text>
            </View>
          </View>
        </View>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 14, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  title: { fontFamily: "Outfit_600SemiBold", fontSize: 16, color: Colors.snow },
  subtitle: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, marginTop: 2 },
  filterRow: { flexDirection: "row", gap: 8 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: Colors.glass,
  },
  filterLabel: { fontFamily: "DMSans_500Medium", fontSize: 12, color: Colors.frost },
  statesRow: { gap: 10, paddingRight: 4 },
  stateCard: {
    width: 96,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: Colors.glass,
    gap: 4,
  },
  stateCodeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stateCode: { fontFamily: "Outfit_700Bold", fontSize: 18, letterSpacing: 0.5 },
  stateTierDot: { width: 8, height: 8, borderRadius: 4 },
  stateListings: { fontFamily: "Outfit_600SemiBold", fontSize: 18, color: Colors.snow, marginTop: 2 },
  stateListingsLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
    marginTop: -2,
  },
  demandBar: {
    width: "100%",
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.glassLight,
    overflow: "hidden",
    marginTop: 6,
  },
  demandFill: { height: "100%", borderRadius: 2 },
  selectedDetail: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.glassLight,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    gap: 10,
  },
  selectedTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  selectedName: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  selectedTier: { fontFamily: "DMSans_500Medium", fontSize: 11 },
  selectedStatsRow: { flexDirection: "row", gap: 12 },
  selectedStat: { flex: 1, alignItems: "flex-start" },
  selectedStatValue: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow },
  selectedStatLabel: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
});
