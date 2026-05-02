import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";

interface InlineCalendarProps {
  startDate: Date | null;
  endDate: Date | null;
  onChange: (start: Date | null, end: Date | null) => void;
  accent?: string;
}

export function InlineCalendar({ startDate, endDate, onChange, accent = Colors.auroraGreen }: InlineCalendarProps) {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const [cursor, setCursor] = useState<Date>(() => {
    const d = startDate ?? today;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const monthLabel = cursor.toLocaleString("default", { month: "long", year: "numeric" });
  const firstWeekday = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();

  const cells: Array<Date | null> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let i = 1; i <= daysInMonth; i++) cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), i));
  while (cells.length % 7 !== 0) cells.push(null);

  function tap(d: Date) {
    if (d < today) return;
    if (!startDate || (startDate && endDate)) {
      onChange(d, null);
    } else if (startDate && !endDate) {
      if (d <= startDate) {
        onChange(d, null);
      } else {
        onChange(startDate, d);
      }
    }
  }

  function isSelectedRange(d: Date): "start" | "end" | "in" | "none" {
    if (!startDate) return "none";
    if (sameDay(d, startDate)) return "start";
    if (endDate && sameDay(d, endDate)) return "end";
    if (endDate && d > startDate && d < endDate) return "in";
    return "none";
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AnimatedPressable
          onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
          style={styles.iconBtn}
        >
          <Ionicons name="chevron-back" size={16} color={Colors.snow} />
        </AnimatedPressable>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <AnimatedPressable
          onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
          style={styles.iconBtn}
        >
          <Ionicons name="chevron-forward" size={16} color={Colors.snow} />
        </AnimatedPressable>
      </View>
      <View style={styles.weekRow}>
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <Text key={i} style={styles.weekday}>{d}</Text>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={styles.cell} />;
          const sel = isSelectedRange(d);
          const isPast = d < today;
          return (
            <AnimatedPressable
              key={i}
              onPress={() => tap(d)}
              haptic="none"
              disabled={isPast}
              style={[styles.cell, sel === "in" && { backgroundColor: accent + "26" }]}
            >
              <View
                style={[
                  styles.cellInner,
                  (sel === "start" || sel === "end") && { backgroundColor: accent },
                ]}
              >
                <Text
                  style={[
                    styles.cellText,
                    isPast && { color: Colors.glassBorder },
                    (sel === "start" || sel === "end") && { color: Colors.midnight, fontFamily: "Outfit_700Bold" },
                  ]}
                >
                  {d.getDate()}
                </Text>
              </View>
            </AnimatedPressable>
          );
        })}
      </View>
    </View>
  );
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.glass,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 12,
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  iconBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: Colors.glassBorder },
  monthLabel: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 14 },
  weekRow: { flexDirection: "row", justifyContent: "space-around", marginBottom: 4 },
  weekday: { width: `${100 / 7}%`, textAlign: "center", fontFamily: "DMSans_600SemiBold", color: Colors.frost, fontSize: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  cellInner: { width: "82%", aspectRatio: 1, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  cellText: { fontFamily: "DMSans_500Medium", color: Colors.snow, fontSize: 13 },
});
