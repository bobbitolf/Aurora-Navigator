import { ScrollView, StyleSheet, View, Text, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";

const TRIP_TEMPLATES = [
  { name: "5-Day Denali Adventure", days: 5, stops: 4, miles: "720 mi", icon: "snow-outline" as const, color: Colors.auroraGreen },
  { name: "Kenai Peninsula Loop", days: 4, stops: 5, miles: "540 mi", icon: "water-outline" as const, color: Colors.auroraBlue },
  { name: "Ultimate Alaska Circuit", days: 10, stops: 8, miles: "1,400 mi", icon: "compass-outline" as const, color: Colors.auroraPurple },
];

const CHECKLIST = [
  { label: "Book your RV", icon: "car-outline" as const },
  { label: "Plan your route", icon: "map-outline" as const },
  { label: "Check campground availability", icon: "bonfire-outline" as const },
  { label: "Pack essentials", icon: "bag-handle-outline" as const },
  { label: "Download offline maps", icon: "download-outline" as const },
];

export default function PlannerScreen() {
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
          <Text style={styles.pageTitle}>Trip Planner</Text>
          <Text style={styles.pageSubtitle}>Build your perfect Alaska road trip</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)}>
          <GlassCard style={styles.emptyCard}>
            <LinearGradient
              colors={[Colors.auroraGreen + "10", Colors.auroraBlue + "08"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Ionicons name="add-circle-outline" size={40} color={Colors.auroraGreen} />
            <Text style={styles.emptyTitle}>Create Your First Trip</Text>
            <Text style={styles.emptySubtext}>Choose from a template or start from scratch</Text>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(600)}>
          <Text style={styles.sectionTitle}>Trip Templates</Text>
          {TRIP_TEMPLATES.map((tmpl, i) => (
            <Animated.View key={tmpl.name} entering={FadeInDown.delay(350 + i * 100).duration(500)}>
              <Pressable>
                <GlassCard style={styles.templateCard}>
                  <View style={[styles.templateIconWrap, { backgroundColor: tmpl.color + "20" }]}>
                    <Ionicons name={tmpl.icon as any} size={22} color={tmpl.color} />
                  </View>
                  <View style={styles.templateInfo}>
                    <Text style={styles.templateName}>{tmpl.name}</Text>
                    <View style={styles.templateMetaRow}>
                      <Ionicons name="calendar-outline" size={12} color={Colors.frost} />
                      <Text style={styles.templateMeta}>{tmpl.days} days</Text>
                      <Ionicons name="location-outline" size={12} color={Colors.frost} />
                      <Text style={styles.templateMeta}>{tmpl.stops} stops</Text>
                      <Ionicons name="speedometer-outline" size={12} color={Colors.frost} />
                      <Text style={styles.templateMeta}>{tmpl.miles}</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
                </GlassCard>
              </Pressable>
            </Animated.View>
          ))}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(650).duration(600)}>
          <Text style={styles.sectionTitle}>Trip Checklist</Text>
          <GlassCard style={styles.checklistCard}>
            {CHECKLIST.map((item, i) => (
              <View key={item.label} style={[styles.checkItem, i < CHECKLIST.length - 1 && styles.checkItemBorder]}>
                <View style={styles.checkCircle}>
                  <Ionicons name={item.icon as any} size={16} color={Colors.frost} />
                </View>
                <Text style={styles.checkLabel}>{item.label}</Text>
              </View>
            ))}
          </GlassCard>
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
  emptyCard: { padding: 28, alignItems: "center", gap: 10, overflow: "hidden" },
  emptyTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 18, color: Colors.snow },
  emptySubtext: { fontFamily: "DMSans_400Regular", fontSize: 14, color: Colors.frost, textAlign: "center" },
  templateCard: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12, marginBottom: 10 },
  templateIconWrap: { width: 44, height: 44, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  templateInfo: { flex: 1, gap: 4 },
  templateName: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.snow },
  templateMetaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  templateMeta: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, marginRight: 6 },
  checklistCard: { padding: 4 },
  checkItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 12 },
  checkItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.glassBorder },
  checkCircle: { width: 32, height: 32, borderRadius: 10, backgroundColor: Colors.glassLight, borderWidth: 1, borderColor: Colors.glassBorder, justifyContent: "center", alignItems: "center" },
  checkLabel: { fontFamily: "DMSans_400Regular", fontSize: 14, color: Colors.snow, flex: 1 },
});
