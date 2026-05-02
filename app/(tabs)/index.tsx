import { ScrollView, StyleSheet, View, Text, Pressable, Platform, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAuth } from "@/contexts/AuthContext";
import { useBooking } from "@/contexts/BookingContext";
import { GlassCard } from "@/components/GlassCard";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { TripCountdown } from "@/components/TripCountdown";
import { BookingStatusTracker } from "@/components/BookingStatusTracker";
import { VehicleCard } from "@/components/VehicleCard";
import { QuickActions } from "@/components/QuickActions";
import { ActivityFeed } from "@/components/ActivityFeed";
import { TripCostCalculator } from "@/components/widgets/TripCostCalculator";
import { VehicleMatchQuiz } from "@/components/widgets/VehicleMatchQuiz";
import { SeasonalPriceIndex } from "@/components/widgets/SeasonalPriceIndex";
import { StateDemandPulse } from "@/components/widgets/StateDemandPulse";
import { FLEET, getVehicleById } from "@/lib/data";
import Colors from "@/constants/colors";

const { width } = Dimensions.get("window");

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const { activeBooking, activities } = useBooking();
  const insets = useSafeAreaInsets();
  const firstName = user?.fullName?.split(" ")[0] || "Explorer";

  // Legacy FLEET id lookup (used until live listing detail screen lands).
  // ApiBooking exposes listingId; matching FLEET entries by id is best-effort.
  const bookedVehicle = activeBooking ? getVehicleById(activeBooking.listingId) ?? null : null;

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
          <AnimatedPressable style={styles.notifButton} scaleDown={0.88}>
            <Ionicons name="notifications-outline" size={22} color={Colors.snow} />
          </AnimatedPressable>
        </Animated.View>

        {activeBooking && (
          <Animated.View entering={FadeInDown.delay(150).duration(600)}>
            <TripCountdown
              targetDate={activeBooking.startDate}
              label="Your Trip Begins In"
            />
          </Animated.View>
        )}

        {activeBooking && (
          <Animated.View entering={FadeInDown.delay(200).duration(600)}>
            <BookingStatusTracker status={activeBooking.status} />
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(250).duration(500)}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <QuickActions />
        </Animated.View>

        {bookedVehicle && (
          <Animated.View entering={FadeInDown.delay(300).duration(600)}>
            <Text style={styles.sectionTitle}>Your Vehicle</Text>
            <VehicleCard vehicle={bookedVehicle} />
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(350).duration(600)}>
          <Text style={styles.sectionTitle}>Our Fleet</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.fleetScroll}
          >
            {FLEET.filter((v) => v.id !== bookedVehicle?.id).map((vehicle) => (
              <FleetPreviewCard key={vehicle.id} vehicle={vehicle} />
            ))}
          </ScrollView>
        </Animated.View>

        {activeBooking && (
          <Animated.View entering={FadeInDown.delay(400).duration(600)}>
            <GlassCard style={styles.tripCard}>
              <LinearGradient
                colors={[Colors.auroraGreen + "12", Colors.auroraBlue + "08"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.tripHeader}>
                <View style={styles.tripIconWrap}>
                  <Ionicons name="navigate-outline" size={20} color={Colors.auroraGreen} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tripTitle}>{activeBooking.route ?? "Your Trip"}</Text>
                  <Text style={styles.tripSubtitle}>
                    {new Date(activeBooking.startDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    –{" "}
                    {new Date(activeBooking.endDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </Text>
                </View>
                <View style={styles.tripPrice}>
                  <Text style={styles.tripPriceValue}>
                    ${(activeBooking.totalPrice / 100).toFixed(0)}
                  </Text>
                  <Text style={styles.tripPriceLabel}>total</Text>
                </View>
              </View>
              <View style={styles.tripLocRow}>
                <View style={styles.tripLocItem}>
                  <View style={styles.tripLocDot} />
                  <View>
                    <Text style={styles.tripLocLabel}>Pickup</Text>
                    <Text style={styles.tripLocValue}>{activeBooking.pickupLocation ?? "—"}</Text>
                  </View>
                </View>
                <View style={styles.tripLocDivider} />
                <View style={styles.tripLocItem}>
                  <View style={[styles.tripLocDot, { backgroundColor: Colors.auroraPurple }]} />
                  <View>
                    <Text style={styles.tripLocLabel}>Dropoff</Text>
                    <Text style={styles.tripLocValue}>{activeBooking.dropoffLocation ?? "—"}</Text>
                  </View>
                </View>
              </View>
            </GlassCard>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(420).duration(600)} style={styles.toolsHeader}>
          <View style={styles.toolsTitleRow}>
            <Ionicons name="flash" size={18} color={Colors.auroraGreen} />
            <Text style={styles.sectionTitle}>Smart tools</Text>
          </View>
          <Text style={styles.toolsSubtitle}>Plan, compare and save in seconds</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(440).duration(600)}>
          <TripCostCalculator />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(460).duration(600)}>
          <VehicleMatchQuiz />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(480).duration(600)}>
          <SeasonalPriceIndex />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(500).duration(600)}>
          <StateDemandPulse />
        </Animated.View>

        {activities.length > 0 && (
          <Animated.View entering={FadeInDown.delay(540).duration(600)}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <ActivityFeed activities={activities} />
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(580).duration(600)}>
          <Text style={styles.sectionTitle}>Northern Lights Forecast</Text>
          <GlassCard style={styles.auroraCard}>
            <LinearGradient
              colors={[Colors.auroraPurple + "15", Colors.auroraGreen + "10"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Ionicons name="moon-outline" size={28} color={Colors.auroraPurple} />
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

function FleetPreviewCard({ vehicle }: { vehicle: typeof FLEET[number] }) {
  return (
    <AnimatedPressable scaleDown={0.95} haptic="light">
      <GlassCard style={styles.fleetCard}>
        <View style={[styles.fleetIconCircle, { backgroundColor: vehicle.accentColor + "18" }]}>
          <MaterialCommunityIcons name={vehicle.iconName as any} size={24} color={vehicle.accentColor} />
        </View>
        <Text style={styles.fleetName}>{vehicle.name}</Text>
        <Text style={styles.fleetType}>{vehicle.length} · Sleeps {vehicle.sleeps}</Text>
        <View style={styles.fleetPriceRow}>
          <Text style={[styles.fleetPrice, { color: vehicle.accentColor }]}>${vehicle.pricePerDay}</Text>
          <Text style={styles.fleetPriceUnit}>/day</Text>
        </View>
      </GlassCard>
    </AnimatedPressable>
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
  sectionTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    color: Colors.snow,
    marginBottom: 4,
  },
  toolsHeader: { gap: 4, marginTop: 4 },
  toolsTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  toolsSubtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  fleetScroll: {
    gap: 12,
    paddingRight: 20,
  },
  fleetCard: {
    width: 150,
    padding: 14,
    gap: 8,
  },
  fleetIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  fleetName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.snow,
  },
  fleetType: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  fleetPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
  },
  fleetPrice: {
    fontFamily: "Outfit_700Bold",
    fontSize: 18,
  },
  fleetPriceUnit: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  tripCard: {
    padding: 18,
    gap: 14,
    overflow: "hidden",
  },
  tripHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  tripIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.auroraGreen + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  tripTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
  },
  tripSubtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  tripPrice: {
    alignItems: "flex-end",
  },
  tripPriceValue: {
    fontFamily: "Outfit_700Bold",
    fontSize: 18,
    color: Colors.auroraGreen,
  },
  tripPriceLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  tripLocRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.glassBorder,
  },
  tripLocItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tripLocDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.auroraGreen,
  },
  tripLocLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  tripLocValue: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.snow,
  },
  tripLocDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.glassBorder,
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
