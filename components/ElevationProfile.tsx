import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";
import type { ElevationPoint } from "@/lib/routes-data";

interface Props {
  data: ElevationPoint[];
  color: string;
  totalDistance: number;
}

export function ElevationProfile({ data, color, totalDistance }: Props) {
  if (data.length < 2) return null;

  const maxElev = Math.max(...data.map((d) => d.elevation));
  const minElev = Math.min(...data.map((d) => d.elevation));
  const range = maxElev - minElev || 1;
  const chartHeight = 80;
  const chartWidth = 100;

  const points = data.map((d) => ({
    x: (d.mile / totalDistance) * chartWidth,
    y: chartHeight - ((d.elevation - minElev) / range) * (chartHeight - 10),
  }));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Elevation Profile</Text>
      <View style={styles.chartWrapper}>
        <View style={styles.yAxis}>
          <Text style={styles.axisLabel}>{maxElev.toLocaleString()} ft</Text>
          <Text style={styles.axisLabel}>{minElev.toLocaleString()} ft</Text>
        </View>
        <View style={styles.chart}>
          {points.map((point, i) => {
            if (i === 0) return null;
            const prev = points[i - 1];
            const barX = prev.x;
            const barWidth = point.x - prev.x;
            const barHeight = chartHeight - Math.min(prev.y, point.y);
            const opacity = 0.3 + ((data[i].elevation - minElev) / range) * 0.7;

            return (
              <View
                key={i}
                style={[
                  styles.bar,
                  {
                    left: `${barX}%` as any,
                    width: `${barWidth + 0.5}%` as any,
                    height: barHeight,
                    bottom: 0,
                    backgroundColor: color + Math.round(opacity * 60).toString(16).padStart(2, "0"),
                  },
                ]}
              />
            );
          })}

          {data.map((d, i) => {
            const x = points[i].x;
            const y = points[i].y;
            return (
              <View
                key={`dot-${i}`}
                style={[
                  styles.dot,
                  {
                    left: `${x}%` as any,
                    bottom: chartHeight - y - 3,
                    backgroundColor: color,
                  },
                ]}
              />
            );
          })}
        </View>
      </View>
      <View style={styles.xAxis}>
        <Text style={styles.axisLabel}>0 mi</Text>
        <Text style={styles.axisLabel}>{Math.round(totalDistance / 2)} mi</Text>
        <Text style={styles.axisLabel}>{totalDistance} mi</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  title: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.frost,
    marginBottom: 4,
  },
  chartWrapper: {
    flexDirection: "row",
    gap: 6,
  },
  yAxis: {
    justifyContent: "space-between",
    width: 55,
  },
  chart: {
    flex: 1,
    height: 80,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.glassBorder,
    position: "relative",
    overflow: "hidden",
  },
  bar: {
    position: "absolute",
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  dot: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: -3,
  },
  xAxis: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginLeft: 61,
  },
  axisLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
  },
});
