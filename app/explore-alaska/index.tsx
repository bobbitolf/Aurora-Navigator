import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ListingCard } from "@/components/marketplace/ListingCard";
import { MarketplaceListing } from "@/lib/marketplace";

const SECTIONS: Array<{
  title: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
}> = [
  { title: "Iconic routes", desc: "Parks Highway · Seward · Denali · Top of the World", icon: "navigate-outline", accent: "#00E89D" },
  { title: "Aurora forecast", desc: "Tonight's KP index, cloud cover and best viewing windows", icon: "sparkles-outline", accent: "#8B5CF6" },
  { title: "Campgrounds", desc: "State, federal and private RV sites with hookups", icon: "leaf-outline", accent: "#38BDF8" },
  { title: "Local events", desc: "Iditarod, Solstice festivals, fishing tournaments", icon: "calendar-outline", accent: "#F472B6" },
];

export default function ExploreAlaskaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top + 12;

  const fleetQ = useQuery<{ listings: MarketplaceListing[] }>({
    queryKey: ["/api/listings/search?state=AK"],
  });
  const list = fleetQ.data?.listings ?? [];

  return (
    <View style={[styles.container, { paddingTop: topPad }]} testID="explore-alaska-screen">
      <View style={styles.headerBar}>
        <AnimatedPressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.snow} />
        </AnimatedPressable>
        <Text style={styles.headerTitle}>Explore Alaska</Text>
        <View style={{ width: 36 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 18 }}>
        <View style={styles.hero}>
          <Text style={styles.kicker}>THE LAST FRONTIER</Text>
          <Text style={styles.heroTitle}>Plan an Alaska road trip</Text>
          <Text style={styles.heroBody}>
            All the legacy Alaska planning content — routes, campgrounds, aurora and the Alaska RV fleet — lives here.
          </Text>
        </View>

        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.row}>
            <View style={[styles.iconWrap, { backgroundColor: s.accent + "30" }]}>
              <Ionicons name={s.icon} size={20} color={s.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{s.title}</Text>
              <Text style={styles.rowDesc}>{s.desc}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.frost} />
          </View>
        ))}

        <Text style={styles.sectionTitle}>Alaska RV fleet</Text>
        <View style={{ gap: 12 }}>
          {list.map((l) => (
            <ListingCard
              key={l.id}
              listing={l}
              variant="wide"
              onPress={() => router.push({ pathname: "/listing/[id]", params: { id: l.id } })}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  headerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 8 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder },
  headerTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  hero: { padding: 18, borderRadius: 16, borderWidth: 1, borderColor: Colors.auroraGreen + "55", backgroundColor: Colors.glass, gap: 6 },
  kicker: { fontFamily: "DMSans_700Bold", fontSize: 10, color: Colors.auroraGreen, letterSpacing: 0.7 },
  heroTitle: { fontFamily: "Outfit_700Bold", fontSize: 22, color: Colors.snow },
  heroBody: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost, lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: Colors.glassBorder, backgroundColor: Colors.glass },
  iconWrap: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowTitle: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 14 },
  rowDesc: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 11, marginTop: 2 },
  sectionTitle: { fontFamily: "Outfit_700Bold", color: Colors.snow, fontSize: 18, marginTop: 12 },
});
