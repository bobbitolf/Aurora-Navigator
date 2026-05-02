import { ScrollView, StyleSheet, Text, View, FlatList, Platform, RefreshControl } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ListingCard } from "@/components/marketplace/ListingCard";
import { CategoryGrid } from "@/components/marketplace/CategoryGrid";
import { StateCard } from "@/components/marketplace/StateCard";
import { useAuth } from "@/contexts/AuthContext";
import { useCategoryTheme } from "@/contexts/CategoryThemeContext";
import {
  CategoryRow,
  CategorySlug,
  FeaturedState,
  MarketplaceListing,
} from "@/lib/marketplace";

export default function HomeScreen() {
  const router = useRouter();
  const { user, isGuest } = useAuth();
  const { setCategory, accent } = useCategoryTheme();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? Math.max(insets.top, 67) + 8 : insets.top + 12;

  const featuredQ = useQuery<{ listings: MarketplaceListing[] }>({
    queryKey: ["/api/listings/featured"],
  });
  const allQ = useQuery<{ listings: MarketplaceListing[] }>({
    queryKey: ["/api/listings/search"],
  });
  const categoriesQ = useQuery<{ categories: CategoryRow[] }>({ queryKey: ["/api/categories"] });
  const statesQ = useQuery<{ states: FeaturedState[] }>({ queryKey: ["/api/states/featured"] });

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();
  const name = user?.fullName?.split(" ")[0] ?? (isGuest ? "explorer" : "there");

  const refreshing = featuredQ.isFetching && !featuredQ.isLoading;

  return (
    <View style={[styles.container, { paddingTop: topPad }]} testID="home-screen">
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              featuredQ.refetch();
              allQ.refetch();
              statesQ.refetch();
            }}
            tintColor={accent}
          />
        }
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.greet}>{greeting}, {name}</Text>
          <Text style={styles.tagline}>
            Rent <Text style={{ color: accent }}>anything that moves</Text> across all 50 states.
          </Text>
          <AnimatedPressable
            onPress={() => router.push("/(tabs)/search")}
            style={styles.searchBar}
            testID="home-search-bar"
          >
            <Ionicons name="search" size={18} color={Colors.frost} />
            <Text style={styles.searchPlaceholder}>RVs, boats, jeeps, jet skis…</Text>
            <View style={[styles.searchCta, { backgroundColor: accent }]}>
              <Ionicons name="arrow-forward" size={14} color={Colors.midnight} />
            </View>
          </AnimatedPressable>
        </View>

        {/* PickRV Shop banner */}
        <View style={styles.shopBanner}>
          <AnimatedPressable
            onPress={() => router.push("/shop/equipment")}
            style={[styles.shopTile, { borderColor: Colors.gold + "55" }]}
            testID="home-shop-equipment"
          >
            <Ionicons name="construct-outline" size={24} color={Colors.gold} />
            <Text style={styles.shopTileKicker}>RENT · BUY</Text>
            <Text style={styles.shopTileTitle}>Equipment Store</Text>
          </AnimatedPressable>
          <AnimatedPressable
            onPress={() => router.push("/shop/merch")}
            style={[styles.shopTile, { borderColor: Colors.auroraGreen + "55" }]}
            testID="home-shop-merch"
          >
            <Ionicons name="shirt-outline" size={24} color={Colors.auroraGreen} />
            <Text style={styles.shopTileKicker}>50 STATES · POD</Text>
            <Text style={styles.shopTileTitle}>State Merch</Text>
          </AnimatedPressable>
        </View>

        {/* Categories */}
        <SectionHeader title="Browse categories" />
        {categoriesQ.data ? (
          <CategoryGrid
            categories={categoriesQ.data.categories}
            onSelect={(slug: CategorySlug) => {
              setCategory(slug);
              router.push({ pathname: "/(tabs)/search", params: { category: slug } });
            }}
          />
        ) : (
          <View style={styles.placeholder} />
        )}

        {/* Featured listings */}
        <SectionHeader
          title="Featured rentals"
          actionLabel="See all"
          onAction={() => router.push("/(tabs)/search")}
        />
        <FlatList
          horizontal
          data={featuredQ.data?.listings ?? []}
          keyExtractor={(it) => it.id}
          contentContainerStyle={styles.hList}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <ListingCard
              listing={item}
              variant="feature"
              onPress={() => router.push({ pathname: "/listing/[id]", params: { id: item.id } })}
            />
          )}
          ListEmptyComponent={featuredQ.isLoading ? <LoadingChip /> : <EmptyChip text="No featured rentals yet" />}
        />

        {/* Featured states */}
        <SectionHeader title="Explore by state" />
        <FlatList
          horizontal
          data={statesQ.data?.states ?? []}
          keyExtractor={(it) => it.code}
          contentContainerStyle={styles.hList}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <StateCard
              state={item}
              onPress={() => {
                if (item.code === "AK") {
                  router.push("/explore-alaska");
                } else {
                  router.push({ pathname: "/(tabs)/search", params: { state: item.code } });
                }
              }}
            />
          )}
          ListEmptyComponent={<LoadingChip />}
        />

        {/* Alaska deep dive */}
        <View style={styles.alaskaCard}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.alaskaKicker}>Marquee destination</Text>
            <Text style={styles.alaskaTitle}>Explore Alaska</Text>
            <Text style={styles.alaskaSub}>Routes, campgrounds, aurora forecast and the Alaska RV fleet.</Text>
          </View>
          <AnimatedPressable
            onPress={() => router.push("/explore-alaska")}
            style={[styles.alaskaCta, { backgroundColor: Colors.auroraGreen }]}
          >
            <Ionicons name="arrow-forward" size={18} color={Colors.midnight} />
          </AnimatedPressable>
        </View>

        {/* Recommended */}
        <SectionHeader title="Recommended for you" />
        <View style={styles.column}>
          {(allQ.data?.listings ?? []).slice(0, 6).map((l) => (
            <ListingCard
              key={l.id}
              listing={l}
              variant="wide"
              onPress={() => router.push({ pathname: "/listing/[id]", params: { id: l.id } })}
            />
          ))}
          {allQ.isLoading && <LoadingChip />}
        </View>
      </ScrollView>
    </View>
  );
}

