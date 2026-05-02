import { StyleSheet, Text, View } from "react-native";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { FeaturedState } from "@/lib/marketplace";

export function StateCard({ state, onPress }: { state: FeaturedState; onPress: () => void }) {
  const accent = state.accentColor || Colors.auroraGreen;
  const accent2 = state.secondaryColor || Colors.auroraPurple;
  return (
    <AnimatedPressable onPress={onPress} style={styles.card} testID={`state-card-${state.code}`}>
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: accent + "26" }]} />
      <View style={[styles.gradientStrip, { backgroundColor: accent }]} />
      <View style={[styles.gradientStripBottom, { backgroundColor: accent2 }]} />
      <View style={styles.content}>
        <Text style={styles.code}>{state.code}</Text>
        <Text style={styles.name} numberOfLines={1}>
          {state.name}
        </Text>
        {state.tagline ? (
          <Text style={styles.tagline} numberOfLines={1}>
            {state.tagline}
          </Text>
        ) : null}
        <Text style={[styles.count, { color: accent }]}>
          {state.listingsCount} {state.listingsCount === 1 ? "listing" : "listings"}
        </Text>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 160,
    height: 130,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    position: "relative",
  },
  gradientStrip: { position: "absolute", top: 0, left: 0, right: 0, height: 3 },
  gradientStripBottom: { position: "absolute", bottom: 0, left: 0, right: 0, height: 3 },
  content: { padding: 14, gap: 4, justifyContent: "space-between", flex: 1 },
  code: { fontFamily: "Outfit_700Bold", fontSize: 24, color: Colors.snow },
  name: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  tagline: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
  count: { fontFamily: "DMSans_700Bold", fontSize: 11, marginTop: 2 },
});
