import { View, Text, StyleSheet } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import Colors from "@/constants/colors";

const ACTIONS = [
  { id: "fleet", label: "Fleet", icon: "rv-truck", family: "material", color: Colors.auroraGreen },
  { id: "route", label: "Routes", icon: "navigate-outline", family: "ionicons", color: Colors.auroraBlue },
  { id: "checklist", label: "Checklist", icon: "checkbox-outline", family: "ionicons", color: Colors.auroraPurple },
  { id: "support", label: "Support", icon: "headset-outline", family: "ionicons", color: Colors.auroraGreen },
] as const;

export function QuickActions() {
  return (
    <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.container}>
      {ACTIONS.map((action) => (
        <AnimatedPressable
          key={action.id}
          onPress={() => {}}
          style={styles.actionBtn}
          scaleDown={0.9}
        >
          <View style={[styles.iconCircle, { backgroundColor: action.color + "15" }]}>
            {action.family === "material" ? (
              <MaterialCommunityIcons name={action.icon as any} size={22} color={action.color} />
            ) : (
              <Ionicons name={action.icon as any} size={22} color={action.color} />
            )}
          </View>
          <Text style={styles.actionLabel}>{action.label}</Text>
        </AnimatedPressable>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionBtn: {
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  actionLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.frost,
  },
});
