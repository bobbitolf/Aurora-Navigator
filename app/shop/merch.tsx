import { FlatList, StyleSheet, Text, View, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { MerchCard } from "@/components/shop/MerchCard";
import { MerchDesign } from "@/lib/shop";

interface StateRow {
  code: string;
  name: string;
  region: string;
  accentColor: string;
  secondaryColor: string;
  tagline: string | null;
}

export default function MerchHubScreen() {
  const router = useRouter();
  const statesQ = useQuery<{ states: StateRow[] }>({ queryKey: ["/api/states"] });
  const globalQ = useQuery<{ designs: MerchDesign[] }>({
    queryKey: ["/api/shop/merch/designs", "?global=true&limit=20"],
    queryFn: async () => {
      const { fetch } = await import("expo/fetch");
      const { getApiUrl } = await import("@/lib/query-client");
      const url = new URL("/api/shop/merch/designs?global=true&limit=20", getApiUrl());
      const res = await fetch(url.toString(), { credentials: "include" });
      return res.json();
    },
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 60 }}>
      <Text style={styles.hero}>50 states. Hand-themed designs. Print-on-demand from anywhere.</Text>

      <Text style={styles.sectionTitle}>PickRV brand</Text>
      <FlatList
        horizontal
        data={globalQ.data?.designs ?? []}
        keyExtractor={(d) => d.id}
        contentContainerStyle={styles.hList}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <MerchCard
            design={item}
            fromCents={1799}
            onPress={() => router.push({ pathname: "/shop/merch/[id]", params: { id: item.id } })}
          />
        )}
        ListEmptyComponent={<Text style={styles.empty}>{globalQ.isLoading ? "Loading…" : "No brand designs yet."}</Text>}
      />

      <Text style={styles.sectionTitle}>Pick a state</Text>
      <View style={styles.stateGrid}>
        {(statesQ.data?.states ?? []).map((s) => (
          <AnimatedPressable
            key={s.code}
            onPress={() => router.push({ pathname: "/shop/state/[code]", params: { code: s.code } })}
            style={[styles.stateChip, { borderColor: s.accentColor + "60" }]}
            testID={`merch-state-${s.code}`}
          >
            <View style={[styles.stateAccent, { backgroundColor: s.accentColor }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.stateCode}>{s.code}</Text>
              <Text style={styles.stateName} numberOfLines={1}>{s.name}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.frost} />
          </AnimatedPressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  hero: {
    fontFamily: "Outfit_500Medium",
    fontSize: 16,
    color: Colors.snow,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
    lineHeight: 22,
  },
  sectionTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 18,
    color: Colors.snow,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 10,
  },
  hList: { paddingHorizontal: 20, gap: 12 },
  empty: { fontFamily: "DMSans_400Regular", color: Colors.frost, paddingHorizontal: 20 },
  stateGrid: {
    paddingHorizontal: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  stateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingRight: 12,
    paddingLeft: 0,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderRadius: 12,
    width: "48%",
    overflow: "hidden",
  },
  stateAccent: { width: 6, height: "100%", alignSelf: "stretch" },
  stateCode: { fontFamily: "Outfit_700Bold", fontSize: 14, color: Colors.snow },
  stateName: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
});
