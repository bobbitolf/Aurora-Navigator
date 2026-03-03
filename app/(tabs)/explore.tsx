import { ScrollView, StyleSheet, View, Text, Platform, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";

const HIGHWAYS = [
  { name: "Parks Highway", code: "AK-3", from: "Anchorage", to: "Fairbanks", distance: "360 mi", time: "6 hr", highlights: "Denali views, Talkeetna, Broad Pass", icon: "snow-outline" as const, color: Colors.auroraGreen },
  { name: "Seward Highway", code: "AK-1/9", from: "Anchorage", to: "Seward", distance: "125 mi", time: "2.5 hr", highlights: "Turnagain Arm, glaciers, Scenic Byway", icon: "water-outline" as const, color: Colors.auroraBlue },
  { name: "Sterling Highway", code: "AK-1", from: "Tern Lake", to: "Homer", distance: "142 mi", time: "3 hr", highlights: "Kenai River, Homer Spit, Cook Inlet", icon: "leaf-outline" as const, color: Colors.auroraPurple },
  { name: "Glenn Highway", code: "AK-1", from: "Anchorage", to: "Glennallen", distance: "189 mi", time: "3.5 hr", highlights: "Matanuska Glacier, mountain passes", icon: "snow-outline" as const, color: Colors.auroraBlue },
  { name: "Richardson Highway", code: "AK-4", from: "Glennallen", to: "Valdez", distance: "115 mi", time: "2.5 hr", highlights: "Thompson Pass, Worthington Glacier", icon: "trail-sign-outline" as const, color: Colors.auroraPink },
  { name: "Kenai Spur Road", code: "", from: "Sterling", to: "Kenai", distance: "35 mi", time: "0.5 hr", highlights: "Kenai town, fishing access", icon: "fish-outline" as const, color: Colors.gold },
];

const CAMPGROUNDS = [
  { name: "Riley Creek", location: "Denali NP", features: "Full hookups, dump station, store", icon: "bonfire-outline" as const },
  { name: "Seward City CG", location: "Seward", features: "Waterfront, hookups available", icon: "boat-outline" as const },
  { name: "Homer Spit CG", location: "Homer", features: "Beachfront, hookups available", icon: "umbrella-outline" as const },
];

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.midnight, Colors.arcticNight]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16 + (Platform.OS === "web" ? 67 : 0),
            paddingBottom: 100 + (Platform.OS === "web" ? 34 : 0),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).duration(600)}>
          <Text style={styles.pageTitle}>Explore Alaska</Text>
          <Text style={styles.pageSubtitle}>6 stunning paved highways to discover</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)}>
          <Text style={styles.sectionTitle}>Scenic Highways</Text>
          {HIGHWAYS.map((hw, i) => (
            <Animated.View key={hw.name} entering={FadeInDown.delay(250 + i * 80).duration(500)}>
              <GlassCard style={styles.hwCard}>
                <View style={styles.hwHeader}>
                  <View style={[styles.hwIconWrap, { backgroundColor: hw.color + "20" }]}>
                    <Ionicons name={hw.icon as any} size={20} color={hw.color} />
                  </View>
                  <View style={styles.hwHeaderInfo}>
                    <Text style={styles.hwName}>{hw.name}</Text>
                    {hw.code ? <Text style={styles.hwCode}>{hw.code}</Text> : null}
                  </View>
                  <View style={styles.hwDistanceBadge}>
                    <Text style={styles.hwDistance}>{hw.distance}</Text>
                  </View>
                </View>
                <View style={styles.hwRoute}>
                  <Text style={styles.hwRouteText}>{hw.from}</Text>
                  <View style={styles.hwRouteLine}>
                    <View style={styles.hwRouteDash} />
                    <Ionicons name="arrow-forward" size={12} color={Colors.frost} />
                    <View style={styles.hwRouteDash} />
                  </View>
                  <Text style={styles.hwRouteText}>{hw.to}</Text>
                  <Text style={styles.hwTime}>{hw.time}</Text>
                </View>
                <Text style={styles.hwHighlights}>{hw.highlights}</Text>
              </GlassCard>
            </Animated.View>
          ))}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(700).duration(600)}>
          <Text style={styles.sectionTitle}>RV Campgrounds</Text>
          {CAMPGROUNDS.map((cg) => (
            <GlassCard key={cg.name} style={styles.cgCard}>
              <View style={styles.cgIconWrap}>
                <Ionicons name={cg.icon as any} size={20} color={Colors.auroraGreen} />
              </View>
              <View style={styles.cgInfo}>
                <Text style={styles.cgName}>{cg.name}</Text>
                <Text style={styles.cgLocation}>{cg.location}</Text>
                <Text style={styles.cgFeatures}>{cg.features}</Text>
              </View>
            </GlassCard>
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  scrollContent: { paddingHorizontal: 20, gap: 16 },
  pageTitle: { fontFamily: "Outfit_700Bold", fontSize: 28, color: Colors.snow },
  pageSubtitle: { fontFamily: "DMSans_400Regular", fontSize: 15, color: Colors.frost, marginTop: 4 },
  sectionTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 18, color: Colors.snow, marginTop: 8 },
  hwCard: { padding: 16, gap: 10, marginBottom: 10 },
  hwHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  hwIconWrap: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  hwHeaderInfo: { flex: 1 },
  hwName: { fontFamily: "Outfit_600SemiBold", fontSize: 16, color: Colors.snow },
  hwCode: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  hwDistanceBadge: { backgroundColor: Colors.glassLight, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: Colors.glassBorder },
  hwDistance: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.auroraGreen },
  hwRoute: { flexDirection: "row", alignItems: "center", gap: 8 },
  hwRouteText: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  hwRouteLine: { flexDirection: "row", alignItems: "center", flex: 1, gap: 4 },
  hwRouteDash: { flex: 1, height: 1, backgroundColor: Colors.glassBorder },
  hwTime: { fontFamily: "DMSans_500Medium", fontSize: 12, color: Colors.auroraBlue },
  hwHighlights: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, lineHeight: 18 },
  cgCard: { flexDirection: "row", padding: 14, gap: 12, marginBottom: 8, alignItems: "flex-start" },
  cgIconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.auroraGreen + "15", justifyContent: "center", alignItems: "center" },
  cgInfo: { flex: 1, gap: 2 },
  cgName: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.snow },
  cgLocation: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.auroraBlue },
  cgFeatures: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, marginTop: 2 },
});
