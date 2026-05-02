import { useState } from "react";
import { ScrollView, StyleSheet, View, Text, Pressable, Switch, Platform, Alert } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { GlassCard } from "@/components/GlassCard";
import { SocialView } from "@/components/SocialView";
import { useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";

type ProfileView = "profile" | "social";

const TRAVEL_STYLE_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  adventure: { label: "Adventurer", icon: "compass", color: Colors.auroraGreen },
  comfort: { label: "Comfort Cruiser", icon: "bed", color: Colors.auroraBlue },
  budget: { label: "Budget Explorer", icon: "wallet", color: Colors.gold },
  family: { label: "Family Voyager", icon: "people", color: Colors.auroraPurple },
};

export default function ProfileScreen() {
  const { user, signOut, updateProfile, isGuest } = useAuth();
  const insets = useSafeAreaInsets();
  const [profileView, setProfileView] = useState<ProfileView>("profile");
  const [notifications, setNotifications] = useState(user?.notificationsEnabled ?? true);
  const [metric, setMetric] = useState(user?.useMetric ?? false);

  const travelInfo = user?.travelStyle ? TRAVEL_STYLE_LABELS[user.travelStyle] : null;

  async function handleSignOut() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await signOut();
    router.replace("/onboarding");
  }

  function handleToggleNotifications(value: boolean) {
    setNotifications(value);
    updateProfile({ notificationsEnabled: value });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function handleToggleMetric(value: boolean) {
    setMetric(value);
    updateProfile({ useMetric: value });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  const initials = user?.fullName
    ? user.fullName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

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
        <Animated.View entering={FadeInDown.delay(100).duration(600)} style={styles.profileHeader}>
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
              <Text style={styles.profileEmail}>Browsing mode</Text>
              <Pressable
                onPress={() => router.replace("/auth")}
                style={({ pressed }) => [styles.guestCtaButton, pressed && { opacity: 0.85 }]}
              >
                <LinearGradient
                  colors={[Colors.auroraGreen, Colors.auroraBlue]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.guestCtaGradient}
                >
                  <Ionicons name="person-add-outline" size={18} color="#fff" />
                  <Text style={styles.guestCtaText}>Create Account to Save Progress</Text>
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
                <Pressable style={styles.cameraButton}>
                  <Ionicons name="camera" size={14} color="#fff" />
                </Pressable>
              </View>
              <Text style={styles.profileName}>{user?.fullName || "Explorer"}</Text>
              <Text style={styles.profileEmail}>{user?.email || ""}</Text>
              {travelInfo && (
                <View style={[styles.travelBadge, { backgroundColor: travelInfo.color + "20" }]}>
                  <Ionicons name={travelInfo.icon as any} size={14} color={travelInfo.color} />
                  <Text style={[styles.travelBadgeText, { color: travelInfo.color }]}>{travelInfo.label}</Text>
                </View>
              )}
            </>
          )}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(500)} style={styles.viewToggle}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setProfileView("profile");
            }}
            style={({ pressed }) => [styles.viewToggleBtn, profileView === "profile" && styles.viewToggleBtnActive, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]}
          >
            <Ionicons name="person-outline" size={16} color={profileView === "profile" ? Colors.auroraGreen : Colors.frost} />
            <Text style={[styles.viewToggleLabel, profileView === "profile" && styles.viewToggleLabelActive]}>Settings</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setProfileView("social");
            }}
            style={({ pressed }) => [styles.viewToggleBtn, profileView === "social" && styles.viewToggleBtnActive, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]}
          >
            <Ionicons name="people-outline" size={16} color={profileView === "social" ? Colors.auroraGreen : Colors.frost} />
            <Text style={[styles.viewToggleLabel, profileView === "social" && styles.viewToggleLabelActive]}>Social</Text>
          </Pressable>
        </Animated.View>

        {profileView === "social" && <SocialView />}

        {profileView === "profile" && (
        <>
        <Animated.View entering={FadeInDown.delay(200).duration(600)}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <GlassCard style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Ionicons name="notifications-outline" size={20} color={Colors.auroraBlue} />
                <Text style={styles.settingLabel}>Notifications</Text>
              </View>
              <Switch
                value={notifications}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: Colors.glacier, true: Colors.auroraGreen + "60" }}
                thumbColor={notifications ? Colors.auroraGreen : Colors.frost}
              />
            </View>
            <View style={styles.settingDivider} />
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Ionicons name="speedometer-outline" size={20} color={Colors.auroraBlue} />
                <View>
                  <Text style={styles.settingLabel}>Use Kilometers</Text>
                  <Text style={styles.settingHint}>{metric ? "km" : "mi"}</Text>
                </View>
              </View>
              <Switch
                value={metric}
                onValueChange={handleToggleMetric}
                trackColor={{ false: Colors.glacier, true: Colors.auroraGreen + "60" }}
                thumbColor={metric ? Colors.auroraGreen : Colors.frost}
              />
            </View>
            <View style={styles.settingDivider} />
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Ionicons name="moon-outline" size={20} color={Colors.auroraBlue} />
                <Text style={styles.settingLabel}>Dark Mode</Text>
              </View>
              <View style={styles.alwaysOnBadge}>
                <Text style={styles.alwaysOnText}>Always On</Text>
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(250).duration(600)}>
          <Text style={styles.sectionTitle}>Shop</Text>
          <GlassCard style={styles.settingsCard}>
            <Pressable
              onPress={() => router.push("/shop")}
              style={styles.settingRow}
              testID="profile-shop-link"
            >
              <View style={styles.settingLeft}>
                <Ionicons name="bag-outline" size={20} color={Colors.gold} />
                <Text style={styles.settingLabel}>PickRV Shop</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
            </Pressable>
            <View style={styles.settingDivider} />
            <Pressable
              onPress={() => router.push("/shop/orders")}
              style={styles.settingRow}
              testID="profile-orders-link"
            >
              <View style={styles.settingLeft}>
                <Ionicons name="receipt-outline" size={20} color={Colors.auroraGreen} />
                <Text style={styles.settingLabel}>My Orders</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
            </Pressable>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(600)}>
          <Text style={styles.sectionTitle}>About</Text>
          <GlassCard style={styles.settingsCard}>
            <Pressable style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Ionicons name="information-circle-outline" size={20} color={Colors.frost} />
                <Text style={styles.settingLabel}>About PickRV</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
            </Pressable>
            <View style={styles.settingDivider} />
            <Pressable style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <Ionicons name="help-circle-outline" size={20} color={Colors.frost} />
                <Text style={styles.settingLabel}>Help & Support</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.frost} />
            </Pressable>
          </GlassCard>
        </Animated.View>

        {!isGuest && (
        <Animated.View entering={FadeInDown.delay(400).duration(600)}>
          <Pressable onPress={handleSignOut} style={({ pressed }) => [styles.signOutButton, pressed && { opacity: 0.8 }]}>
            <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </Animated.View>
        )}
        </>
        )}

        <Text style={styles.versionText}>v1.0.0 — PickRV.com 2026</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  scrollContent: { paddingHorizontal: 20, gap: 16 },
  profileHeader: { alignItems: "center", paddingVertical: 8, gap: 6 },
  avatarWrap: { position: "relative", marginBottom: 8 },
  avatarGradient: { width: 80, height: 80, borderRadius: 28, justifyContent: "center", alignItems: "center" },
  avatarText: { fontFamily: "Outfit_700Bold", fontSize: 28, color: "#fff" },
  cameraButton: { position: "absolute", bottom: -2, right: -2, width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.glacier, justifyContent: "center", alignItems: "center", borderWidth: 2, borderColor: Colors.midnight },
  profileName: { fontFamily: "Outfit_700Bold", fontSize: 22, color: Colors.snow },
  profileEmail: { fontFamily: "DMSans_400Regular", fontSize: 14, color: Colors.frost },
  travelBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginTop: 4 },
  travelBadgeText: { fontFamily: "Outfit_600SemiBold", fontSize: 13 },
  viewToggle: { flexDirection: "row", gap: 6, backgroundColor: Colors.glass, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: Colors.glassBorder },
  viewToggleBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10 },
  viewToggleBtnActive: { backgroundColor: Colors.auroraGreen + "15", borderWidth: 1, borderColor: Colors.auroraGreen + "25" },
  viewToggleLabel: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.frost },
  viewToggleLabelActive: { color: Colors.auroraGreen },
  sectionTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 18, color: Colors.snow },
  settingsCard: { padding: 4 },
  settingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, paddingHorizontal: 12 },
  settingLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  settingLabel: { fontFamily: "DMSans_400Regular", fontSize: 15, color: Colors.snow },
  settingHint: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  settingDivider: { height: 1, backgroundColor: Colors.glassBorder, marginHorizontal: 12 },
  alwaysOnBadge: { backgroundColor: Colors.glassLight, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: Colors.glassBorder },
  alwaysOnText: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  signOutButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, backgroundColor: Colors.danger + "10", borderRadius: 16, borderWidth: 1, borderColor: Colors.danger + "30" },
  signOutText: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.danger },
  guestCtaButton: { borderRadius: 14, overflow: "hidden", marginTop: 12, width: "100%" },
  guestCtaGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, paddingHorizontal: 20 },
  guestCtaText: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: "#fff" },
  versionText: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, textAlign: "center", marginTop: 8, marginBottom: 16 },
});
