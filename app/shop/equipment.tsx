import { useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ProductCard } from "@/components/shop/ProductCard";
import { ShopProduct, STORE_CATEGORIES, ProductStoreCategory } from "@/lib/shop";

export default function EquipmentCatalogScreen() {
  const router = useRouter();
  const [category, setCategory] = useState<ProductStoreCategory | null>(null);

  const queryKey = useMemo(
    () => (category ? ["/api/shop/products", `?category=${category}`] : ["/api/shop/products"]),
    [category],
  );
  const productsQ = useQuery<{ products: ShopProduct[] }>({
    queryKey,
    queryFn: async () => {
      const { fetch } = await import("expo/fetch");
      const { getApiUrl } = await import("@/lib/query-client");
      const url = new URL(`/api/shop/products${category ? `?category=${category}` : ""}`, getApiUrl());
      const res = await fetch(url.toString(), { credentials: "include" });
      return res.json();
    },
  });

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <FilterChip
          icon="apps-outline"
          label="All"
          color={Colors.auroraGreen}
          active={category === null}
          onPress={() => setCategory(null)}
        />
        {STORE_CATEGORIES.map((c) => (
          <FilterChip
            key={c.slug}
            icon={c.icon as any}
            label={c.label}
            color={c.color}
            active={category === c.slug}
            onPress={() => setCategory(c.slug)}
          />
        ))}
      </ScrollView>

      <FlatList
        data={productsQ.data?.products ?? []}
        keyExtractor={(it) => it.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 20 }}
        contentContainerStyle={{ gap: 14, paddingBottom: 60, paddingTop: 12 }}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            style={{ flex: 1, width: undefined }}
            onPress={() => router.push({ pathname: "/shop/product/[id]", params: { id: item.id } })}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {productsQ.isLoading ? "Loading equipment…" : "No products in this category yet."}
          </Text>
        }
      />
    </View>
  );
}

function FilterChip({
  icon,
  label,
  color,
  active,
  onPress,
}: {
  icon: any;
  label: string;
  color: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <AnimatedPressable
      onPress={onPress}
      style={[
        styles.chip,
        active && { backgroundColor: color + "22", borderColor: color },
      ]}
    >
      <Ionicons name={icon} size={14} color={active ? color : Colors.frost} />
      <Text style={[styles.chipLabel, active && { color }]}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  filterRow: { gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  chipLabel: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.frost },
  empty: { fontFamily: "DMSans_400Regular", color: Colors.frost, textAlign: "center", marginTop: 30 },
});
