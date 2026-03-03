import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import type { ActivityItem } from "@/lib/types";

function formatRelativeTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

interface ActivityFeedProps {
  activities: ActivityItem[];
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <GlassCard style={styles.container}>
      <Text style={styles.title}>Recent Activity</Text>
      {activities.slice(0, 5).map((item, i) => (
        <Animated.View
          key={item.id}
          entering={FadeInDown.delay(i * 80).duration(400)}
          style={[styles.row, i < activities.length - 1 && styles.rowBorder]}
        >
          <View style={[styles.iconWrap, { backgroundColor: item.color + "18" }]}>
            <Ionicons name={item.icon as any} size={16} color={item.color} />
          </View>
          <View style={styles.textWrap}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text style={styles.itemDesc}>{item.description}</Text>
          </View>
          <Text style={styles.timeText}>{formatRelativeTime(item.timestamp)}</Text>
        </Animated.View>
      ))}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  title: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.glassBorder,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    color: Colors.snow,
  },
  itemDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  timeText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
});
