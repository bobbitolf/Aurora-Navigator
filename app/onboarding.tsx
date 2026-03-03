import { useRef, useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Dimensions,
  FlatList,
  Platform,
  ViewToken,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { AuroraBackground } from "@/components/AuroraBackground";
import { StarField } from "@/components/StarField";
import { GlassCard } from "@/components/GlassCard";
import { useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";
import type { TravelStyle } from "@/lib/types";

const { width, height } = Dimensions.get("window");

const VEHICLES = [
  { name: "Class A Motorhome", price: 249, capacity: 6, icon: "rv-truck" as const, features: ["Full Kitchen", "Sleeps 6", "Generator"] },
  { name: "Class C RV", price: 199, capacity: 4, icon: "truck" as const, features: ["Compact", "Sleeps 4", "Easy Drive"] },
  { name: "Truck Camper", price: 169, capacity: 2, icon: "truck-outline" as const, features: ["Off-Grid", "Sleeps 2", "4WD Ready"] },
  { name: "Campervan", price: 149, capacity: 2, icon: "van-utility" as const, features: ["Nimble", "Sleeps 2", "Fuel Saver"] },
];

const ROUTES = [
  { name: "Parks Highway", distance: "360 mi", icon: "mountain" as const },
  { name: "Seward Highway", distance: "125 mi", icon: "water" as const },
  { name: "Sterling Highway", distance: "142 mi", icon: "tree" as const },
];

const FEATURES = [
  { name: "Route Maps", icon: "map-outline" as const },
  { name: "Campgrounds", icon: "bonfire-outline" as const },
  { name: "Aurora Tracker", icon: "moon-outline" as const },
  { name: "Events", icon: "calendar-outline" as const },
  { name: "Weather", icon: "cloud-outline" as const },
  { name: "Trip Planner", icon: "clipboard-outline" as const },
];

const TRAVELER_TYPES: { style: TravelStyle; title: string; desc: string; icon: string }[] = [
  { style: "adventure", title: "Adventurer", desc: "Scenic routes, hiking, wildlife", icon: "compass-outline" },
  { style: "comfort", title: "Comfort Cruiser", desc: "Full hookups, amenities, easy drives", icon: "bed-outline" },
  { style: "budget", title: "Budget Explorer", desc: "Best deals, free camping, tips", icon: "wallet-outline" },
  { style: "family", title: "Family Voyager", desc: "Kid-friendly, safe routes, activities", icon: "people-outline" },
];

function WelcomeSlide() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.slide, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <StarField count={50} />
      <View style={styles.slideContent}>
        <Animated.View entering={FadeInDown.delay(200).duration(800)}>
          <LinearGradient
            colors={[Colors.auroraGreen, Colors.auroraPurple, Colors.auroraBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.logoBadge}
          >
            <MaterialCommunityIcons name="rv-truck" size={32} color="#fff" />
          </LinearGradient>
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(400).duration(800)} style={styles.heroTitle}>
          Alaska RV Rent
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(600).duration(800)} style={styles.heroSubtitle}>
          Your Ultimate Alaska{"\n"}Road Trip Copilot
        </Animated.Text>
        <Animated.View entering={FadeInUp.delay(1000).duration(800)} style={styles.swipeHint}>
          <Ionicons name="chevron-forward" size={20} color={Colors.frost} />
          <Text style={styles.swipeText}>Swipe to explore</Text>
        </Animated.View>
      </View>
      <MountainSilhouette />
    </View>
  );
}

function FleetSlide() {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.slideTitle}>Choose Your Ride</Text>
        <Text style={styles.slideSubtitle}>
          From luxury motorhomes to nimble campervans
        </Text>
        <View style={styles.vehicleGrid}>
          {VEHICLES.map((v, i) => (
            <Animated.View key={v.name} entering={FadeInDown.delay(200 + i * 150).duration(600)}>
              <GlassCard style={styles.vehicleCard}>
                <MaterialCommunityIcons name={v.icon} size={28} color={Colors.auroraGreen} />
                <Text style={styles.vehicleName}>{v.name}</Text>
                <Text style={styles.vehiclePrice}>${v.price}<Text style={styles.vehiclePriceUnit}>/day</Text></Text>
                <View style={styles.vehicleMeta}>
                  <Ionicons name="people-outline" size={12} color={Colors.frost} />
                  <Text style={styles.vehicleMetaText}>{v.capacity}</Text>
                </View>
              </GlassCard>
            </Animated.View>
          ))}
        </View>
      </View>
    </View>
  );
}

