import { ScrollView, StyleSheet, View, Text, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";

interface SeasonEvent {
  name: string;
  date: string;
  location: string;
  description: string;
  icon: string;
  color: string;
}

const SEASONS: { title: string; months: string; events: SeasonEvent[] }[] = [
  {
    title: "Summer",
    months: "May - July",
    events: [
      { name: "Fishing Season Opens", date: "May", location: "Statewide", description: "Copper River salmon, whale watching begins", icon: "fish-outline", color: Colors.auroraBlue },
      { name: "Midnight Sun", date: "June 21", location: "Fairbanks", description: "Summer Solstice festivals, 19-22hr daylight", icon: "sunny-outline", color: Colors.gold },
      { name: "Girdwood Forest Fair", date: "July 4-6", location: "Girdwood", description: "Arts, music, food in the rainforest", icon: "musical-notes-outline", color: Colors.auroraPurple },
      { name: "Bear Paw Festival", date: "July", location: "Eagle River", description: "Community celebration with activities", icon: "paw-outline", color: Colors.auroraPink },
    ],
  },
  {
    title: "Late Summer",
    months: "August - September",
    events: [
      { name: "Alaska State Fair", date: "Aug 22 - Sep 2", location: "Palmer", description: "Giant vegetables, rides, live music", icon: "ribbon-outline", color: Colors.auroraGreen },
      { name: "Silver Salmon Derby", date: "August", location: "Seward", description: "Fishing competition with prizes", icon: "trophy-outline", color: Colors.gold },
      { name: "Northern Lights Season", date: "Late Aug - Sep", location: "Interior Alaska", description: "Aurora prime viewing, fall colors, wildlife migration", icon: "moon-outline", color: Colors.auroraPurple },
      { name: "Talkeetna Bluegrass", date: "August", location: "Talkeetna", description: "Music festival under the midnight sun", icon: "musical-note-outline", color: Colors.auroraBlue },
    ],
  },
];

export default function EventsScreen() {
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
          <Text style={styles.pageTitle}>Events & Activities</Text>
          <Text style={styles.pageSubtitle}>Seasonal highlights for your Alaska trip</Text>
        </Animated.View>

        {SEASONS.map((season, si) => (
          <Animated.View key={season.title} entering={FadeInDown.delay(200 + si * 150).duration(600)}>
            <View style={styles.seasonHeader}>
              <Text style={styles.seasonTitle}>{season.title}</Text>
              <View style={styles.seasonBadge}>
                <Text style={styles.seasonMonths}>{season.months}</Text>
              </View>
            </View>
            {season.events.map((event, ei) => (
              <Animated.View key={event.name} entering={FadeInDown.delay(300 + si * 150 + ei * 80).duration(500)}>
                <GlassCard style={styles.eventCard}>
                  <View style={[styles.eventIconWrap, { backgroundColor: event.color + "20" }]}>
                    <Ionicons name={event.icon as any} size={20} color={event.color} />
                  </View>
                  <View style={styles.eventInfo}>
                    <Text style={styles.eventName}>{event.name}</Text>
                    <View style={styles.eventMetaRow}>
                      <Ionicons name="calendar-outline" size={11} color={Colors.frost} />
                      <Text style={styles.eventMeta}>{event.date}</Text>
                      <Ionicons name="location-outline" size={11} color={Colors.frost} />
                      <Text style={styles.eventMeta}>{event.location}</Text>
                    </View>
                    <Text style={styles.eventDesc}>{event.description}</Text>
                  </View>
                </GlassCard>
              </Animated.View>
            ))}
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  scrollContent: { paddingHorizontal: 20, gap: 16 },
  pageTitle: { fontFamily: "Outfit_700Bold", fontSize: 28, color: Colors.snow },
  pageSubtitle: { fontFamily: "DMSans_400Regular", fontSize: 15, color: Colors.frost, marginTop: 4 },
  seasonHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8, marginBottom: 4 },
  seasonTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 20, color: Colors.snow },
  seasonBadge: { backgroundColor: Colors.glassLight, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: Colors.glassBorder },
  seasonMonths: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  eventCard: { flexDirection: "row", padding: 14, gap: 12, marginBottom: 8, alignItems: "flex-start" },
  eventIconWrap: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center", marginTop: 2 },
  eventInfo: { flex: 1, gap: 3 },
  eventName: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.snow },
  eventMetaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  eventMeta: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, marginRight: 6 },
  eventDesc: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, lineHeight: 17, marginTop: 2 },
});
