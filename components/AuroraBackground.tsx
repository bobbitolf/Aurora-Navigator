import { useEffect } from "react";
import { StyleSheet, View, Dimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";

const { width, height } = Dimensions.get("window");

function AuroraOrb({ color, size, startX, startY, delay, duration }: {
  color: string;
  size: number;
  startX: number;
  startY: number;
  delay: number;
  duration: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + progress.value * 0.2,
    transform: [
      { translateX: startX + progress.value * 80 - 40 },
      { translateY: startY + progress.value * 50 - 25 },
      { scale: 0.9 + progress.value * 0.3 },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        animatedStyle,
      ]}
    >
      <LinearGradient
        colors={["transparent", color + "35", color + "18", "transparent"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
      />
    </Animated.View>
  );
}

export function AuroraBackground({ children }: { children?: React.ReactNode }) {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.midnight, "#0D1525", Colors.arcticNight]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <AuroraOrb color={Colors.auroraGreen} size={width * 1.4} startX={-width * 0.3} startY={-height * 0.15} delay={0} duration={9000} />
      <AuroraOrb color={Colors.auroraPurple} size={width * 1.1} startX={width * 0.1} startY={height * 0.05} delay={2000} duration={11000} />
      <AuroraOrb color={Colors.auroraBlue} size={width * 0.9} startX={-width * 0.1} startY={height * 0.25} delay={4000} duration={7000} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.midnight,
    overflow: "hidden",
  },
});