function RoutesSlide() {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.slideTitle}>Epic Paved Routes</Text>
        <Text style={styles.slideSubtitle}>
          6 stunning highways. Zero gravel. Pure adventure.
        </Text>
        <View style={styles.routesList}>
          {ROUTES.map((r, i) => (
            <Animated.View key={r.name} entering={FadeInDown.delay(300 + i * 200).duration(600)}>
              <GlassCard style={styles.routeCard}>
                <View style={styles.routeIconWrap}>
                  <Ionicons name={r.icon} size={24} color={Colors.auroraBlue} />
                </View>
                <View style={styles.routeInfo}>
                  <Text style={styles.routeName}>{r.name}</Text>
                  <Text style={styles.routeDistance}>{r.distance}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
              </GlassCard>
            </Animated.View>
          ))}
        </View>
        <View style={styles.badgeRow}>
          {["Denali", "Kenai Fjords", "Fairbanks", "Glaciers"].map((b) => (
            <View key={b} style={styles.badge}>
              <Text style={styles.badgeText}>{b}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function FeaturesSlide() {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.slideTitle}>Your Trip, Supercharged</Text>
        <Text style={styles.slideSubtitle}>
          Everything you need for the trip of a lifetime
        </Text>
        <View style={styles.featureGrid}>
          {FEATURES.map((f, i) => (
            <Animated.View key={f.name} entering={FadeInDown.delay(200 + i * 120).duration(600)}>
              <GlassCard style={styles.featureCard}>
                <Ionicons name={f.icon as any} size={28} color={Colors.auroraGreen} />
                <Text style={styles.featureName}>{f.name}</Text>
              </GlassCard>
            </Animated.View>
          ))}
        </View>
      </View>
    </View>
  );
}

function GetStartedSlide({ onComplete }: { onComplete: (style: TravelStyle) => void }) {
  const [selected, setSelected] = useState<TravelStyle | null>(null);
  const insets = useSafeAreaInsets();

  function handleSelect(style: TravelStyle) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(style);
  }

  function handleContinue() {
    if (!selected) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onComplete(selected);
  }

  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.slideTitle}>What kind of traveler are you?</Text>
        <View style={styles.travelerGrid}>
          {TRAVELER_TYPES.map((t, i) => (
            <Animated.View key={t.style} entering={FadeInDown.delay(200 + i * 100).duration(600)}>
              <Pressable onPress={() => handleSelect(t.style)}>
                <GlassCard
                  style={[
                    styles.travelerCard,
                    selected === t.style && styles.travelerCardSelected,
                  ]}
                >
                  <View style={[styles.travelerIconWrap, selected === t.style && styles.travelerIconSelected]}>
                    <Ionicons name={t.icon as any} size={24} color={selected === t.style ? "#fff" : Colors.auroraGreen} />
                  </View>
                  <View style={styles.travelerInfo}>
                    <Text style={styles.travelerTitle}>{t.title}</Text>
                    <Text style={styles.travelerDesc}>{t.desc}</Text>
                  </View>
                  {selected === t.style && (
                    <Ionicons name="checkmark-circle" size={22} color={Colors.auroraGreen} />
                  )}
                </GlassCard>
              </Pressable>
            </Animated.View>
          ))}
        </View>
        <Pressable
          onPress={handleContinue}
          disabled={!selected}
          style={({ pressed }) => [
            styles.ctaButton,
            !selected && styles.ctaButtonDisabled,
            pressed && selected && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
        >
          <LinearGradient
            colors={selected ? [Colors.auroraGreen, Colors.auroraBlue] : [Colors.glacier, Colors.glacier]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaGradient}
          >
            <Text style={styles.ctaText}>Start My Alaska Adventure</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </LinearGradient>
        </Pressable>
        <Pressable onPress={() => router.replace("/auth")} style={styles.signInLink}>
          <Text style={styles.signInText}>Already have an account? Sign In</Text>
        </Pressable>
      </View>
    </View>
  );
}

function MountainSilhouette() {
  return (
    <View style={styles.mountainWrap}>
      <View style={styles.mountainPeak1} />
      <View style={styles.mountainPeak2} />
      <View style={styles.mountainPeak3} />
      <View style={styles.mountainBase} />
    </View>
  );
}

