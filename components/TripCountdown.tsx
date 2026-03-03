import { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";

interface CountdownProps {
  targetDate: string;
  label: string;
}

function calculateTimeLeft(target: string) {
  const diff = new Date(target).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withSequence(
      withTiming(1.05, { duration: 200, easing: Easing.out(Easing.ease) }),
      withTiming(1, { duration: 200, easing: Easing.in(Easing.ease) }),
    );
  }, [value]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={styles.unitContainer}>
      <Animated.View style={[styles.unitBox, animStyle]}>
        <LinearGradient
          colors={[Colors.auroraGreen + "25", Colors.auroraBlue + "15"]}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.unitValue}>{String(value).padStart(2, "0")}</Text>
      </Animated.View>
      <Text style={styles.unitLabel}>{label}</Text>
    </View>
  );
}

export function TripCountdown({ targetDate, label }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft(targetDate));
  const glowOpacity = useSharedValue(0.3);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetDate));
    }, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  useEffect(() => {
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.6, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.3, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, []);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <GlassCard style={styles.container}>
      <Animated.View style={[styles.glowBg, glowStyle]}>
        <LinearGradient
          colors={[Colors.auroraGreen + "20", Colors.auroraPurple + "15", Colors.auroraBlue + "20"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.unitsRow}>
        <CountdownUnit value={timeLeft.days} label="Days" />
        <Text style={styles.separator}>:</Text>
        <CountdownUnit value={timeLeft.hours} label="Hours" />
        <Text style={styles.separator}>:</Text>
        <CountdownUnit value={timeLeft.minutes} label="Min" />
        <Text style={styles.separator}>:</Text>
        <CountdownUnit value={timeLeft.seconds} label="Sec" />
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: "center",
    overflow: "hidden",
  },
  glowBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
  },
  label: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.auroraGreen,
    marginBottom: 14,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  unitsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  unitContainer: {
    alignItems: "center",
    gap: 6,
  },
  unitBox: {
    width: 58,
    height: 62,
    borderRadius: 12,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  unitValue: {
    fontFamily: "Outfit_700Bold",
    fontSize: 26,
    color: Colors.snow,
  },
  unitLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  separator: {
    fontFamily: "Outfit_700Bold",
    fontSize: 22,
    color: Colors.frost,
    marginBottom: 18,
  },
});
