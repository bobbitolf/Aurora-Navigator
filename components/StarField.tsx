import { useEffect, useMemo } from "react";
import { StyleSheet, Dimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";

const { width, height } = Dimensions.get("window");

interface StarProps {
  x: number;
  y: number;
  size: number;
  delay: number;
  drift: number;
}

function Star({ x, y, size, delay, drift }: StarProps) {
  const opacity = useSharedValue(0.15);
  const translateY = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 2000 + Math.random() * 2000, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
    translateY.value = withDelay(
      delay,
      withRepeat(
        withTiming(drift, { duration: 8000 + Math.random() * 6000, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: "#fff",
        },
        animatedStyle,
      ]}
    />
  );
}

export function StarField({ count = 40 }: { count?: number }) {
  const stars = useMemo(() => {
    const result: StarProps[] = [];
    for (let i = 0; i < count; i++) {
      result.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 1 + Math.random() * 2.5,
        delay: Math.random() * 3000,
        drift: (Math.random() - 0.5) * 20,
      });
    }
    return result;
  }, [count]);

  return (
    <>
      {stars.map((star, i) => (
        <Star key={i} {...star} />
      ))}
    </>
  );
}
