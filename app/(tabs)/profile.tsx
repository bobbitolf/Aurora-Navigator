import { useMemo } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";
import { GlassCard } from "@/components/GlassCard";
import { useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";
import type { ApiBooking } from "@/contexts/BookingContext";

const PORTAL_URL =
  (process.env.EXPO_PUBLIC_DOMAIN
    ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
    : "https://pickrv.com") + "/vendor";

interface ReviewsResponse {
  reviews: Array<{ id: string }>;
}

export default function ProfileScreen() {
  const { user, signOut, updateProfile, isGuest } = useAuth();
  const insets = useSafeAreaInsets();

  // Live counts for the quick-link cards. Both endpoints already exist; we
  // pull just the length (any error → just hide the count, no UI break).
  const bookingsQ = useQuery<{ bookings: ApiBooking[] }>({
    queryKey: ["/api/bookings/mine"],
    enabled: !isGuest,
  });
  const reviewsQ = useQuery<ReviewsResponse>({
    queryKey: ["/api/reviews/mine"],
    enabled: !isGuest,
  });

  const tripCount = bookingsQ.data?.bookings?.length ?? 0;
  const reviewCount = reviewsQ.data?.reviews?.length ?? 0;

  const memberSince = useMemo(() => {
    if (!user?.createdAt) return null;
    const d = new Date(user.createdAt);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
  }, [user?.createdAt]);

  const initials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  async function handleSignOut() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await signOut();
    router.replace("/onboarding");
  }

  function handleToggleNotifications(value: boolean) {
    updateProfile({ notificationsEnabled: value });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function handleToggleMetric(value: boolean) {
    updateProfile({ useMetric: value });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function openVendorPortal() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(PORTAL_URL).catch(() =>
      Alert.alert("Could not open portal", "Try again later or visit pickrv.com/vendor."),
    );
  }

  function startHostApplication() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // /vendor-pending walks the customer through the onboarding steps and
    // links out to the Stripe Connect portal — that's the canonical entry.
    router.push("/vendor-pending");
  }

  const isVendor = user?.role === "vendor" || user?.role === "admin" || user?.role === "superadmin";
  const isCustomer = !!user && user.role === "customer";

  return (
    <View style={styles.container}>
      <LinearGradient colors={[Colors.midnight, Colors.arcticNight]} style={StyleSheet.absoluteFill} />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16 + (Platform.OS === "web" ? 67 : 0),
            paddingBottom: 100 + (Platform.OS === "web" ? 34 : 0),
          },
        ]}
        showsVerticalScrollIndicator={false}
        testID="profile-screen"
      >
        {/* ---------- Header ---------- */}
        <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.profileHeader}>
          {isGuest ? (
            <>
              <View style={styles.avatarWrap}>
                <LinearGradient
                  colors={[Colors.glacier, Colors.frost]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.avatarGradient}
                >
                  <Ionicons name="compass" size={32} color={Colors.midnight} />
                </LinearGradient>
              </View>
              <Text style={styles.profileName}>Guest Explorer</Text>
              <Text style={styles.profileEmail}>Sign in to save trips and reviews</Text>
              <Pressable
                onPress={() => router.replace("/auth")}
                style={({ pressed }) => [styles.guestCtaButton, pressed && { opacity: 0.85 }]}
                testID="profile-sign-in"
              >
                <LinearGradient
                  colors={[Colors.auroraGreen, Colors.auroraBlue]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.guestCtaGradient}
                >
                  <Ionicons name="person-add-outline" size={18} color="#fff" />
                  <Text style={styles.guestCtaText}>Sign in or create account</Text>
                </LinearGradient>
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.avatarWrap}>
                <LinearGradient
                  colors={[Colors.auroraGreen, Colors.auroraPurple]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.avatarGradient}
                >
                  <Text style={styles.avatarText}>{initials}</Text>
                </LinearGradient>
              </View>
              <Text style={styles.profileName}>{user?.fullName || "Explorer"}</Text>
              <Text style={styles.profileEmail}>{user?.email || ""}</Text>
              {memberSince && (
                <Text style={styles.memberSince}>Member since {memberSince}</Text>
              )}
            </>
          )}
        </Animated.View>

        {/* ---------- Become a host (customer) / Vendor portal (vendor) ---------- */}
        {isCustomer && (
          <Animated.View entering={FadeInDown.delay(150).duration(500)}>
            <Pressable
              onPress={startHostApplication}
              style={({ pressed }) => [styles.hostCta, pressed && { opacity: 0.9 }]}
              testID="become-host-cta"
            >
              <LinearGradient
                colors={[Colors.auroraGreen + "30", Colors.auroraPurple + "30"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.hostCtaInner}
              >
                <View style={styles.hostIconWrap}>
                  <Ionicons name="business" size={22} color={Colors.auroraGreen} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.hostTitle}>List your RV on PickRV</Text>
                  <Text style={styles.hostSubtitle}>
                    Become a host and earn from your fleet — onboarding takes ~10 min.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.frost} />
              </LinearGradient>
            </Pressable>
          </Animated.View>
        )}

        {isVendor && (
          <Animated.View entering={FadeInDown.delay(150).duration(500)}>
            <Pressable
              onPress={openVendorPortal}
              style={({ pressed }) => [styles.hostCta, pressed && { opacity: 0.9 }]}
              testID="vendor-portal-cta"
            >
              <LinearGradient
                colors={[Colors.gold + "25", Colors.auroraBlue + "20"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.hostCtaInner}
              >
                <View style={styles.hostIconWrap}>
                  <Ionicons name="speedometer" size={22} color={Colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.hostTitle}>Open Vendor Portal</Text>
                  <Text style={styles.hostSubtitle}>
                    Manage listings, payouts and KYC on the web dashboard.
                  </Text>
                </View>
                <Ionicons name="open-outline" size={18} color={Colors.frost} />
              </LinearGradient>
            </Pressable>
          </Animated.View>
        )}

        {/* ---------- Quick links ---------- */}
        {!isGuest && (
          <Animated.View entering={FadeInDown.delay(200).duration(500)}>
            <Text style={styles.sectionTitle}>Activity</Text>
            <GlassCard style={styles.settingsCard}>
              <QuickLink
                icon="calendar-outline"
                tint={Colors.auroraGreen}
                label="Trip history"
                meta={tripCount ? `${tripCount} ${tripCount === 1 ? "booking" : "bookings"}` : "No trips yet"}
                onPress={() => router.push("/(tabs)/bookings")}
                testID="profile-trips-link"
              />
              <Divider />
              <QuickLink
                icon="star-outline"
                tint={Colors.gold}
                label="My reviews"
                meta={
                  reviewCount
                    ? `${reviewCount} written — open a completed trip to review`
                    : "Reviews are left on completed trips"
                }
                onPress={() => router.push("/(tabs)/bookings")}
                testID="profile-reviews-link"
              />
              <Divider />
              <QuickLink
                icon="bag-outline"
                tint={Colors.gold}
                label="Shop & orders"
                onPress={() => router.push("/shop/orders")}
                testID="profile-orders-link"
              />
              <Divider />
              <QuickLink
                icon="card-outline"
                tint={Colors.auroraBlue}
                label="Payment methods"
                meta="Cards are saved per-booking via Stripe"
                onPress={() =>
                  Alert.alert(
                    "Payment methods",
                    "Cards are entered securely on Stripe at checkout — there's no shared wallet. Manage saved cards inside Stripe's checkout when you book.",
                  )
                }
                testID="profile-payments-link"
              />
            </GlassCard>
          </Animated.View>
        )}

        {/* ---------- Settings ---------- */}
        <Animated.View entering={FadeInDown.delay(250).duration(500)}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <GlassCard style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Ionicons name="notifications-outline" size={20} color={Colors.auroraBlue} />
                <Text style={styles.settingLabel}>Notifications</Text>
              </View>
              <Switch
                value={user?.notificationsEnabled ?? true}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: Colors.glacier, true: Colors.auroraGreen + "60" }}
                thumbColor={user?.notificationsEnabled ?? true ? Colors.auroraGreen : Colors.frost}
                disabled={isGuest}
              />
            </View>
            <Divider />
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Ionicons name="speedometer-outline" size={20} color={Colors.auroraBlue} />
                <View>
                  <Text style={styles.settingLabel}>Use kilometers</Text>
                  <Text style={styles.settingHint}>{user?.useMetric ? "km" : "mi"}</Text>
                </View>
              </View>
              <Switch
                value={user?.useMetric ?? false}
                onValueChange={handleToggleMetric}
                trackColor={{ false: Colors.glacier, true: Colors.auroraGreen + "60" }}
                thumbColor={user?.useMetric ? Colors.auroraGreen : Colors.frost}
                disabled={isGuest}
              />
            </View>
          </GlassCard>
        </Animated.View>

        {/* ---------- Help & legal ---------- */}
        <Animated.View entering={FadeInDown.delay(300).duration(500)}>
          <Text style={styles.sectionTitle}>Help</Text>
          <GlassCard style={styles.settingsCard}>
            <QuickLink
              icon="help-circle-outline"
              tint={Colors.frost}
              label="Help & support"
              onPress={() => Linking.openURL("mailto:hello@pickrv.com")}
              testID="profile-help-link"
            />
            <Divider />
            <QuickLink
              icon="information-circle-outline"
              tint={Colors.frost}
              label="About PickRV"
              onPress={() => Linking.openURL("https://pickrv.com")}
              testID="profile-about-link"
            />
          </GlassCard>
        </Animated.View>

        {/* ---------- Sign out ---------- */}
        {!isGuest && (
          <Animated.View entering={FadeInDown.delay(350).duration(500)}>
            <Pressable
              onPress={handleSignOut}
              style={({ pressed }) => [styles.signOutButton, pressed && { opacity: 0.8 }]}
              testID="profile-sign-out"
            >
              <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
              <Text style={styles.signOutText}>Sign out</Text>
            </Pressable>
          </Animated.View>
        )}

        <Text style={styles.versionText}>v1.0.0 — PickRV.com 2026</Text>
      </ScrollView>
    </View>
  );
}

