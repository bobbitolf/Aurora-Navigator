import { useEffect } from "react";
import { StyleSheet, View, Dimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolateColor,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";

const { width, height } = Dimensions.get("window");

export function AuroraBackground({ children }: { children?: React.ReactNode }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, []);

  const animatedStyle1 = useAnimatedStyle(() => ({
    opacity: 0.4 + progress.value * 0.3,
    transform: [
      { translateX: -50 + progress.value * 100 },
      { translateY: -30 + progress.value * 60 },
      { scale: 1 + progress.value * 0.2 },
    ],
  }));

  const animatedStyle2 = useAnimatedStyle(() => ({
    opacity: 0.3 + (1 - progress.value) * 0.3,
    transform: [
      { translateX: 50 - progress.value * 100 },
      { translateY: 30 - progress.value * 60 },
      { scale: 1.2 - progress.value * 0.2 },
    ],
  }));

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.midnight, Colors.arcticNight, Colors.glacier]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <Animated.View style={[styles.auroraOrb1, animatedStyle1]}>
        <LinearGradient
          colors={["transparent", Colors.auroraGreen + "40", "transparent"]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>
      <Animated.View style={[styles.auroraOrb2, animatedStyle2]}>
        <LinearGradient
          colors={["transparent", Colors.auroraPurple + "30", "transparent"]}
          style={StyleSheet.absoluteFill}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
        />
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.midnight,
  },
  auroraOrb1: {
    position: "absolute",
    width: width * 1.5,
    height: height * 0.5,
    top: -height * 0.1,
    left: -width * 0.25,
    borderRadius: width,
  },
  auroraOrb2: {
    position: "absolute",
    width: width * 1.2,
    height: height * 0.4,
    top: height * 0.15,
    right: -width * 0.2,
    borderRadius: width,
  },
});
