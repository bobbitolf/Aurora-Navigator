import { useRef, useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Dimensions,
  ScrollView,
  Platform,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { AuroraBackground } from "@/components/AuroraBackground";
import { StarField } from "@/components/StarField";
import { GlassCard } from "@/components/GlassCard";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";
import type { TravelStyle } from "@/lib/types";

const { width, height } = Dimensions.get("window");
const SLIDE_COUNT = 5;

const WELCOME_LANGS = ["Welcome", "Willkommen", "Bienvenue", "Bienvenido", "Benvenuto", "Dobro pozhalovat"];

const VEHICLES = [
  { name: "Class A Motorhome", price: 249, capacity: 6, icon: "rv-truck" as const },
  { name: "Class C RV", price: 199, capacity: 4, icon: "truck" as const },
  { name: "Truck Camper", price: 169, capacity: 2, icon: "truck-outline" as const },
  { name: "Campervan", price: 149, capacity: 2, icon: "van-utility" as const },
];

const ROUTES = [
  { name: "Parks Highway", distance: "360 mi", icon: "snow-outline" as const },
  { name: "Seward Highway", distance: "125 mi", icon: "water-outline" as const },
  { name: "Sterling Highway", distance: "142 mi", icon: "leaf-outline" as const },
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

const CONFETTI_COLORS = [Colors.auroraGreen, Colors.auroraBlue, Colors.auroraPurple, Colors.gold, Colors.auroraPink];

function ConfettiParticle({ index }: { index: number }) {
  const x = useMemo(() => Math.random() * width, []);
  const startY = useMemo(() => -20 - Math.random() * 60, []);
  const size = useMemo(() => 4 + Math.random() * 6, []);
  const color = useMemo(() => CONFETTI_COLORS[index % CONFETTI_COLORS.length], []);
  const dur = useMemo(() => 3000 + Math.random() * 3000, []);
  const delay = useMemo(() => index * 120, []);
  const isRound = useMemo(() => Math.random() > 0.5, []);

  const translateY = useSharedValue(startY);
  const opacity = useSharedValue(0);
  const rotate = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
    translateY.value = withDelay(
      delay,
      withRepeat(withTiming(height * 0.7, { duration: dur, easing: Easing.out(Easing.quad) }), -1, false),
    );
    rotate.value = withDelay(
      delay,
      withRepeat(withTiming(360, { duration: dur * 0.8, easing: Easing.linear }), -1, false),
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { rotate: `${rotate.value}deg` }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: x,
          top: 0,
          width: size,
          height: isRound ? size : size * 2,
          borderRadius: isRound ? size / 2 : 2,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

function ConfettiBurst() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: 20 }).map((_, i) => (
        <ConfettiParticle key={i} index={i} />
      ))}
    </View>
  );
}

function WelcomeLanguages() {
  const [langIdx, setLangIdx] = useState(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      opacity.value = withTiming(0, { duration: 300 }, () => {
        opacity.value = withTiming(1, { duration: 300 });
      });
      timeoutId = setTimeout(() => {
        setLangIdx((prev) => (prev + 1) % WELCOME_LANGS.length);
      }, 300);
    }, 2500);
    return () => {
      clearInterval(interval);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.Text style={[{ fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost, textAlign: "center" }, animStyle]}>
      {WELCOME_LANGS[langIdx]}
    </Animated.Text>
  );
}

