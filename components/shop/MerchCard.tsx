import { Image, StyleSheet, Text, View, ViewStyle } from "react-native";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { MerchDesign } from "@/lib/shop";

interface Props {
  design: MerchDesign;
  onPress?: () => void;
  style?: ViewStyle;
  fromCents?: number | null;
}

export function MerchCard({ design, onPress, style, fromCents }: Props) {
  const accent = design.stateAccentColor || Colors.auroraGreen;
  return (
    <AnimatedPressable
      onPress={onPress}
      style={[styles.card, style]}
      testID={`merch-card-${design.id}`}
    >
      <View style={styles.cover}>
        <Image source={{ uri: design.imageUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        <View style={[styles.pill, { borderColor: accent }]}>
          <Text style={[styles.pillText, { color: accent }]}>
            {(design.stateCode ?? "PICKRV").toUpperCase()}
          </Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{design.title}</Text>
        <Text style={styles.theme} numberOfLines={1}>{design.theme.toUpperCase()}</Text>
        {fromCents != null && (
          <Text style={styles.price}>From ${(fromCents / 100).toFixed(2)}</Text>
        )}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 160,
    borderRadius: 18,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: "hidden",
  },
  cover: { height: 160, backgroundColor: Colors.arcticNight, position: "relative" },
  pill: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: "rgba(11,17,32,0.7)",
    borderWidth: 1,
  },
  pillText: { fontFamily: "DMSans_700Bold", fontSize: 9, letterSpacing: 0.6 },
  body: { padding: 12, gap: 2 },
  title: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  theme: { fontFamily: "DMSans_700Bold", fontSize: 9, color: Colors.frost, letterSpacing: 0.5 },
  price: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.auroraGreen, marginTop: 4 },
});
