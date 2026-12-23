import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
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
  getMessagePage,
  getRoom,
  markRead,
  sendMessage,
} from "@/api/chat";
import { isRetryableChatError, newClientMessageId } from "@/api/chatSocket";
import { isNetworkError, toApiError, USE_CHAT_MOCK } from "@/api/client";
import { getMyProfile } from "@/api/profile";
import { RetryBar } from "@/components/RetryBar";
import { colors } from "@/constants/theme";
import { useChatRoomLive } from "@/hooks/useChatRoomLive";
import { useClubRoomExit } from "@/hooks/useClubRoomExit";
import { useSession } from "@/stores/session";
import type { ChatMessage, SendBlocked } from "@/types/chat";
import { formatDate, formatTime } from "@/utils/chatTime";

type FailedSend = { content: string; clientMessageId: string };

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
  // 가짜 서버는 예전처럼 주기적으로 새로 받고, 실서버는 실시간 이벤트로 갱신한다.
  const room = useQuery({
    queryKey: ["room", id],
    queryFn: () => getRoom(id),
    enabled: isLoggedIn,
    refetchInterval: USE_CHAT_MOCK ? 5000 : false,
  });
  // 메시지는 한 캐시에서 페이지 단위로 관리한다. 첫 페이지가 가장 최근 50개이고,
  // 위로 스크롤하면 이전 페이지가 뒤에 붙는다. 새로 받아도 불러온 페이지가 모두 이어진다.
  const messages = useInfiniteQuery({
    queryKey: ["messages", id],
    queryFn: ({ pageParam }) => getMessagePage(id, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) =>
      last.hasNext && last.nextCursor ? last.nextCursor : undefined,
    enabled: isLoggedIn,
    refetchInterval: USE_CHAT_MOCK ? 3000 : false,
  });
  const live = useChatRoomLive(id, isLoggedIn);
  const members = live.members;
  // 보고 있는 클럽방에서 강퇴되거나 클럽이 해체되면 목록으로 나가서 안내한다.
  const goToClubTab = useCallback(
    () => router.dismissTo({ pathname: "/chats", params: { tab: "CLUB" } }),
    [],
  );
  useClubRoomExit(isLoggedIn, id, goToClubTab);
  const [text, setText] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  // 보내지 못한 메시지. 다시 보낼 때 같은 clientMessageId를 써서 서버에 한 번만 저장되게 한다.
  const [failed, setFailed] = useState<FailedSend | null>(null);
  // 상태가 바뀌기 전에 버튼을 연달아 눌러도 요청이 겹치지 않게 막는다.
  const sendingRef = useRef(false);

  // inverted 목록은 최신 메시지가 앞에 있어야 한다. 겹치는 메시지는 한 번만 쓴다.
  const seen = new Set<number>();
  const newestFirst: ChatMessage[] = [];
  for (const page of messages.data?.pages ?? []) {
    for (const m of [...page.messages].reverse()) {
      if (seen.has(m.messageId)) continue;
      seen.add(m.messageId);
      newestFirst.push(m);
    }
  }

  const lastId = newestFirst[0]?.messageId;
  useEffect(() => {
    if (!isLoggedIn || lastId === undefined) return;
    markRead(id, lastId)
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

  const deliver = async (message: FailedSend) => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setError("");
    try {
      await sendMessage(id, message.content, message.clientMessageId);
      setFailed(null);
      // 보내는 사이 새로 입력한 내용은 지우지 않는다.
      setText((current) => (current.trim() === message.content ? "" : current));
      await refresh();
    } catch (e) {
      // 연결이나 응답 문제로 못 보낸 경우만 다시 보내기를 권한다. 서버가 거절한 경우(차단·끝난 모임 등)는 문구만 보여준다.
      if (isRetryableChatError(e)) {
        setFailed(message);
      } else {
        setFailed(null);
        setError(toApiError(e).message);
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const send = () => {
    const content = text.trim();
    if (!content) return;
    // 실패한 내용을 그대로 다시 보내면 처음 만든 clientMessageId를 다시 쓴다.
    deliver(
      failed?.content === content
        ? failed
        : { content, clientMessageId: newClientMessageId() },
    );
  };

  const remove = async (messageId: number) => {
    setSelected(null);
    await run(() => deleteMessage(id, messageId));
  };

  // 목록 맨 위(가장 오래된 메시지)까지 올리면 이전 페이지를 받는다.
  // 받는 중에 또 불려도 같은 요청을 다시 보내지 않는다.
  const loadOlder = () => {
    if (!messages.hasNextPage || messages.isFetchingNextPage) return;
    messages.fetchNextPage({ cancelRefetch: false });
  };
  // 연결 문제면 아래의 재시도 안내가 대신 알려주므로 문구를 겹쳐 띄우지 않는다.
  const olderError =
    messages.isFetchNextPageError && !isNetworkError(messages.error)
      ? toApiError(messages.error).message
      : "";

  const info = room.data;
  // 방 정보를 못 받으면 1:1인지 알 수 없으므로 방 종류와 상관없이 같은 안내를 띄운다.
  const connectionLost =
    live.connectionLost ||
    isNetworkError(room.error) ||
    isNetworkError(messages.error);
  const reconnecting = live.reconnecting || room.isFetching || messages.isFetching;
  const headerId = info?.postId ?? info?.clubId ?? info?.partnerId;
  const openHeader = () => {
    if (!headerId || headerId < 1) return;
    if (info?.type === "GROUP") router.push(`/meetings/${headerId}`);
    else if (info?.type === "CLUB") router.push(`/clubs/${headerId}`);
    else router.push(`/users/${headerId}`);
  };
  // 목록 응답에는 참가자 수가 없어서, 방에 들어가 받은 멤버 수를 쓴다.
  const memberCount = info?.memberCount || members.length;
  // 실서버: 이 메시지를 아직 안 읽은 사람 수를 멤버별 읽은 위치로 계산한다. (보낸 사람은 뺀다)
  const unreadOf = (m: ChatMessage) =>
    USE_CHAT_MOCK
      ? m.unreadCount
      : members.filter(
          (x) =>
            x.userId !== m.senderId && (x.lastReadMessageId ?? 0) < m.messageId,
        ).length;

  const renderItem = ({
    item,
    index,
  }: {
    item: ChatMessage;
    index: number;
  }) => {
    const mine = item.senderId === me.data?.userId;
    const olderMessage = newestFirst[index + 1];
    const newDay =
      !olderMessage ||
      formatDate(olderMessage.sentAt) !== formatDate(item.sentAt);
    const unread = item.deleted ? 0 : unreadOf(item);
    const meta = (
      <View style={mine ? styles.metaMine : styles.metaOther}>
        {unread > 0 && <Text style={styles.unread}>{unread}</Text>}
        <Text style={styles.time}>{formatTime(item.sentAt)}</Text>
      </View>
    );
    return (
      <View>
        {newDay && <Text style={styles.day}>{formatDate(item.sentAt)}</Text>}
        {!mine && info && info.type !== "DIRECT" && item.senderId > 0 ? (
          <Pressable
            accessibilityRole="link"
            hitSlop={4}
            style={styles.senderLink}
            onPress={() => router.push(`/users/${item.senderId}`)}
          >
            <Text style={styles.sender}>{item.senderName}</Text>
          </Pressable>
        ) : (
          !mine && <Text style={styles.sender}>{item.senderName}</Text>
        )}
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

  const shownError = error || olderError;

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
            accessibilityRole="link"
            disabled={!headerId || headerId < 1}
            onPress={openHeader}
          >
            <Text style={styles.title} numberOfLines={1}>
              {info?.title}
            </Text>
            {info && info.type !== "DIRECT" && memberCount > 0 && (
              <Text style={styles.time}>
                {info.type === "CLUB" ? "클럽 · 멤버" : "참가자"} {memberCount}명
              </Text>
            )}
          </Pressable>
        </View>

        {room.isError && !isNetworkError(room.error) ? (
          <Text style={styles.notice}>{toApiError(room.error).message}</Text>
        ) : messages.isPending ? (
          <ActivityIndicator style={styles.flex} />
        ) : (
          <FlatList
            inverted={newestFirst.length > 0}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            data={newestFirst}
            extraData={[selected, members]}
            keyExtractor={(m) => String(m.messageId)}
            renderItem={renderItem}
            onEndReached={loadOlder}
            onEndReachedThreshold={0.3}
            ListFooterComponent={
              messages.isFetchingNextPage ? (
                <ActivityIndicator style={styles.older} />
              ) : undefined
            }
          />
        )}

        {!!shownError && <Text style={styles.error}>{shownError}</Text>}
        {failed ? (
          <RetryBar
            style={styles.retryBar}
            message="메시지를 보내지 못했어요."
            retrying={sending}
            onRetry={() => deliver(failed)}
          />
        ) : (
          connectionLost && (
            <RetryBar
              style={styles.retryBar}
              message="대화 연결이 원활하지 않아요."
              retrying={reconnecting}
              onRetry={live.reconnect}
            />
          )
        )}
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
  older: { paddingVertical: 12 },
  day: {
    textAlign: "center",
    fontSize: 12,
    color: colors.subText,
    marginVertical: 8,
  },
  senderLink: { alignSelf: "flex-start" },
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
  retryBar: { marginHorizontal: 16, marginTop: 8 },
  send: { fontSize: 14, fontWeight: "700", color: colors.accent },
  sendOff: { color: colors.disabled },
});
