import { useRef, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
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

export function RouteMap({ routes, selectedRouteId, onSelectRoute, showPOIs, showGasStations }: Props) {
  const mapRef = useRef<MapView>(null);
  const selectedRoute = routes.find((r) => r.id === selectedRouteId);

  useEffect(() => {
    if (selectedRoute && mapRef.current) {
      const coords = selectedRoute.coordinates.map((c) => ({
        latitude: c.lat,
        longitude: c.lng,
      }));
      mapRef.current.fitToCoordinates(coords, {
        edgePadding: { top: 60, right: 40, bottom: 60, left: 40 },
        animated: true,
      });
    }
  }, [selectedRouteId]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{ latitude: 61.5, longitude: -149.5, latitudeDelta: 5, longitudeDelta: 6 }}
        provider={PROVIDER_DEFAULT}
        mapType="terrain"
        userInterfaceStyle="dark"
      >
        {routes.map((route) => {
          const isSelected = route.id === selectedRouteId;
          return (
            <Polyline
              key={route.id}
              coordinates={route.coordinates.map((c) => ({ latitude: c.lat, longitude: c.lng }))}
              strokeColor={isSelected ? route.color : route.color + "60"}
              strokeWidth={isSelected ? 4 : 2}
              tappable
              onPress={() => onSelectRoute(route.id)}
            />
          );
        })}

        {routes.map((route) => {
          const isSelected = route.id === selectedRouteId;
          const startCoord = route.coordinates[0];
          const endCoord = route.coordinates[route.coordinates.length - 1];
          return [
            <Marker
              key={`${route.id}-start`}
              coordinate={{ latitude: startCoord.lat, longitude: startCoord.lng }}
              onPress={() => onSelectRoute(route.id)}
            >
              <View style={[styles.endpointMarker, { backgroundColor: isSelected ? route.color : route.color + "80" }]}>
                <Text style={styles.endpointText}>A</Text>
              </View>
            </Marker>,
            <Marker
              key={`${route.id}-end`}
              coordinate={{ latitude: endCoord.lat, longitude: endCoord.lng }}
              onPress={() => onSelectRoute(route.id)}
            >
              <View style={[styles.endpointMarker, { backgroundColor: isSelected ? route.color : route.color + "80" }]}>
                <Text style={styles.endpointText}>B</Text>
              </View>
            </Marker>,
          ];
        })}

        {showPOIs && selectedRoute && selectedRoute.pois.map((poi) => (
          <Marker
            key={`poi-${poi.name}`}
            coordinate={{ latitude: poi.lat, longitude: poi.lng }}
            title={poi.name}
            description={poi.description}
          >
            <View style={[styles.poiMarker, { backgroundColor: (POI_ICONS[poi.type]?.color || Colors.frost) + "30" }]}>
              <Ionicons
                name={(POI_ICONS[poi.type]?.icon || "location-outline") as any}
                size={14}
                color={POI_ICONS[poi.type]?.color || Colors.snow}
              />
            </View>
          </Marker>
        ))}

        {showGasStations && selectedRoute && selectedRoute.gasStations.map((gs) => (
          <Marker
            key={`gas-${gs.name}`}
            coordinate={{ latitude: gs.lat, longitude: gs.lng }}
            title={gs.name}
            description={`${gs.hasDiesel ? "Diesel" : ""}${gs.hasDiesel && gs.hasPropane ? " · " : ""}${gs.hasPropane ? "Propane" : ""}`}
          >
            <View style={styles.gasMarker}>
              <Ionicons name="car-outline" size={12} color={Colors.auroraGreen} />
            </View>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 300,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  map: {
    flex: 1,
  },
  endpointMarker: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  endpointText: {
    fontFamily: "Outfit_700Bold",
    fontSize: 12,
    color: "white",
  },
  poiMarker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  gasMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.auroraGreen + "20",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.auroraGreen + "40",
  },
});