export default function OnboardingScreen() {
  const { completeOnboarding, continueAsGuest, user } = useAuth();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedStyle, setSelectedStyle] = useState<TravelStyle | null>(null);

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const x = event.nativeEvent.contentOffset.x;
    const idx = Math.round(x / width);
    if (idx !== currentIndex) {
      setCurrentIndex(idx);
    }
  }

  async function handleComplete() {
    if (!selectedStyle) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (user) {
      await completeOnboarding(selectedStyle);
      router.replace("/(tabs)");
    } else {
      router.replace("/auth");
    }
  }

  async function handleGuestMode() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await continueAsGuest();
    router.replace("/(tabs)");
  }

  function handleSkip() {
    if (user) {
      completeOnboarding("adventure");
      router.replace("/(tabs)");
    } else {
      router.replace("/auth");
    }
  }

  function handleSelectStyle(style: TravelStyle) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedStyle(style);
  }

  const webTopPad = Platform.OS === "web" ? 67 : 0;
  const webBottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <AuroraBackground>
      <View style={[styles.skipWrap, { top: insets.top + 8 + webTopPad }]}>
        <Pressable onPress={handleSkip} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Slide 1: Welcome */}
        <View style={styles.slide}>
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
            <Animated.View entering={FadeInDown.delay(350).duration(800)}>
              <WelcomeLanguages />
            </Animated.View>
            <Animated.Text entering={FadeInDown.delay(400).duration(800)} style={styles.heroTitle}>
              Rent Anything,{"\n"}Anywhere in the US
            </Animated.Text>
            <Animated.Text entering={FadeInDown.delay(600).duration(800)} style={styles.heroSubtitle}>
              RVs, boats, jet skis, snowmobiles,{"\n"}cars, jeeps & equipment{"\n"}— from local vendors in all 50 states.
            </Animated.Text>
            <Animated.View entering={FadeInDown.delay(800).duration(600)} style={styles.trustBadges}>
              <View style={styles.trustItem}>
                <Ionicons name="shield-checkmark-outline" size={14} color={Colors.auroraGreen} />
                <Text style={styles.trustText}>All paved roads</Text>
              </View>
              <View style={styles.trustItem}>
                <Ionicons name="globe-outline" size={14} color={Colors.auroraBlue} />
                <Text style={styles.trustText}>GPS included</Text>
              </View>
              <View style={styles.trustItem}>
                <Ionicons name="call-outline" size={14} color={Colors.auroraPurple} />
                <Text style={styles.trustText}>24/7 support</Text>
              </View>
            </Animated.View>
            <Animated.View entering={FadeInUp.delay(1000).duration(800)} style={styles.swipeHint}>
              <Ionicons name="chevron-forward" size={20} color={Colors.frost} />
              <Text style={styles.swipeText}>Swipe to explore</Text>
            </Animated.View>
          </View>
          <MountainSilhouette />
        </View>

        {/* Slide 2: Fleet */}
        <View style={styles.slide}>
          <View style={styles.slideContent}>
            <Text style={styles.slideTitle}>Choose Your Ride</Text>
            <Text style={styles.slideSubtitle}>
              From luxury motorhomes to nimble campervans
            </Text>
            <View style={styles.vehicleGrid}>
              {VEHICLES.map((v) => (
                <GlassCard key={v.name} style={styles.vehicleCard}>
                  <MaterialCommunityIcons name={v.icon} size={28} color={Colors.auroraGreen} />
                  <Text style={styles.vehicleName}>{v.name}</Text>
                  <Text style={styles.vehiclePrice}>
                    ${v.price}
                    <Text style={styles.vehiclePriceUnit}>/day</Text>
                  </Text>
                  <View style={styles.vehicleMeta}>
                    <Ionicons name="people-outline" size={12} color={Colors.frost} />
                    <Text style={styles.vehicleMetaText}>{v.capacity}</Text>
                  </View>
                </GlassCard>
              ))}
            </View>
          </View>
        </View>

        {/* Slide 3: Routes */}
        <View style={styles.slide}>
          <View style={styles.slideContent}>
            <Text style={styles.slideTitle}>Epic Paved Routes</Text>
            <Text style={styles.slideSubtitle}>
              6 stunning highways. Zero gravel. Pure adventure.
            </Text>
            <View style={styles.routesList}>
              {ROUTES.map((r) => (
                <GlassCard key={r.name} style={styles.routeCard}>
                  <View style={styles.routeIconWrap}>
                    <Ionicons name={r.icon as any} size={24} color={Colors.auroraBlue} />
                  </View>
                  <View style={styles.routeInfo}>
                    <Text style={styles.routeName}>{r.name}</Text>
                    <Text style={styles.routeDistance}>{r.distance}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
                </GlassCard>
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

        {/* Slide 4: Features */}
        <View style={styles.slide}>
          <View style={styles.slideContent}>
            <Text style={styles.slideTitle}>Your Trip, Supercharged</Text>
            <Text style={styles.slideSubtitle}>
              Everything you need for the trip of a lifetime
            </Text>
            <View style={styles.featureGrid}>
              {FEATURES.map((f) => (
                <GlassCard key={f.name} style={styles.featureCard}>
                  <Ionicons name={f.icon as any} size={28} color={Colors.auroraGreen} />
                  <Text style={styles.featureName}>{f.name}</Text>
                </GlassCard>
              ))}
            </View>
          </View>
        </View>

        {/* Slide 5: Get Started */}
        <View style={styles.slide}>
          {currentIndex === 4 && <ConfettiBurst />}
          <View style={styles.slideContent}>
            <Text style={styles.slideTitle}>What kind of traveler are you?</Text>
            <View style={styles.travelerGrid}>
              {TRAVELER_TYPES.map((t) => (
                <AnimatedPressable key={t.style} onPress={() => handleSelectStyle(t.style)} scaleDown={0.97}>
                  <GlassCard
                    style={[
                      styles.travelerCard,
                      selectedStyle === t.style && styles.travelerCardSelected,
                    ]}
                  >
                    <View style={[styles.travelerIconWrap, selectedStyle === t.style && styles.travelerIconSelected]}>
                      <Ionicons name={t.icon as any} size={24} color={selectedStyle === t.style ? "#fff" : Colors.auroraGreen} />
                    </View>
                    <View style={styles.travelerInfo}>
                      <Text style={styles.travelerTitle}>{t.title}</Text>
                      <Text style={styles.travelerDesc}>{t.desc}</Text>
                    </View>
                    {selectedStyle === t.style && (
                      <Ionicons name="checkmark-circle" size={22} color={Colors.auroraGreen} />
                    )}
                  </GlassCard>
                </AnimatedPressable>
              ))}
            </View>
            <AnimatedPressable
              onPress={handleComplete}
              disabled={!selectedStyle}
              haptic="medium"
              style={[styles.ctaButton, !selectedStyle && styles.ctaButtonDisabled]}
            >
              <LinearGradient
                colors={selectedStyle ? [Colors.auroraGreen, Colors.auroraBlue] : [Colors.glacier, Colors.glacier]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.ctaGradient}
              >
                <Text style={styles.ctaText}>Start Exploring PickRV</Text>
                <Ionicons name="arrow-forward" size={20} color="#fff" />
              </LinearGradient>
            </AnimatedPressable>
            <AnimatedPressable onPress={handleGuestMode} scaleDown={0.97} haptic="light" style={styles.guestModeButton}>
              <Ionicons name="compass-outline" size={18} color={Colors.auroraGreen} />
              <Text style={styles.guestModeText}>Just Browsing? Explore as Guest</Text>
            </AnimatedPressable>
            <Pressable onPress={() => router.replace("/auth")} style={styles.signInLink}>
              <Text style={styles.signInText}>Already have an account? Sign In</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.dotsRow, { bottom: insets.bottom + 20 + webBottomPad }]}>
        {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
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
  guestModeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: Colors.auroraGreen + "10",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.auroraGreen + "30",
  },
  guestModeText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 14,
    color: Colors.auroraGreen,
  },
  signInLink: {
    marginTop: 12,
    padding: 8,
  },
  signInText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.frost,
  },
  trustBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginTop: 24,
    justifyContent: "center",
  },
  trustItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trustText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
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