function QuickLink({
  icon,
  tint,
  label,
  meta,
  onPress,
  testID,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  label: string;
  meta?: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.7 }]}
      testID={testID}
    >
      <View style={styles.settingLeft}>
        <Ionicons name={icon} size={20} color={tint} />
        <View>
          <Text style={styles.settingLabel}>{label}</Text>
          {meta && <Text style={styles.settingHint}>{meta}</Text>}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.settingDivider} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  scrollContent: { paddingHorizontal: 20, gap: 16 },
  profileHeader: { alignItems: "center", paddingVertical: 8, gap: 4 },
  avatarWrap: { position: "relative", marginBottom: 8 },
  avatarGradient: {
    width: 80,
    height: 80,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontFamily: "Outfit_700Bold", fontSize: 28, color: "#fff" },
  profileName: { fontFamily: "Outfit_700Bold", fontSize: 22, color: Colors.snow },
  profileEmail: { fontFamily: "DMSans_400Regular", fontSize: 14, color: Colors.frost },
  memberSince: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.frost,
    marginTop: 2,
    letterSpacing: 0.3,
  },
  hostCta: { borderRadius: 18, overflow: "hidden" },
  hostCtaInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  hostIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.glass,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  hostTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.snow },
  hostSubtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    marginTop: 2,
    lineHeight: 16,
  },
  sectionTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 18, color: Colors.snow },
  settingsCard: { padding: 4 },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  settingLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  settingLabel: { fontFamily: "DMSans_500Medium", fontSize: 15, color: Colors.snow },
  settingHint: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
    marginTop: 2,
  },
  settingDivider: { height: 1, backgroundColor: Colors.glassBorder, marginHorizontal: 12 },
  signOutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    backgroundColor: Colors.danger + "10",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.danger + "30",
  },
  signOutText: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.danger },
  guestCtaButton: { borderRadius: 14, overflow: "hidden", marginTop: 12, width: "100%" },
  guestCtaGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  guestCtaText: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: "#fff" },
  versionText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 16,
  },
});
