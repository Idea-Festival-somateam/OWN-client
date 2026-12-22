import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  deleteMessage,
  getMessages,
  getRoom,
  markRead,
  sendMessage,
} from "@/api/chat";
import { toApiError } from "@/api/client";
import { getMyProfile } from "@/api/profile";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import type { ChatMessage, SendBlocked } from "@/types/chat";
import { formatDate, formatTime } from "@/utils/chatTime";

const BLOCKED: Record<SendBlocked, string> = {
  MEETING_ENDED: "끝난 모임이라 읽기만 할 수 있어요.",
  DIRECT_BLOCKED: "차단 때문에 메시지를 보낼 수 없어요.",
  DIRECT_CLOSED: "상대가 나가서 닫힌 대화예요.",
};

export default function ChatRoomScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const id = Number(roomId);
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });
  const room = useQuery({
    queryKey: ["room", id],
    queryFn: () => getRoom(id),
    enabled: isLoggedIn,
    refetchInterval: 5000,
  });
  const messages = useQuery({
    queryKey: ["messages", id],
    queryFn: () => getMessages(id),
    enabled: isLoggedIn,
    refetchInterval: 3000,
  });
  const [text, setText] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const lastId = messages.data?.at(-1)?.messageId;
  useEffect(() => {
    if (!isLoggedIn || lastId === undefined) return;
    markRead(id)
      .then(() => queryClient.invalidateQueries({ queryKey: ["rooms"] }))
      .catch(() => {});
  }, [id, isLoggedIn, lastId, queryClient]);

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: `/chats/${id}` },
        }}
      />
    );
  }

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["messages", id] });
  const run = async (task: () => Promise<unknown>) => {
    setError("");
    try {
      await task();
      await refresh();
      return true;
    } catch (e) {
      setError(toApiError(e).message);
      return false;
    }
  };

  const send = async () => {
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    if (await run(() => sendMessage(id, content))) setText("");
    setSending(false);
  };

  const remove = async (messageId: number) => {
    setSelected(null);
    await run(() => deleteMessage(id, messageId));
  };

  const info = room.data;
  // inverted 목록은 최신 메시지가 앞에 있어야 한다.
  const newestFirst = [...(messages.data ?? [])].reverse();

  const renderItem = ({
    item,
    index,
  }: {
    item: ChatMessage;
    index: number;
  }) => {
    const mine = item.senderId === me.data?.userId;
    const older = newestFirst[index + 1];
    const newDay =
      !older || formatDate(older.sentAt) !== formatDate(item.sentAt);
    const meta = (
      <View style={mine ? styles.metaMine : styles.metaOther}>
        {item.unreadCount > 0 && (
          <Text style={styles.unread}>{item.unreadCount}</Text>
        )}
        <Text style={styles.time}>{formatTime(item.sentAt)}</Text>
      </View>
    );
    return (
      <View>
        {newDay && <Text style={styles.day}>{formatDate(item.sentAt)}</Text>}
        {!mine && <Text style={styles.sender}>{item.senderName}</Text>}
        <View style={[styles.line, mine && styles.lineMine]}>
          {mine && meta}
          <Pressable
            disabled={!mine || item.deleted}
            onLongPress={() => setSelected(item.messageId)}
            style={[styles.bubble, mine && styles.bubbleMine]}
          >
            <Text style={[styles.content, item.deleted && styles.deleted]}>
              {item.deleted ? "삭제된 메시지" : item.content}
            </Text>
          </Pressable>
          {!mine && meta}
        </View>
        {selected === item.messageId && (
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => remove(item.messageId)}
            >
              <Text style={styles.remove}>삭제</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelected(null)}
            >
              <Text style={styles.time}>취소</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="뒤로"
            hitSlop={12}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/chats")
            }
          >
            <Text style={styles.back}>‹</Text>
          </Pressable>
          <Pressable
            style={styles.flex}
            disabled={!info?.partnerId}
            onPress={() => router.push(`/users/${info?.partnerId}`)}
          >
            <Text style={styles.title} numberOfLines={1}>
              {info?.title}
            </Text>
            {info?.type === "GROUP" && info.memberCount > 0 && (
              <Text style={styles.time}>참가자 {info.memberCount}명</Text>
            )}
          </Pressable>
        </View>

        {room.isError ? (
          <Text style={styles.notice}>{toApiError(room.error).message}</Text>
        ) : messages.isPending ? (
          <ActivityIndicator style={styles.flex} />
        ) : (
          <FlatList
            inverted={newestFirst.length > 0}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            data={newestFirst}
            extraData={selected}
            keyExtractor={(m) => String(m.messageId)}
            renderItem={renderItem}
          />
        )}

        {!!error && <Text style={styles.error}>{error}</Text>}
        {info?.sendBlocked ? (
          <Text style={styles.notice}>{BLOCKED[info.sendBlocked]}</Text>
        ) : (
          info && (
            <View style={styles.inputRow}>
              <TextInput
                accessibilityLabel="메시지"
                placeholder="메시지를 입력해 주세요"
                placeholderTextColor={colors.placeholder}
                value={text}
                onChangeText={setText}
                maxLength={1000}
                {...(Platform.OS === "web" && { rows: 1 })}
                multiline
                style={styles.input}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="보내기"
                disabled={!text.trim() || sending}
                onPress={send}
              >
                <Text
                  style={[
                    styles.send,
                    (!text.trim() || sending) && styles.sendOff,
                  ]}
                >
                  보내기
                </Text>
              </Pressable>
            </View>
          )
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  back: { fontSize: 34, lineHeight: 38, color: colors.text },
  title: { fontSize: 16, fontWeight: "800", color: colors.text },
  list: { flex: 1, backgroundColor: colors.surface },
  listContent: { padding: 16, gap: 10 },
  day: {
    textAlign: "center",
    fontSize: 12,
    color: colors.subText,
    marginVertical: 8,
  },
  sender: { fontSize: 12, color: colors.text, marginBottom: 4 },
  line: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  lineMine: { justifyContent: "flex-end" },
  bubble: {
    maxWidth: "75%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.white,
  },
  bubbleMine: { backgroundColor: colors.selected },
  content: { fontSize: 14, lineHeight: 20, color: colors.text },
  deleted: { color: colors.subText },
  metaMine: { alignItems: "flex-end" },
  metaOther: { alignItems: "flex-start" },
  unread: { fontSize: 11, color: colors.accent },
  time: { fontSize: 11, color: colors.subText },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 16,
    paddingTop: 6,
  },
  remove: { fontSize: 12, color: colors.danger, fontWeight: "700" },
  notice: {
    padding: 16,
    textAlign: "center",
    fontSize: 13,
    color: colors.subText,
  },
  error: {
    paddingTop: 8,
    textAlign: "center",
    fontSize: 13,
    color: colors.danger,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: colors.surface,
    fontSize: 14,
    color: colors.text,
  },
  send: { fontSize: 14, fontWeight: "700", color: colors.accent },
  sendOff: { color: colors.disabled },
});