export default function OnboardingScreen() {
  const { completeOnboarding, user } = useAuth();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    },
    [],
  );

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  async function handleComplete(travelStyle: TravelStyle) {
    if (user) {
      await completeOnboarding(travelStyle);
      router.replace("/(tabs)");
    } else {
      router.replace("/auth");
    }
  }

  function handleSkip() {
    if (user) {
      completeOnboarding("adventure");
      router.replace("/(tabs)");
    } else {
      router.replace("/auth");
    }
  }

  const slides = [
    { key: "welcome", component: <WelcomeSlide /> },
    { key: "fleet", component: <FleetSlide /> },
    { key: "routes", component: <RoutesSlide /> },
    { key: "features", component: <FeaturesSlide /> },
    { key: "getstarted", component: <GetStartedSlide onComplete={handleComplete} /> },
  ];

  return (
    <AuroraBackground>
      <View style={[styles.skipWrap, { top: insets.top + 8 + (Platform.OS === "web" ? 67 : 0) }]}>
        <Pressable onPress={handleSkip} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>
      <FlatList
        ref={flatListRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => item.component}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        scrollEnabled={true}
      />
      <View style={[styles.dotsRow, { bottom: insets.bottom + 20 + (Platform.OS === "web" ? 34 : 0) }]}>
        {slides.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              currentIndex === i && styles.dotActive,
            ]}
          />
        ))}
      </View>
    </AuroraBackground>
  );
}

const styles = StyleSheet.create({
  slide: {
    width,
    height,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  slideContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    maxWidth: 400,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  heroTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 36,
    color: Colors.snow,
    textAlign: "center",
    marginBottom: 12,
  },
  heroSubtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 18,
    color: Colors.frost,
    textAlign: "center",
    lineHeight: 26,
  },
  swipeHint: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 40,
    gap: 6,
  },
  swipeText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.frost,
  },
  slideTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 28,
    color: Colors.snow,
    textAlign: "center",
    marginBottom: 8,
  },
  slideSubtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    color: Colors.frost,
    textAlign: "center",
    marginBottom: 28,
    lineHeight: 22,
  },
  vehicleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },
  vehicleCard: {
    width: (width - 72) / 2,
    alignItems: "center",
    padding: 16,
    gap: 8,
  },
  vehicleName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.snow,
    textAlign: "center",
  },
  vehiclePrice: {
    fontFamily: "Outfit_700Bold",
    fontSize: 22,
    color: Colors.auroraGreen,
  },
  vehiclePriceUnit: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  vehicleMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  vehicleMetaText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  routesList: {
    width: "100%",
    gap: 12,
  },
  routeCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 14,
  },
  routeIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.auroraBlue + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  routeInfo: {
    flex: 1,
  },
  routeName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 16,
    color: Colors.snow,
  },
  routeDistance: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: Colors.frost,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 20,
    justifyContent: "center",
  },
  badge: {
    backgroundColor: Colors.glassLight,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  badgeText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  featureGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },
  featureCard: {
    width: (width - 84) / 3,
    alignItems: "center",
    padding: 14,
    gap: 8,
  },
  featureName: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
    textAlign: "center",
  },
  travelerGrid: {
    width: "100%",
    gap: 10,
    marginBottom: 24,
  },
  travelerCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  travelerCardSelected: {
    borderColor: Colors.auroraGreen + "60",
    backgroundColor: Colors.auroraGreen + "10",
  },
  travelerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.auroraGreen + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  travelerIconSelected: {
    backgroundColor: Colors.auroraGreen,
  },
  travelerInfo: {
    flex: 1,
  },
  travelerTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 16,
    color: Colors.snow,
  },
  travelerDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  ctaButton: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
  },
  ctaButtonDisabled: {
    opacity: 0.5,
  },
  ctaGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
  },
  ctaText: {
    fontFamily: "Outfit_700Bold",
    fontSize: 17,
    color: "#fff",
  },
  signInLink: {
    marginTop: 16,
    padding: 8,
  },
  signInText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.frost,
  },
  skipWrap: {
    position: "absolute",
    right: 20,
    zIndex: 10,
  },
  skipButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.glass,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  skipText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.frost,
  },
  dotsRow: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.frost + "40",
  },
  dotActive: {
    backgroundColor: Colors.auroraGreen,
    width: 24,
  },
  mountainWrap: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  mountainBase: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 40,
    backgroundColor: Colors.midnight + "E0",
  },
  mountainPeak1: {
    position: "absolute",
    bottom: 20,
    left: "10%" as any,
    width: 0,
    height: 0,
    borderLeftWidth: 80,
    borderRightWidth: 80,
    borderBottomWidth: 100,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: Colors.midnight + "C0",
  },
  mountainPeak2: {
    position: "absolute",
    bottom: 15,
    left: "35%" as any,
    width: 0,
    height: 0,
    borderLeftWidth: 100,
    borderRightWidth: 100,
    borderBottomWidth: 80,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: Colors.midnight + "D0",
  },
  mountainPeak3: {
    position: "absolute",
    bottom: 25,
    right: "5%" as any,
    width: 0,
    height: 0,
    borderLeftWidth: 70,
    borderRightWidth: 70,
    borderBottomWidth: 90,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: Colors.midnight + "B0",
  },
});
