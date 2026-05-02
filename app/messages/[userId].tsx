import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest } from "@/lib/query-client";
import { ChatMessage } from "@/lib/marketplace";

export default function ChatScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const q = useQuery<{ messages: ChatMessage[] }>({
    queryKey: [`/api/messages/with/${userId}`],
    refetchInterval: 5000,
    enabled: !!userId && !!user,
  });

  const sendMut = useMutation({
    mutationFn: async (body: string) => {
      await apiRequest("POST", "/api/messages", { toUserId: userId, body });
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: [`/api/messages/with/${userId}`] });
      qc.invalidateQueries({ queryKey: ["/api/messages/threads"] });
    },
  });

  const messages = q.data?.messages ?? [];

  // Inverted list-style auto scroll — using normal list but with auto scrollToEnd on new messages
  useEffect(() => {
    if (messages.length > 0) {
      const t = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
      return () => clearTimeout(t);
    }
  }, [messages.length]);

  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top + 12;

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding" keyboardVerticalOffset={0}>
      <View style={[styles.headerBar, { paddingTop: topPad }]}>
        <AnimatedPressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.snow} />
        </AnimatedPressable>
        <Text style={styles.headerTitle}>Conversation</Text>
        <View style={{ width: 36 }} />
      </View>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const mine = item.fromUserId === user?.id;
          return (
            <View style={[styles.bubbleRow, { justifyContent: mine ? "flex-end" : "flex-start" }]}>
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                <Text style={[styles.bubbleText, mine && { color: Colors.midnight }]}>{item.body}</Text>
                <Text style={[styles.bubbleTime, mine && { color: Colors.midnight }]}>
                  {new Date(item.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.empty}>No messages yet — say hi!</Text>
        }
      />
      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 10 }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type a message"
          placeholderTextColor={Colors.frost}
          style={styles.input}
          multiline
          testID="chat-input"
        />
        <AnimatedPressable
          onPress={() => text.trim() && sendMut.mutate(text.trim())}
          disabled={!text.trim() || sendMut.isPending}
          style={[styles.sendBtn, { opacity: text.trim() ? 1 : 0.4 }]}
          testID="chat-send"
        >
          <Ionicons name="send" size={16} color={Colors.midnight} />
        </AnimatedPressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  headerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: Colors.glassBorder },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder },
  headerTitle: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.snow },
  bubbleRow: { flexDirection: "row" },
  bubble: { maxWidth: "78%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleMine: { backgroundColor: Colors.auroraGreen, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder, borderBottomLeftRadius: 4 },
  bubbleText: { fontFamily: "DMSans_500Medium", color: Colors.snow, fontSize: 14, lineHeight: 20 },
  bubbleTime: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 10, marginTop: 4, alignSelf: "flex-end" },
  empty: { textAlign: "center", color: Colors.frost, fontFamily: "DMSans_500Medium", marginTop: 60, fontSize: 13 },
  inputBar: { flexDirection: "row", padding: 12, gap: 10, borderTopWidth: 1, borderTopColor: Colors.glassBorder, backgroundColor: Colors.midnight, alignItems: "flex-end" },
  input: { flex: 1, backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 10, color: Colors.snow, fontFamily: "DMSans_500Medium", fontSize: 14, maxHeight: 120 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.auroraGreen, alignItems: "center", justifyContent: "center" },
});
