import { StyleSheet, View, Text, Pressable, Linking, Platform, ScrollView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { AuroraBackground } from "@/components/AuroraBackground";
import { GlassCard } from "@/components/GlassCard";
import { useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";

const PORTAL_URL =
  (process.env.EXPO_PUBLIC_DOMAIN
    ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
    : "https://pickrv.com") + "/vendor";

const STEPS = [
  {
    icon: "person-circle-outline",
    title: "Complete your business profile",
    body: "Add your address, contact info, and description.",
  },
  {
    icon: "card-outline",
    title: "Connect Stripe for payouts",
    body: "Verify your identity with Stripe Connect — required by IRS for payouts.",
  },
  {
    icon: "images-outline",
    title: "Add your first listing",
    body: "Upload photos, set pricing, mark availability.",
  },
  {
    icon: "shield-checkmark-outline",
    title: "Wait for admin approval",
    body: "We review new vendors within 1–2 business days.",
  },
] as const;

export default function VendorPendingScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();

  async function openPortal() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Linking.openURL(PORTAL_URL);
    } catch {
      // ignore
    }
  }

  async function handleSignOut() {
    await signOut();
    router.replace("/auth");
  }

  return (
    <AuroraBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 30 + (Platform.OS === "web" ? 67 : 0),
            paddingBottom: insets.bottom + 30 + (Platform.OS === "web" ? 34 : 0),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).duration(600)} style={styles.headerSection}>
          <LinearGradient
            colors={[Colors.auroraGreen, Colors.auroraBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconBadge}
          >
            <MaterialCommunityIcons name="party-popper" size={36} color="#fff" />
          </LinearGradient>
          <Text style={styles.title}>You&apos;re in, {user?.fullName?.split(" ")[0] ?? "vendor"}!</Text>
          <Text style={styles.subtitle}>
            Your PickRV vendor account is created. Here&apos;s how to get listings live.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)} style={styles.stepsWrap}>
          {STEPS.map((step, i) => (
            <GlassCard key={step.title} style={styles.stepCard}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{i + 1}</Text>
              </View>
              <View style={styles.stepBody}>
                <View style={styles.stepHeaderRow}>
                  <Ionicons name={step.icon as any} size={18} color={Colors.auroraGreen} />
                  <Text style={styles.stepTitle}>{step.title}</Text>
                </View>
                <Text style={styles.stepDescription}>{step.body}</Text>
              </View>
            </GlassCard>
          ))}
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(400).duration(600)} style={styles.ctaSection}>
          <Pressable
            onPress={openPortal}
            style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
          >
            <LinearGradient
              colors={[Colors.auroraGreen, Colors.auroraBlue]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryGradient}
            >
              <Ionicons name="open-outline" size={18} color="#fff" />
              <Text style={styles.primaryText}>Open Vendor Portal</Text>
            </LinearGradient>
          </Pressable>

          <Text style={styles.hint}>
            Vendor management lives in our web portal — bigger calendars, better tables, faster bulk edits.
          </Text>

          <Pressable onPress={handleSignOut} style={styles.signOutButton}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </AuroraBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  headerSection: {
    alignItems: "center",
    marginBottom: 32,
    maxWidth: 400,
  },
  iconBadge: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },
  title: {
    fontFamily: "Outfit_700Bold",
    fontSize: 26,
    color: Colors.snow,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    color: Colors.frost,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 22,
  },
  stepsWrap: {
    width: "100%",
    maxWidth: 400,
    gap: 12,
    marginBottom: 28,
  },
  stepCard: {
    flexDirection: "row",
    padding: 16,
    gap: 14,
    alignItems: "flex-start",
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.auroraGreen + "20",
    borderWidth: 1,
    borderColor: Colors.auroraGreen + "40",
    justifyContent: "center",
    alignItems: "center",
  },
  stepNumberText: {
    fontFamily: "Outfit_700Bold",
    fontSize: 14,
    color: Colors.auroraGreen,
  },
  stepBody: {
    flex: 1,
    gap: 4,
  },
  stepHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.snow,
    flex: 1,
  },
  stepDescription: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: Colors.frost,
    lineHeight: 18,
  },
  ctaSection: {
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    gap: 14,
  },
  primaryButton: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
  },
  primaryGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
  },
  primaryText: {
    fontFamily: "Outfit_700Bold",
    fontSize: 16,
    color: "#fff",
  },
  hint: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    textAlign: "center",
    paddingHorizontal: 12,
    lineHeight: 18,
  },
  signOutButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 6,
  },
  signOutText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 14,
    color: Colors.frost,
    textDecorationLine: "underline",
  },
});
