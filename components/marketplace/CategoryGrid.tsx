import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import {
  CategoryRow,
  CategorySlug,
  CATEGORY_TAGLINES,
  categoryAccent,
} from "@/lib/marketplace";

interface CategoryGridProps {
  categories: CategoryRow[];
  selectedSlug?: CategorySlug | null;
  onSelect: (slug: CategorySlug) => void;
}

const ICONS: Record<CategorySlug, keyof typeof Ionicons.glyphMap> = {
  rv: "bus-outline",
  motor: "car-sport-outline",
  boat: "boat-outline",
  jet_ski: "water-outline",
  snowmobile: "snow-outline",
  jeep: "car-outline",
  equipment: "construct-outline",
  trailer: "cube-outline",
};

export function CategoryGrid({ categories, selectedSlug, onSelect }: CategoryGridProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {categories.map((cat) => {
        const accent = cat.accentColor || categoryAccent(cat.slug);
        const isSelected = selectedSlug === cat.slug;
        return (
          <AnimatedPressable
            key={cat.id}
            onPress={() => onSelect(cat.slug)}
            style={[
              styles.chip,
              { borderColor: isSelected ? accent : Colors.glassBorder },
              isSelected && { backgroundColor: accent + "22" },
            ]}
            testID={`category-chip-${cat.slug}`}
          >
            <View style={[styles.iconWrap, { backgroundColor: accent + "26" }]}>
              <Ionicons name={ICONS[cat.slug] || "car-outline"} size={20} color={accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{cat.name}</Text>
              <Text style={styles.tagline} numberOfLines={1}>
                {CATEGORY_TAGLINES[cat.slug] || ""}
              </Text>
            </View>
          </AnimatedPressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, gap: 10, paddingVertical: 4 },
  chip: {
    width: 220,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: Colors.glass,
    borderWidth: 1,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  tagline: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, marginTop: 2 },
});
