import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";

export default function IndexScreen() {
  const { user, isLoading, isOnboardingComplete, isGuest } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (isGuest) {
      router.replace("/(tabs)");
    } else if (!user) {
      router.replace("/onboarding");
    } else if (!isOnboardingComplete) {
      router.replace("/onboarding");
    } else {
      router.replace("/(tabs)");
    }
  }, [user, isLoading, isOnboardingComplete, isGuest]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.auroraGreen} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.midnight,
    justifyContent: "center",
    alignItems: "center",
  },
});
