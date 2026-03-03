import { ScrollView, StyleSheet, View, Text, Pressable, Platform, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAuth } from "@/contexts/AuthContext";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";

const { width } = Dimensions.get("window");

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const POPULAR_ROUTES = [
  { name: "Parks Highway", distance: "360 mi", time: "6 hr", icon: "snow-outline" as const, color: Colors.auroraGreen },
  { name: "Seward Highway", distance: "125 mi", time: "2.5 hr", icon: "water-outline" as const, color: Colors.auroraBlue },
  { name: "Sterling Highway", distance: "142 mi", time: "3 hr", icon: "leaf-outline" as const, color: Colors.auroraPurple },
];

const UPCOMING_EVENTS = [
  { name: "Midnight Sun Festival", date: "Jun 21", location: "Fairbanks", icon: "sunny-outline" as const },
  { name: "Alaska State Fair", date: "Aug 22 - Sep 2", location: "Palmer", icon: "ribbon-outline" as const },
];

export default function DashboardScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const firstName = user?.fullName?.split(" ")[0] || "Explorer";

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
        <Animated.View entering={FadeInDown.delay(100).duration(600)} style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.userName}>{firstName}</Text>
          </View>
          <Pressable style={styles.notifButton}>
            <Ionicons name="notifications-outline" size={22} color={Colors.snow} />
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)}>
          <GlassCard style={styles.heroCard}>
            <LinearGradient
              colors={[Colors.auroraGreen + "20", Colors.auroraBlue + "10"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.heroIconWrap}>
              <MaterialCommunityIcons name="rv-truck" size={32} color={Colors.auroraGreen} />
            </View>
            <Text style={styles.heroTitle}>Your next adventure awaits</Text>
            <Text style={styles.heroSubtext}>Browse our fleet and plan your dream Alaska road trip</Text>
            <View style={styles.statsRow}>
              {[
                { label: "Trips", value: "0", icon: "navigate" },
                { label: "Miles", value: "0", icon: "speedometer" },
                { label: "Parks", value: "0", icon: "leaf" },
              ].map((stat) => (
                <View key={stat.label} style={styles.statItem}>
                  <Ionicons name={stat.icon as any} size={16} color={Colors.auroraGreen} />
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(600)}>
          <Text style={styles.sectionTitle}>Popular Routes</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {POPULAR_ROUTES.map((route, i) => (
              <GlassCard key={route.name} style={styles.routeCard}>
                <View style={[styles.routeIconCircle, { backgroundColor: route.color + "20" }]}>
                  <Ionicons name={route.icon} size={22} color={route.color} />
                </View>
                <Text style={styles.routeCardName}>{route.name}</Text>
                <View style={styles.routeCardMeta}>
                  <Text style={styles.routeCardDistance}>{route.distance}</Text>
                  <View style={styles.routeCardDot} />
                  <Text style={styles.routeCardTime}>{route.time}</Text>
                </View>
              </GlassCard>
            ))}
          </ScrollView>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(400).duration(600)}>
          <Text style={styles.sectionTitle}>Upcoming Events</Text>
          {UPCOMING_EVENTS.map((event) => (
            <GlassCard key={event.name} style={styles.eventCard}>
              <View style={styles.eventIconWrap}>
                <Ionicons name={event.icon as any} size={22} color={Colors.gold} />
              </View>
              <View style={styles.eventInfo}>
                <Text style={styles.eventName}>{event.name}</Text>
                <View style={styles.eventMetaRow}>
                  <Ionicons name="calendar-outline" size={12} color={Colors.frost} />
                  <Text style={styles.eventDate}>{event.date}</Text>
                  <Ionicons name="location-outline" size={12} color={Colors.frost} />
                  <Text style={styles.eventLocation}>{event.location}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
            </GlassCard>
          ))}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(500).duration(600)}>
          <Text style={styles.sectionTitle}>Northern Lights Forecast</Text>
          <GlassCard style={styles.auroraCard}>
            <LinearGradient
              colors={[Colors.auroraPurple + "15", Colors.auroraGreen + "10"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Ionicons name="moon-outline" size={32} color={Colors.auroraPurple} />
            <Text style={styles.auroraCardTitle}>Aurora Activity</Text>
            <Text style={styles.auroraCardText}>Best viewing: late August through March</Text>
            <View style={styles.auroraLevelRow}>
              {[1, 2, 3, 4, 5].map((level) => (
                <View
                  key={level}
                  style={[
                    styles.auroraLevelDot,
                    level <= 2 && { backgroundColor: Colors.auroraGreen },
                  ]}
                />
              ))}
              <Text style={styles.auroraLevelText}>Low</Text>
            </View>
          </GlassCard>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.midnight,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greeting: {
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    color: Colors.frost,
  },
  userName: {
    fontFamily: "Outfit_700Bold",
    fontSize: 28,
    color: Colors.snow,
    marginTop: 2,
  },
  notifButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  heroCard: {
    padding: 20,
    alignItems: "center",
    overflow: "hidden",
  },
  heroIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.auroraGreen + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  heroTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 20,
    color: Colors.snow,
    textAlign: "center",
    marginBottom: 6,
  },
  heroSubtext: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.frost,
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-around",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.glassBorder,
  },
  statItem: {
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontFamily: "Outfit_700Bold",
    fontSize: 20,
    color: Colors.snow,
  },
  statLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  sectionTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    color: Colors.snow,
    marginBottom: 4,
  },
  horizontalScroll: {
    gap: 12,
    paddingRight: 20,
  },
  routeCard: {
    width: 160,
    padding: 16,
    gap: 10,
  },
  routeIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  routeCardName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.snow,
  },
  routeCardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  routeCardDistance: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  routeCardDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.frost,
  },
  routeCardTime: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  eventCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 14,
    marginBottom: 10,
  },
  eventIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.gold + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  eventInfo: {
    flex: 1,
    gap: 4,
  },
  eventName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  eventMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  eventDate: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    marginRight: 8,
  },
  eventLocation: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  auroraCard: {
    padding: 20,
    alignItems: "center",
    gap: 8,
    overflow: "hidden",
  },
  auroraCardTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 16,
    color: Colors.snow,
  },
  auroraCardText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: Colors.frost,
    textAlign: "center",
  },
  auroraLevelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  auroraLevelDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.glacier,
  },
  auroraLevelText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    marginLeft: 4,
  },
});
