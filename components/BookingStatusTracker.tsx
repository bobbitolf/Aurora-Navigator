import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  useAnimatedProps,
} from "react-native-reanimated";
import { useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import type { BookingStatus } from "@/lib/types";

const STATUSES: { key: BookingStatus; label: string; icon: string }[] = [
  { key: "confirmed", label: "Confirmed", icon: "checkmark-circle-outline" },
  { key: "pickup", label: "Pickup", icon: "key-outline" },
  { key: "on_road", label: "On Road", icon: "car-outline" },
  { key: "return", label: "Return", icon: "flag-outline" },
  { key: "completed", label: "Done", icon: "trophy-outline" },
];

function getStatusIndex(status: BookingStatus): number {
  return STATUSES.findIndex((s) => s.key === status);
}

export function BookingStatusTracker({ status }: { status: BookingStatus }) {
  const activeIndex = getStatusIndex(status);
  const progressWidth = useSharedValue(0);

  useEffect(() => {
    const targetPercent = activeIndex / (STATUSES.length - 1);
    progressWidth.value = withTiming(targetPercent * 100, {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    });
  }, [activeIndex]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%` as any,
  }));

  return (
    <GlassCard style={styles.container}>
      <Text style={styles.title}>Trip Status</Text>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, barStyle]}>
          <LinearGradient
            colors={[Colors.auroraGreen, Colors.auroraBlue, Colors.auroraPurple]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
      <View style={styles.stepsRow}>
        {STATUSES.map((step, i) => {
          const isActive = i <= activeIndex;
          const isCurrent = i === activeIndex;
          return (
            <View key={step.key} style={styles.step}>
              <View
                style={[
                  styles.stepDot,
                  isActive && styles.stepDotActive,
                  isCurrent && styles.stepDotCurrent,
                ]}
              >
                <Ionicons
                  name={step.icon as any}
                  size={14}
                  color={isActive ? Colors.midnight : Colors.frost}
                />
              </View>
              <Text style={[styles.stepLabel, isActive && styles.stepLabelActive]}>
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 18,
    gap: 14,
  },
  title: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.glacier,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 3,
    overflow: "hidden",
  },
  stepsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  step: {
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  stepDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.glacier,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  stepDotActive: {
    backgroundColor: Colors.auroraGreen,
  },
  stepDotCurrent: {
    borderColor: Colors.auroraGreen,
    borderWidth: 2,
  },
  stepLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
    textAlign: "center",
  },
  stepLabelActive: {
    color: Colors.auroraGreen,
    fontFamily: "DMSans_500Medium",
  },
});
