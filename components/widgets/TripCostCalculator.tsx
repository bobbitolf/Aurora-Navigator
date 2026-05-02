import { ComponentProps, useMemo, useState } from "react";
import { StyleSheet, View, Text, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard } from "@/components/GlassCard";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import Colors, { CategoryColors } from "@/constants/colors";

type MdiName = ComponentProps<typeof MaterialCommunityIcons>["name"];
type CategoryKey = keyof typeof CATEGORY_BASELINE;

const CATEGORY_BASELINE: Record<
  string,
  { label: string; icon: MdiName; pricePerDay: number; mpg: number }
> = {
  rv: { label: "RV", icon: "rv-truck", pricePerDay: 199, mpg: 9 },
  motor: { label: "Auto", icon: "car-sports", pricePerDay: 89, mpg: 26 },
  jeep: { label: "Jeep", icon: "car-pickup", pricePerDay: 139, mpg: 17 },
  boat: { label: "Boat", icon: "sail-boat", pricePerDay: 349, mpg: 4 },
  snowmobile: { label: "Snow", icon: "snowflake", pricePerDay: 159, mpg: 12 },
  trailer: { label: "Trailer", icon: "truck-trailer", pricePerDay: 79, mpg: 0 },
  equipment: { label: "Heavy", icon: "tractor", pricePerDay: 259, mpg: 6 },
};

const FUEL_PRICE_PER_GAL = 3.85;
const SERVICE_FEE_BPS = 1200; // 12%
const TAX_BPS = 850; // 8.5% blended

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function formatCurrency(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function formatCurrencyDetailed(n: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

interface StepperProps {
  label: string;
  value: number;
  step: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
  testID?: string;
}

function Stepper({ label, value, step, min, max, unit, onChange, testID }: StepperProps) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperRow}>
        <AnimatedPressable
          scaleDown={0.88}
          haptic="light"
          onPress={() => onChange(clamp(value - step, min, max))}
          style={styles.stepperBtn}
          testID={testID ? `${testID}-minus` : undefined}
        >
          <Ionicons name="remove" size={18} color={Colors.snow} />
        </AnimatedPressable>
        <View style={styles.stepperValueWrap}>
          <Text style={styles.stepperValue}>{formatCurrency(value)}</Text>
          <Text style={styles.stepperUnit}>{unit}</Text>
        </View>
        <AnimatedPressable
          scaleDown={0.88}
          haptic="light"
          onPress={() => onChange(clamp(value + step, min, max))}
          style={styles.stepperBtn}
          testID={testID ? `${testID}-plus` : undefined}
        >
          <Ionicons name="add" size={18} color={Colors.snow} />
        </AnimatedPressable>
      </View>
    </View>
  );
}

export function TripCostCalculator() {
  const [category, setCategory] = useState<CategoryKey>("rv");
  const [days, setDays] = useState(5);
  const [distance, setDistance] = useState(400);

  const breakdown = useMemo(() => {
    const cat = CATEGORY_BASELINE[category];
    const rentalCents = cat.pricePerDay * days * 100;
    const fuelGals = cat.mpg > 0 ? distance / cat.mpg : 0;
    const fuelCents = Math.round(fuelGals * FUEL_PRICE_PER_GAL * 100);
    const serviceFeeCents = Math.round((rentalCents * SERVICE_FEE_BPS) / 10000);
    const taxableCents = rentalCents + serviceFeeCents;
    const taxCents = Math.round((taxableCents * TAX_BPS) / 10000);
    const totalCents = rentalCents + fuelCents + serviceFeeCents + taxCents;
    return {
      rental: rentalCents / 100,
      fuel: fuelCents / 100,
      serviceFee: serviceFeeCents / 100,
      tax: taxCents / 100,
      total: totalCents / 100,
      perDay: totalCents / 100 / days,
    };
  }, [category, days, distance]);

  const accent = CategoryColors[category] ?? Colors.auroraGreen;

  return (
    <GlassCard style={styles.card}>
      <LinearGradient
        colors={[accent + "18", "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: accent + "22" }]}>
          <Ionicons name="calculator" size={18} color={accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Trip Cost Calculator</Text>
          <Text style={styles.subtitle}>Live estimate including fuel & fees</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRow}
      >
        {(Object.keys(CATEGORY_BASELINE) as CategoryKey[]).map((key) => {
          const cat = CATEGORY_BASELINE[key];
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
              testID={`tcc-cat-${key}`}
            >
              <MaterialCommunityIcons
                name={cat.icon}
                size={16}
                color={active ? c : Colors.frost}
              />
              <Text style={[styles.catLabel, active && { color: c }]}>{cat.label}</Text>
            </AnimatedPressable>
          );
        })}
      </ScrollView>

      <View style={styles.steppers}>
        <Stepper
          label="Days"
          value={days}
          step={1}
          min={1}
          max={30}
          unit="days"
          onChange={setDays}
          testID="tcc-days"
        />
        <Stepper
          label="Distance"
          value={distance}
          step={50}
          min={50}
          max={3000}
          unit="mi"
          onChange={setDistance}
          testID="tcc-distance"
        />
      </View>

      <View style={[styles.totalRow, { borderColor: accent + "33" }]}>
        <View>
          <Text style={styles.totalLabel}>Estimated total</Text>
          <Text style={[styles.totalValue, { color: accent }]} testID="tcc-total">
            ${formatCurrency(breakdown.total)}
          </Text>
        </View>
        <View style={styles.perDay}>
          <Text style={styles.perDayValue}>${formatCurrency(breakdown.perDay)}</Text>
          <Text style={styles.perDayLabel}>per day</Text>
        </View>
      </View>

      <View style={styles.breakdown}>
        <BreakdownRow label="Rental" value={breakdown.rental} dim />
        {breakdown.fuel > 0 && <BreakdownRow label="Fuel" value={breakdown.fuel} dim />}
        <BreakdownRow label="Service fee (12%)" value={breakdown.serviceFee} dim />
        <BreakdownRow label="Est. taxes" value={breakdown.tax} dim />
      </View>
    </GlassCard>
  );
}

function BreakdownRow({ label, value, dim }: { label: string; value: number; dim?: boolean }) {
  return (
    <View style={styles.brkRow}>
      <Text style={[styles.brkLabel, dim && { color: Colors.frost }]}>{label}</Text>
      <Text style={styles.brkValue}>${formatCurrencyDetailed(value)}</Text>
    </View>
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: Colors.glass,
  },
  catLabel: { fontFamily: "DMSans_500Medium", fontSize: 12, color: Colors.frost },
  steppers: { flexDirection: "row", gap: 12 },
  stepper: { flex: 1, gap: 6 },
  stepperLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 12,
    padding: 4,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.glassLight,
    justifyContent: "center",
    alignItems: "center",
  },
  stepperValueWrap: { flex: 1, alignItems: "center" },
  stepperValue: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow },
  stepperUnit: { fontFamily: "DMSans_400Regular", fontSize: 9, color: Colors.frost, marginTop: -2 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 14,
    borderTopWidth: 1,
  },
  totalLabel: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  totalValue: { fontFamily: "Outfit_700Bold", fontSize: 30, marginTop: 2 },
  perDay: { alignItems: "flex-end" },
  perDayValue: { fontFamily: "Outfit_600SemiBold", fontSize: 16, color: Colors.snow },
  perDayLabel: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
  breakdown: { gap: 4 },
  brkRow: { flexDirection: "row", justifyContent: "space-between" },
  brkLabel: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.snow },
  brkValue: { fontFamily: "DMSans_500Medium", fontSize: 12, color: Colors.snow },
});
