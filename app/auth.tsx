import { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { AuroraBackground } from "@/components/AuroraBackground";
import { StarField } from "@/components/StarField";
import { GlassCard } from "@/components/GlassCard";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";

type AuthMode = "signin" | "signup";
type SignupRole = "customer" | "vendor";

export default function AuthScreen() {
  const { signIn, signUp, continueAsGuest } = useAuth();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<AuthMode>("signup");
  const [signupRole, setSignupRole] = useState<SignupRole>("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    setError("");
    if (!email.trim() || !password.trim()) {
      setError("Please fill in all fields");
      return;
    }
    if (mode === "signup" && !fullName.trim()) {
      setError("Please enter your name");
      return;
    }
    if (mode === "signup" && signupRole === "vendor" && !businessName.trim()) {
      setError("Please enter your business name");
      return;
    }
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (mode === "signup") {
        await signUp(
          email.trim(),
          password,
          fullName.trim(),
          signupRole,
          signupRole === "vendor" ? businessName.trim() : undefined,
        );
        if (signupRole === "vendor") {
          router.replace("/vendor-pending");
        } else {
          router.replace("/onboarding");
        }
      } else {
        const result = await signIn(email.trim(), password);
        if (result.role === "vendor") {
          router.replace("/vendor-pending");
        } else {
          router.replace("/(tabs)");
        }
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGuestMode() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await continueAsGuest();
    router.replace("/(tabs)");
  }

  function handleSocialAuth(provider: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      `${provider} Sign In`,
      `${provider} authentication will be available soon on PickRV.com. For now, use email or continue as guest.`,
      [{ text: "OK" }],
    );
  }

  return (
    <AuroraBackground>
      <StarField count={25} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + 30 + (Platform.OS === "web" ? 67 : 0),
              paddingBottom: insets.bottom + 30 + (Platform.OS === "web" ? 34 : 0),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.delay(100).duration(600)} style={styles.logoSection}>
            <LinearGradient
              colors={[Colors.auroraGreen, Colors.auroraPurple]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoBadge}
            >
              <MaterialCommunityIcons name="rv-truck" size={32} color="#fff" />
            </LinearGradient>
            <Text style={styles.logoTitle}>PickRV</Text>
            <Text style={styles.logoSubtitle}>Rent anything, anywhere in the US</Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(200).duration(600)} style={styles.socialSection}>
            <AnimatedPressable
              onPress={() => handleSocialAuth("Google")}
              style={styles.socialButton}
              scaleDown={0.97}
              haptic="none"
            >
              <View style={[styles.socialIconWrap, { backgroundColor: "#4285F4" + "20" }]}>
                <Ionicons name="logo-google" size={20} color="#4285F4" />
              </View>
              <Text style={styles.socialButtonText}>Continue with Google</Text>
            </AnimatedPressable>

            <AnimatedPressable
              onPress={() => handleSocialAuth("Apple")}
              style={styles.socialButton}
              scaleDown={0.97}
              haptic="none"
            >
              <View style={[styles.socialIconWrap, { backgroundColor: "#fff" + "15" }]}>
                <Ionicons name="logo-apple" size={20} color="#fff" />
              </View>
              <Text style={styles.socialButtonText}>Continue with Apple</Text>
            </AnimatedPressable>

            <AnimatedPressable
              onPress={() => handleSocialAuth("Facebook")}
              style={styles.socialButton}
              scaleDown={0.97}
              haptic="none"
            >
              <View style={[styles.socialIconWrap, { backgroundColor: "#1877F2" + "20" }]}>
                <Ionicons name="logo-facebook" size={20} color="#1877F2" />
              </View>
              <Text style={styles.socialButtonText}>Continue with Facebook</Text>
            </AnimatedPressable>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(300).duration(500)} style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or use email</Text>
            <View style={styles.dividerLine} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(350).duration(600)}>
            <GlassCard style={styles.formCard}>
              <View style={styles.tabs}>
                <Pressable
                  onPress={() => { setMode("signup"); setError(""); }}
                  style={({ pressed }) => [styles.tab, mode === "signup" && styles.tabActive, pressed && { opacity: 0.7 }]}
                >
                  <Text style={[styles.tabText, mode === "signup" && styles.tabTextActive]}>
                    Sign Up
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => { setMode("signin"); setError(""); }}
                  style={({ pressed }) => [styles.tab, mode === "signin" && styles.tabActive, pressed && { opacity: 0.7 }]}
                >
                  <Text style={[styles.tabText, mode === "signin" && styles.tabTextActive]}>
                    Sign In
                  </Text>
                </Pressable>
              </View>

              {mode === "signup" && (
                <>
                  <View style={styles.roleSegment}>
                    <Pressable
                      onPress={() => { setSignupRole("customer"); setError(""); }}
                      style={[styles.roleOption, signupRole === "customer" && styles.roleOptionActive]}
                    >
                      <Ionicons
                        name="compass-outline"
                        size={16}
                        color={signupRole === "customer" ? Colors.auroraGreen : Colors.frost}
                      />
                      <Text style={[styles.roleText, signupRole === "customer" && styles.roleTextActive]}>
                        I want to rent
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => { setSignupRole("vendor"); setError(""); }}
                      style={[styles.roleOption, signupRole === "vendor" && styles.roleOptionActive]}
                    >
                      <Ionicons
                        name="briefcase-outline"
                        size={16}
                        color={signupRole === "vendor" ? Colors.auroraBlue : Colors.frost}
                      />
                      <Text style={[styles.roleText, signupRole === "vendor" && styles.roleTextActive]}>
                        I want to host
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.inputWrap}>
                    <Ionicons name="person-outline" size={18} color={Colors.frost} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="Full Name"
                      placeholderTextColor={Colors.frost + "80"}
                      value={fullName}
                      onChangeText={setFullName}
                      autoCapitalize="words"
                    />
                  </View>

                  {signupRole === "vendor" && (
                    <View style={styles.inputWrap}>
                      <Ionicons name="briefcase-outline" size={18} color={Colors.frost} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Business Name"
                        placeholderTextColor={Colors.frost + "80"}
                        value={businessName}
                        onChangeText={setBusinessName}
                        autoCapitalize="words"
                      />
                    </View>
                  )}
                </>
              )}

              <View style={styles.inputWrap}>
                <Ionicons name="mail-outline" size={18} color={Colors.frost} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor={Colors.frost + "80"}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              </View>

              <View style={styles.inputWrap}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.frost} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.inputPassword]}
                  placeholder="Password"
                  placeholderTextColor={Colors.frost + "80"}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color={Colors.frost}
                  />
                </Pressable>
              </View>

              {!!error && (
                <View style={styles.errorWrap}>
                  <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={handleSubmit}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                ]}
              >
                <LinearGradient
                  colors={[Colors.auroraGreen, Colors.auroraBlue]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitGradient}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.submitText}>
                      {mode === "signup"
                        ? signupRole === "vendor"
                          ? "Create Vendor Account"
                          : "Create Account"
                        : "Sign In"}
                    </Text>
                  )}
                </LinearGradient>
              </Pressable>
            </GlassCard>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(500).duration(600)} style={styles.guestSection}>
            <AnimatedPressable
              onPress={handleGuestMode}
              style={styles.guestButton}
              scaleDown={0.97}
              haptic="none"
            >
              <Ionicons name="compass-outline" size={20} color={Colors.auroraGreen} />
              <Text style={styles.guestButtonText}>Explore as Guest</Text>
            </AnimatedPressable>
            <Text style={styles.guestHint}>Browse vehicles and listings across all 50 states</Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuroraBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  logoSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  logoTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 26,
    color: Colors.snow,
  },
  logoSubtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.frost,
    marginTop: 4,
  },
  socialSection: {
    width: "100%",
    maxWidth: 400,
    gap: 10,
    marginBottom: 20,
  },
  socialButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 14,
  },
  socialIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  socialButtonText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 15,
    color: Colors.snow,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    maxWidth: 400,
    gap: 12,
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.glassBorder,
  },
  dividerText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: Colors.frost,
  },
  formCard: {
    width: "100%",
    maxWidth: 400,
    padding: 20,
    gap: 14,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: Colors.midnight + "80",
    borderRadius: 12,
    padding: 4,
    marginBottom: 4,
  },
  roleSegment: {
    flexDirection: "row",
    backgroundColor: Colors.midnight + "60",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 4,
    gap: 4,
  },
  roleOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  roleOptionActive: {
    backgroundColor: Colors.glass,
  },
  roleText: {
    fontFamily: "Outfit_500Medium",
    fontSize: 13,
    color: Colors.frost,
  },
  roleTextActive: {
    color: Colors.snow,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  tabActive: {
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  tabText: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.frost,
  },
  tabTextActive: {
    color: Colors.snow,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.midnight + "60",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    paddingHorizontal: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    color: Colors.snow,
    paddingVertical: 14,
  },
  inputPassword: {
    paddingRight: 40,
  },
  eyeButton: {
    position: "absolute",
    right: 14,
    padding: 4,
  },
  errorWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
  },
  errorText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: Colors.danger,
  },
  submitButton: {
    borderRadius: 14,
    overflow: "hidden",
    marginTop: 2,
  },
  submitGradient: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  submitText: {
    fontFamily: "Outfit_700Bold",
    fontSize: 16,
    color: "#fff",
  },
  guestSection: {
    alignItems: "center",
    marginTop: 24,
    gap: 8,
  },
  guestButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: Colors.auroraGreen + "10",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.auroraGreen + "30",
  },
  guestButtonText: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 15,
    color: Colors.auroraGreen,
  },
  guestHint: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
});
