import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ListingCard } from "@/components/marketplace/ListingCard";
import { useCategoryTheme } from "@/contexts/CategoryThemeContext";
import {
  CategoryRow,
  CategorySlug,
  categoryAccent,
  MarketplaceListing,
} from "@/lib/marketplace";

const SORTS: Array<{ id: string; label: string }> = [
  { id: "newest", label: "Newest" },
  { id: "rating", label: "Top rated" },
  { id: "price_asc", label: "Price ↑" },
  { id: "price_desc", label: "Price ↓" },
];

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string; state?: string; q?: string }>();
  const insets = useSafeAreaInsets();
  const { setCategory: setThemeCategory, accent } = useCategoryTheme();

  const [query, setQuery] = useState<string>(typeof params.q === "string" ? params.q : "");
  const [category, setCategory] = useState<string>(typeof params.category === "string" ? params.category : "");
  const [stateCode, setStateCode] = useState<string>(typeof params.state === "string" ? params.state : "");
  const [sort, setSort] = useState<string>("newest");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);

  useEffect(() => {
    setThemeCategory((category as CategorySlug) || null);
  }, [category, setThemeCategory]);

  const categoriesQ = useQuery<{ categories: CategoryRow[] }>({ queryKey: ["/api/categories"] });
  const statesQ = useQuery<{ states: Array<{ code: string; name: string; accentColor?: string | null }> }>({
    queryKey: ["/api/states"],
  });

  const queryKey = useMemo(() => {
    const search = new URLSearchParams();
    if (query.trim()) search.set("q", query.trim());
    if (category) search.set("category", category);
    if (stateCode) search.set("state", stateCode);
    if (sort) search.set("sort", sort);
    if (maxPrice) search.set("maxPrice", String(maxPrice));
    const qs = search.toString();
    return qs ? [`/api/listings/search?${qs}`] : ["/api/listings/search"];
  }, [query, category, stateCode, sort, maxPrice]);

  const listingsQ = useQuery<{ listings: MarketplaceListing[] }>({
    queryKey,
  });

  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) + 8 : insets.top + 12;
  const list = listingsQ.data?.listings ?? [];

  return (
    <View style={[styles.container, { paddingTop: topPad }]} testID="search-screen">
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={Colors.frost} />
          <TextInput
            placeholder="Search any vehicle, city or vendor"
            placeholderTextColor={Colors.frost}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            returnKeyType="search"
            testID="search-input"
          />
          {query.length > 0 && (
            <AnimatedPressable onPress={() => setQuery("")} haptic="none">
              <Ionicons name="close-circle" size={16} color={Colors.frost} />
            </AnimatedPressable>
          )}
        </View>
      </View>

      {/* Categories */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <FilterChip
          label="All categories"
          active={!category}
          color={Colors.auroraGreen}
          onPress={() => setCategory("")}
          testID="filter-all"
        />
        {(categoriesQ.data?.categories ?? []).map((cat) => (
          <FilterChip
            key={cat.id}
            label={cat.name}
            active={category === cat.slug}
            color={cat.accentColor || categoryAccent(cat.slug)}
            onPress={() => setCategory(category === cat.slug ? "" : cat.slug)}
            testID={`filter-cat-${cat.slug}`}
          />
        ))}
      </ScrollView>

      {/* States */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <FilterChip
          label="All states"
          active={!stateCode}
          color={Colors.auroraBlue}
          onPress={() => setStateCode("")}
          testID="filter-state-all"
        />
        {(statesQ.data?.states ?? []).slice(0, 30).map((s) => (
          <FilterChip
            key={s.code}
            label={s.code}
            active={stateCode === s.code}
            color={s.accentColor || Colors.auroraGreen}
            onPress={() => setStateCode(stateCode === s.code ? "" : s.code)}
            testID={`filter-state-${s.code}`}
          />
        ))}
      </ScrollView>

      {/* Sort + price */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {SORTS.map((s) => (
          <FilterChip
            key={s.id}
            label={s.label}
            active={sort === s.id}
            color={Colors.gold}
            onPress={() => setSort(s.id)}
            testID={`filter-sort-${s.id}`}
          />
        ))}
        {[100, 250, 500, 1000].map((p) => (
          <FilterChip
            key={`price-${p}`}
            label={`< $${p}/d`}
            active={maxPrice === p}
            color={Colors.auroraPink}
            onPress={() => setMaxPrice(maxPrice === p ? null : p)}
            testID={`filter-price-${p}`}
          />
        ))}
      </ScrollView>

      {/* Results */}
      <FlatList
        data={list}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 140, gap: 12 }}
        ListHeaderComponent={
          <Text style={styles.resultCount}>
            {listingsQ.isLoading ? "Searching…" : `${list.length} ${list.length === 1 ? "result" : "results"}`}
          </Text>
        }
        renderItem={({ item }) => (
          <ListingCard
            listing={item}
            variant="wide"
            onPress={() => router.push({ pathname: "/listing/[id]", params: { id: item.id } })}
          />
        )}
        ListEmptyComponent={
          listingsQ.isLoading ? (
            <ActivityIndicator color={accent} style={{ marginTop: 40 }} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="compass-outline" size={36} color={Colors.frost} />
              <Text style={styles.emptyText}>No matches. Try widening your filters.</Text>
            </View>
          )
        }
      />
    </View>
  );
}

function FilterChip({
  label,
  active,
  color,
  onPress,
  testID,
}: {
  label: string;
  active: boolean;
  color: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <AnimatedPressable
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: active ? color : Colors.glassBorder },
        active && { backgroundColor: color + "1F" },
      ]}
      testID={testID}
    >
      <Text style={[styles.chipText, active && { color }]}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  searchRow: { paddingHorizontal: 20, paddingBottom: 6 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.glass,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  searchInput: { flex: 1, color: Colors.snow, fontFamily: "DMSans_500Medium", fontSize: 14 },
  chipRow: { paddingHorizontal: 20, paddingVertical: 8, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: Colors.glass,
  },
  chipText: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.snow },
  resultCount: { fontFamily: "DMSans_500Medium", fontSize: 12, color: Colors.frost, marginBottom: 8 },
  empty: { alignItems: "center", marginTop: 60, gap: 10 },
  emptyText: { fontFamily: "DMSans_500Medium", color: Colors.frost, fontSize: 13 },
});
