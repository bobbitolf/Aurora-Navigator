import { FlatList, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { MerchCard } from "@/components/shop/MerchCard";
import { MerchDesign } from "@/lib/shop";

export default function StateMerchScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const stateCode = (code ?? "").toUpperCase();

  const q = useQuery<{ state: { code: string; name: string; tagline: string | null; accentColor: string }; designs: MerchDesign[] }>({
    queryKey: [`/api/shop/merch/states/${stateCode}`],
  });

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: q.data?.state?.name ?? stateCode }} />
      <View style={styles.hero}>
        <Text style={[styles.kicker, { color: q.data?.state?.accentColor ?? Colors.auroraGreen }]}>
          {stateCode} · MERCH
        </Text>
        <Text style={styles.title}>{q.data?.state?.name ?? "State"}</Text>
        {q.data?.state?.tagline && <Text style={styles.tagline}>{q.data.state.tagline}</Text>}
      </View>

      <FlatList
        data={q.data?.designs ?? []}
        keyExtractor={(d) => d.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 20 }}
        contentContainerStyle={{ gap: 14, paddingBottom: 60 }}
        renderItem={({ item }) => (
          <MerchCard
            design={{ ...item, stateAccentColor: q.data?.state?.accentColor }}
            fromCents={1799}
            style={{ flex: 1, width: undefined }}
            onPress={() => router.push({ pathname: "/shop/merch/[id]", params: { id: item.id } })}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {q.isLoading ? "Loading designs…" : "No designs for this state yet."}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  hero: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, gap: 4 },
  kicker: { fontFamily: "DMSans_700Bold", fontSize: 11, letterSpacing: 0.7 },
  title: { fontFamily: "Outfit_700Bold", fontSize: 26, color: Colors.snow },
  tagline: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost },
  empty: { fontFamily: "DMSans_400Regular", color: Colors.frost, textAlign: "center", marginTop: 30 },
});
