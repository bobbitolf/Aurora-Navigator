import { useEffect } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing } from "react-native-reanimated";
import Colors from "@/constants/colors";
import type { AlaskaRoute } from "@/lib/routes-data";
import { POI_ICONS } from "@/lib/routes-data";

interface Props {
  routes: AlaskaRoute[];
  selectedRouteId: string | null;
  onSelectRoute: (id: string) => void;
  showPOIs: boolean;
  showGasStations: boolean;
}

function RouteLineSVG({ route, isSelected, onPress }: { route: AlaskaRoute; isSelected: boolean; onPress: () => void }) {
  const lineOpacity = useSharedValue(0);

  useEffect(() => {
    lineOpacity.value = withDelay(
      100,
      withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }),
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: lineOpacity.value,
  }));

  return (
    <Pressable onPress={onPress}>
      <Animated.View style={[styles.routeLine, animStyle]}>
        <LinearGradient
          colors={[route.color + (isSelected ? "40" : "15"), route.color + (isSelected ? "20" : "08")]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.routeLineContent}>
          <View style={[styles.routeLineDot, { backgroundColor: route.color }]} />
          <View style={[styles.routeLineBar, { backgroundColor: isSelected ? route.color : route.color + "60" }]} />
          <View style={[styles.routeLineDot, { backgroundColor: route.color }]} />
        </View>
        <View style={styles.routeLineLabels}>
          <Text style={[styles.routeLineCity, isSelected && { color: route.color }]}>{route.from}</Text>
          <Text style={styles.routeLineDist}>{route.distance} mi</Text>
          <Text style={[styles.routeLineCity, isSelected && { color: route.color }]}>{route.to}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

export function RouteMap({ routes, selectedRouteId, onSelectRoute, showPOIs, showGasStations }: Props) {
  const selectedRoute = routes.find((r) => r.id === selectedRouteId);

  return (
    <View style={styles.webMapContainer}>
      <LinearGradient
        colors={[Colors.arcticNight, Colors.midnight]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.mapHeader}>
        <Ionicons name="map-outline" size={20} color={Colors.auroraGreen} />
        <Text style={styles.mapTitle}>Alaska Highway Network</Text>
      </View>

      <View style={styles.routeLines}>
        {routes.map((route) => (
          <RouteLineSVG
            key={route.id}
            route={route}
            isSelected={route.id === selectedRouteId}
            onPress={() => onSelectRoute(route.id)}
          />
        ))}
      </View>

      {selectedRoute && showPOIs && (
        <View style={styles.poiPreview}>
          <Text style={styles.poiPreviewTitle}>Points of Interest</Text>
          <View style={styles.poiDots}>
            {selectedRoute.pois.slice(0, 4).map((poi) => {
              const poiStyle = POI_ICONS[poi.type] || { icon: "location-outline", color: Colors.frost };
              return (
                <View key={poi.name} style={styles.poiDot}>
                  <Ionicons name={poiStyle.icon as any} size={10} color={poiStyle.color} />
                  <Text style={styles.poiDotText} numberOfLines={1}>{poi.name}</Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {selectedRoute && showGasStations && (
        <View style={styles.gasPreview}>
          <Ionicons name="car-outline" size={12} color={Colors.auroraGreen} />
          <Text style={styles.gasPreviewText}>{selectedRoute.gasStations.length} gas stations along route</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  webMapContainer: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 16,
    gap: 12,
    minHeight: 300,
  },
  mapHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mapTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  routeLines: {
    gap: 6,
  },
  routeLine: {
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: "hidden",
    gap: 6,
  },
  routeLineContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  routeLineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  routeLineBar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  routeLineLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  routeLineCity: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.frost,
  },
  routeLineDist: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
    opacity: 0.7,
  },
  poiPreview: {
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.glassBorder,
  },
  poiPreviewTitle: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: Colors.frost,
  },
  poiDots: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  poiDot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.glass,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  poiDotText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
    maxWidth: 70,
  },
  gasPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  gasPreviewText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
});