function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel && (
        <AnimatedPressable onPress={onAction} haptic="none">
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </AnimatedPressable>
      )}
    </View>
  );
}

function LoadingChip() {
  return (
    <View style={styles.loadingChip}>
      <Text style={styles.loadingChipText}>Loading…</Text>
    </View>
  );
}
function EmptyChip({ text }: { text: string }) {
  return (
    <View style={styles.loadingChip}>
      <Text style={styles.loadingChipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  hero: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4, gap: 8 },
  greet: { fontFamily: "DMSans_500Medium", fontSize: 14, color: Colors.frost },
  tagline: { fontFamily: "Outfit_700Bold", fontSize: 26, lineHeight: 32, color: Colors.snow },
  searchBar: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.glass,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  searchPlaceholder: { fontFamily: "DMSans_400Regular", color: Colors.frost, flex: 1 },
  searchCta: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  sectionHead: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  sectionTitle: { fontFamily: "Outfit_700Bold", fontSize: 18, color: Colors.snow },
  sectionAction: { fontFamily: "DMSans_600SemiBold", color: Colors.auroraGreen, fontSize: 13 },
  hList: { paddingHorizontal: 20, gap: 12 },
  shopBanner: { flexDirection: "row", gap: 10, paddingHorizontal: 20, paddingTop: 18 },
  shopTile: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    gap: 4,
  },
  shopTileKicker: { fontFamily: "DMSans_700Bold", fontSize: 9, color: Colors.frost, letterSpacing: 0.7, marginTop: 6 },
  shopTileTitle: { fontFamily: "Outfit_700Bold", fontSize: 15, color: Colors.snow },
  column: { paddingHorizontal: 20, gap: 12 },
  placeholder: { height: 80 },
  alaskaCard: {
    marginHorizontal: 20,
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 18,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.auroraGreen + "55",
  },
  alaskaKicker: { fontFamily: "DMSans_700Bold", fontSize: 10, color: Colors.auroraGreen, letterSpacing: 0.6 },
  alaskaTitle: { fontFamily: "Outfit_700Bold", fontSize: 18, color: Colors.snow },
  alaskaSub: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost },
  alaskaCta: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  loadingChip: {
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingChipText: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 12 },
});
