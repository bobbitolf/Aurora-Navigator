import { ComponentProps, useMemo, useState } from "react";
import { StyleSheet, View, Text, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard } from "@/components/GlassCard";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import Colors, { CategoryColors } from "@/constants/colors";

type MdiName = ComponentProps<typeof MaterialCommunityIcons>["name"];
type CategoryKey = keyof typeof CATEGORY_PROFILE;

// Index 0..100 by month (Jan = 0). Higher = more expensive / busier.
// Curated to match real US rental seasonality patterns.
const CATEGORY_PROFILE: Record<
  string,
  { label: string; icon: MdiName; index: number[] }
> = {
  rv: {
    label: "RVs",
    icon: "rv-truck",
    index: [22, 28, 38, 52, 74, 92, 99, 95, 70, 48, 30, 36],
  },
  boat: {
    label: "Boats",
    icon: "sail-boat",
    index: [12, 14, 22, 42, 70, 95, 99, 92, 64, 36, 18, 14],
  },
  motor: {
    label: "Cars",
    icon: "car-sports",
    index: [50, 48, 55, 60, 65, 78, 88, 92, 70, 60, 64, 80],
  },
  jeep: {
    label: "Jeeps",
    icon: "car-pickup",
    index: [38, 40, 50, 64, 78, 88, 95, 92, 78, 70, 48, 42],
  },
  snowmobile: {
    label: "Snow",
    icon: "snowflake",
    index: [99, 92, 75, 35, 12, 6, 4, 5, 14, 30, 70, 96],
  },
  trailer: {
    label: "Trailers",
    icon: "truck-trailer",
    index: [30, 32, 42, 56, 72, 85, 90, 88, 70, 54, 38, 36],
  },
  equipment: {
    label: "Equipment",
    icon: "tractor",
    index: [40, 42, 58, 72, 85, 90, 88, 85, 80, 72, 56, 44],
  },
};

const MONTH_LABELS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTH_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function indexToColor(value: number, accent: string): string {
  // value 0..100 → opacity ramp on accent
  const opacity = Math.max(0.06, Math.min(0.85, value / 100));
  // Convert opacity to two-digit hex.
  const hex = Math.round(opacity * 255)
    .toString(16)
    .padStart(2, "0");
  return accent + hex;
}

export function SeasonalPriceIndex() {
  const [category, setCategory] = useState<CategoryKey>("rv");
  const profile = CATEGORY_PROFILE[category];
  const accent = CategoryColors[category] ?? Colors.auroraGreen;

  const stats = useMemo(() => {
    const idx = profile.index;
    let minI = 0;
    let maxI = 0;
    for (let i = 1; i < idx.length; i++) {
      if (idx[i] < idx[minI]) minI = i;
      if (idx[i] > idx[maxI]) maxI = i;
    }
    const avg = idx.reduce((a, b) => a + b, 0) / idx.length;
    const savings = Math.round(((idx[maxI] - idx[minI]) / Math.max(1, avg)) * 100);
    return { minI, maxI, savings };
  }, [profile.index]);

  return (
    <GlassCard style={styles.card}>
      <LinearGradient
        colors={[accent + "14", "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: accent + "22" }]}>
          <Ionicons name="trending-up" size={18} color={accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>When to book</Text>
          <Text style={styles.subtitle}>Seasonal demand index, lower = cheaper</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRow}
      >
        {(Object.keys(CATEGORY_PROFILE) as CategoryKey[]).map((key) => {
          const c = CategoryColors[key] ?? Colors.auroraGreen;
          const active = category === key;
          return (
            <AnimatedPressable
              key={key}
              scaleDown={0.94}
              haptic="light"
              onPress={() => setCategory(key)}
              style={[
                styles.catChip,
                active && { backgroundColor: c + "22", borderColor: c },
              ]}
              testID={`spi-cat-${key}`}
            >
              <MaterialCommunityIcons
                name={CATEGORY_PROFILE[key].icon}
                size={14}
                color={active ? c : Colors.frost}
              />
              <Text style={[styles.catLabel, active && { color: c }]}>
                {CATEGORY_PROFILE[key].label}
              </Text>
            </AnimatedPressable>
          );
        })}
      </ScrollView>

      <View style={styles.heatmap}>
        {profile.index.map((v, i) => {
          const isMin = i === stats.minI;
          const isMax = i === stats.maxI;
          return (
            <View key={i} style={styles.heatCol}>
              <View
                style={[
                  styles.heatCell,
                  { backgroundColor: indexToColor(v, accent) },
                  isMax && { borderWidth: 1, borderColor: accent },
                ]}
              >
                {isMin && <View style={[styles.heatDot, { backgroundColor: Colors.success }]} />}
              </View>
              <Text
                style={[
                  styles.heatMonth,
                  isMin && { color: Colors.success },
                  isMax && { color: accent },
                ]}
              >
                {MONTH_LABELS[i]}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.success }]} />
          <Text style={styles.legendLabel}>
            Cheapest:{" "}
            <Text style={[styles.legendValue, { color: Colors.success }]}>
              {MONTH_FULL[stats.minI]}
            </Text>
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: accent }]} />
          <Text style={styles.legendLabel}>
            Peak:{" "}
            <Text style={[styles.legendValue, { color: accent }]}>{MONTH_FULL[stats.maxI]}</Text>
          </Text>
        </View>
      </View>

      <View style={[styles.savingsBanner, { borderColor: Colors.success + "55" }]}>
        <Ionicons name="cash-outline" size={14} color={Colors.success} />
        <Text style={styles.savingsText}>
          Book in <Text style={{ color: Colors.success }}>{MONTH_FULL[stats.minI]}</Text> to save up
          to <Text style={{ color: Colors.success }}>~{stats.savings}%</Text>
        </Text>
      </View>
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
  catRow: { gap: 8, paddingRight: 4 },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: Colors.glass,
  },
  catLabel: { fontFamily: "DMSans_500Medium", fontSize: 11, color: Colors.frost },
  heatmap: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 4,
  },
  heatCol: { flex: 1, alignItems: "center", gap: 4 },
  heatCell: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 8,
    backgroundColor: Colors.glass,
    justifyContent: "flex-end",
    alignItems: "flex-end",
    padding: 3,
  },
  heatDot: { width: 6, height: 6, borderRadius: 3 },
  heatMonth: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.frost,
  },
  legendRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  legendValue: { fontFamily: "DMSans_500Medium" },
  savingsBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: Colors.success + "10",
  },
  savingsText: { flex: 1, fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.snow },
});
