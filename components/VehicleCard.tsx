import { useState } from "react";
import { View, Text, StyleSheet, Pressable, Dimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Easing,
} from "react-native-reanimated";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import type { RVVehicle } from "@/lib/types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH - 40;

export function VehicleCard({ vehicle }: { vehicle: RVVehicle }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const rotation = useSharedValue(0);

  function handleFlip() {
    const target = isFlipped ? 0 : 180;
    rotation.value = withTiming(target, {
      duration: 600,
      easing: Easing.inOut(Easing.cubic),
    });
    setIsFlipped(!isFlipped);
  }

  const frontStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 180], [0, 180]);
    return {
      transform: [{ perspective: 1200 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: "hidden" as const,
      opacity: rotation.value < 90 ? 1 : 0,
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 180], [180, 360]);
    return {
      transform: [{ perspective: 1200 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: "hidden" as const,
      opacity: rotation.value >= 90 ? 1 : 0,
    };
  });

  const typeLabels: Record<string, string> = {
    class_a: "Class A",
    class_c: "Class C",
    truck_camper: "Truck Camper",
    campervan: "Campervan",
  };

  return (
    <Pressable onPress={handleFlip} style={styles.cardWrapper}>
      <Animated.View style={[styles.card, frontStyle]}>
        <LinearGradient
          colors={[vehicle.accentColor + "15", Colors.arcticNight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, { backgroundColor: vehicle.accentColor + "20" }]}>
            <MaterialCommunityIcons
              name={vehicle.iconName as any}
              size={28}
              color={vehicle.accentColor}
            />
          </View>
          <View style={styles.cardHeaderText}>
            <Text style={styles.vehicleName}>{vehicle.name}</Text>
            <Text style={styles.vehicleType}>
              {vehicle.year} {vehicle.make} · {typeLabels[vehicle.type]}
            </Text>
          </View>
          <View style={styles.priceTag}>
            <Text style={[styles.priceValue, { color: vehicle.accentColor }]}>
              ${vehicle.pricePerDay}
            </Text>
            <Text style={styles.priceUnit}>/day</Text>
          </View>
        </View>

        <View style={styles.quickSpecs}>
          {vehicle.specs.map((spec) => (
            <View key={spec.label} style={styles.specPill}>
              <Ionicons name={spec.icon as any} size={14} color={vehicle.accentColor} />
              <Text style={styles.specPillText}>{spec.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.amenityRow}>
          {vehicle.amenities.slice(0, 4).map((a) => (
            <View key={a} style={styles.amenityChip}>
              <Text style={styles.amenityText}>{a}</Text>
            </View>
          ))}
        </View>

        <View style={styles.flipHint}>
          <Ionicons name="sync-outline" size={12} color={Colors.frost} />
          <Text style={styles.flipHintText}>Tap to see specs</Text>
        </View>
      </Animated.View>

      <Animated.View style={[styles.card, styles.cardBack, backStyle]}>
        <LinearGradient
          colors={[vehicle.accentColor + "12", Colors.arcticNight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.backTitle}>Full Specifications</Text>
        <Text style={[styles.backSubtitle, { color: vehicle.accentColor }]}>
          {vehicle.name}
        </Text>

        <View style={styles.specGrid}>
          {[
            { label: "Model", value: `${vehicle.make} ${vehicle.model}` },
            { label: "Length", value: vehicle.length },
            { label: "Sleeps", value: String(vehicle.sleeps) },
            { label: "Fuel", value: vehicle.fuelType },
            { label: "Transmission", value: vehicle.transmission },
            { label: "Miles Included", value: `${vehicle.mileageIncluded}/day` },
            { label: "Extra Miles", value: `$${vehicle.extraMileRate}/mi` },
            { label: "Daily Rate", value: `$${vehicle.pricePerDay}` },
          ].map((item) => (
            <View key={item.label} style={styles.specRow}>
              <Text style={styles.specLabel}>{item.label}</Text>
              <Text style={styles.specValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.flipHint}>
          <Ionicons name="sync-outline" size={12} color={Colors.frost} />
          <Text style={styles.flipHintText}>Tap to flip back</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    width: CARD_WIDTH,
    height: 230,
  },
  card: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 18,
    overflow: "hidden",
    justifyContent: "space-between",
  },
  cardBack: {
    justifyContent: "flex-start",
    gap: 6,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  cardHeaderText: {
    flex: 1,
    gap: 2,
  },
  vehicleName: {
    fontFamily: "Outfit_700Bold",
    fontSize: 18,
    color: Colors.snow,
  },
  vehicleType: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  priceTag: {
    alignItems: "flex-end",
  },
  priceValue: {
    fontFamily: "Outfit_700Bold",
    fontSize: 22,
  },
  priceUnit: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  quickSpecs: {
    flexDirection: "row",
    gap: 8,
  },
  specPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.glass,
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  specPillText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.snow,
  },
  amenityRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  amenityChip: {
    backgroundColor: Colors.glacier + "40",
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  amenityText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  flipHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  flipHintText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  backTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 16,
    color: Colors.snow,
  },
  backSubtitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    marginBottom: 4,
  },
  specGrid: {
    gap: 6,
  },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.glassBorder,
  },
  specLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  specValue: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.snow,
  },
});
