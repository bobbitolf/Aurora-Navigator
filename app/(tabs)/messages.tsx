import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useAuth } from "@/contexts/AuthContext";
import { MessageThread } from "@/lib/marketplace";

export default function MessagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isGuest } = useAuth();
  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) + 8 : insets.top + 12;

  const q = useQuery<{ threads: MessageThread[] }>({
    queryKey: ["/api/messages/threads"],
    enabled: !!user,
    refetchInterval: 15_000,
  });

  if (!user) {
    return (
      <View style={[styles.container, { paddingTop: topPad }]}>
        <View style={styles.empty}>
          <Ionicons name="chatbubbles-outline" size={36} color={Colors.frost} />
          <Text style={styles.emptyText}>
            {isGuest ? "Sign in to message vendors and customers." : "Sign in to access your inbox."}
          </Text>
          <AnimatedPressable onPress={() => router.push("/auth")} style={styles.cta}>
            <Text style={styles.ctaText}>Sign in</Text>
          </AnimatedPressable>
        </View>
      </View>
    );
  }

  const threads = q.data?.threads ?? [];

  return (
    <View style={[styles.container, { paddingTop: topPad }]} testID="messages-screen">
      <Text style={styles.h1}>Inbox</Text>
      <FlatList
        data={threads}
        keyExtractor={(t) => t.otherUserId}
        contentContainerStyle={{ paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={q.isFetching} onRefresh={q.refetch} tintColor={Colors.auroraGreen} />}
        renderItem={({ item }) => (
          <AnimatedPressable
            onPress={() => router.push({ pathname: "/messages/[userId]", params: { userId: item.otherUserId } })}
            style={styles.threadRow}
            testID={`thread-${item.otherUserId}`}
          >
            <View style={styles.avatar}>
              {item.otherUserAvatar ? (
                <Image source={{ uri: item.otherUserAvatar }} style={StyleSheet.absoluteFillObject} />
              ) : (
                <Text style={styles.avatarText}>{(item.otherUserName ?? "?").slice(0, 1).toUpperCase()}</Text>
              )}
              {item.unreadCount > 0 && <View style={styles.unreadDot} />}
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={styles.threadName} numberOfLines={1}>
                  {item.otherUserName ?? "Vendor"}
                </Text>
                <Text style={styles.threadTime}>{new Date(item.lastAt).toLocaleDateString()}</Text>
              </View>
              <Text style={[styles.threadBody, item.unreadCount > 0 && { color: Colors.snow, fontFamily: "DMSans_600SemiBold" }]} numberOfLines={1}>
                {item.lastBody}
              </Text>
            </View>
          </AnimatedPressable>
        )}
        ListEmptyComponent={
          q.isLoading ? (
            <View style={styles.empty}>
              <ActivityIndicator color={Colors.auroraGreen} />
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={36} color={Colors.frost} />
              <Text style={styles.emptyText}>No messages yet. Start a conversation from any listing.</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  h1: { paddingHorizontal: 20, paddingBottom: 16, fontFamily: "Outfit_700Bold", fontSize: 24, color: Colors.snow },
  threadRow: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: Colors.glassBorder,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarText: { fontFamily: "Outfit_700Bold", fontSize: 18, color: Colors.snow },
  unreadDot: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.auroraGreen,
    borderWidth: 2,
    borderColor: Colors.midnight,
  },
  threadName: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow, flex: 1, marginRight: 8 },
  threadTime: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  threadBody: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, marginTop: 4 },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 80, gap: 14 },
  emptyText: { fontFamily: "DMSans_500Medium", fontSize: 13, color: Colors.frost, textAlign: "center", paddingHorizontal: 40 },
  cta: { backgroundColor: Colors.auroraGreen, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 24 },
  ctaText: { fontFamily: "Outfit_600SemiBold", color: Colors.midnight, fontSize: 13 },
});
