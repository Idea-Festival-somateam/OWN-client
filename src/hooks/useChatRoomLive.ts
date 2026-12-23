import {
  hashKey,
  type InfiniteData,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";

import { HIDDEN_TEXT, type MessagePage, toMessage } from "@/api/chat";
import {
  isRetryableChatError,
  joinRoom,
  leaveRoom,
  onChat,
  onReconnect,
  type RoomMember,
} from "@/api/chatSocket";
import { USE_CHAT_MOCK } from "@/api/client";

type MessagesCache = InfiniteData<MessagePage, string | null>;
type MessagesPatch = (old: MessagesCache | undefined) => MessagesCache | undefined;

// 서버 이벤트 payload의 정확한 모양은 own-docs contracts/api/06-chat.md로 확인해야 한다.
// 여기서는 { message } 또는 message 자체, { messageId }, { userId, lastReadMessageId }로 가정한다.

/**
 * 채팅방 화면에서 실시간으로 받은 이벤트를 메시지 목록에 반영하고,
 * 방 멤버별 '마지막으로 읽은 메시지'를 돌려준다. (가짜 서버에서는 아무 일도 하지 않는다.)
 * 연결 문제로 방에 들어가지 못했거나 연결이 끊기면 connectionLost가 true가 되고,
 * reconnect로 같은 방에 다시 들어갈 수 있다.
 * timeoutUntil은 타임아웃으로 이 방에 보낼 수 없는 끝 시간, hiddenIds는 방을 보는 동안 가려진 메시지다 (먼저 가려진 순).
 */
export function useChatRoomLive(roomId: number, enabled: boolean) {
  const queryClient = useQueryClient();
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [timeoutUntil, setTimeoutUntil] = useState<string | null>(null);
  const [hiddenIds, setHiddenIds] = useState<number[]>([]);
  const [connectionLost, setConnectionLost] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  // 바뀔 때마다 효과를 다시 돌려 소켓 연결과 방 입장을 처음부터 한다.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (USE_CHAT_MOCK || !enabled || !Number.isFinite(roomId)) return;
    let active = true;

    const syncJoin = (force = false) =>
      joinRoom(roomId, force)
        .then((r) => {
          if (!active) return;
          setMembers(r.members);
          setTimeoutUntil(r.timeoutUntil ?? null);
          setConnectionLost(false);
        })
        .catch((error) => {
          // 서버가 입장을 거절했으면 다시 들어가도 같으므로 재시도 안내를 띄우지 않는다. 이유는 방 정보 조회가 알려준다.
          if (active) setConnectionLost(isRetryableChatError(error));
        })
        .finally(() => {
          if (active) setReconnecting(false);
        });
    const refreshRoom = () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    };
    const sameRoom = (p: any) => p?.roomId === undefined || p.roomId === roomId;

    // 메시지를 받는 중에 온 이벤트를 캐시에만 반영하면, 그 요청이 끝날 때 시작할 때의 목록으로 덮여 사라진다.
    // 그래서 따로 모아 두었다가 요청이 끝나면 한 번 더 반영한다. 두 번 반영해도 결과는 같다.
    const messagesKey = ["messages", roomId];
    const messagesHash = hashKey(messagesKey);
    let missed: MessagesPatch[] = [];
    const patchMessages = (patch: MessagesPatch) => {
      const status = queryClient.getQueryState(messagesKey)?.fetchStatus;
      if (status && status !== "idle") missed.push(patch);
      queryClient.setQueryData<MessagesCache>(messagesKey, patch);
    };

    syncJoin(attempt > 0);

    const offs = [
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== "updated" || event.action.type !== "success") return;
        // manual은 setQueryData로 바꾼 것이다. 서버에서 받은 결과일 때만 다시 반영한다.
        if (event.action.manual || event.query.queryHash !== messagesHash)
          return;
        const patches = missed;
        missed = [];
        for (const patch of patches)
          queryClient.setQueryData<MessagesCache>(messagesKey, patch);
      }),
      onChat<any>("message:new", (p) => {
        const raw = p?.message ?? p;
        if (!raw || raw.roomId !== roomId) return;
        const message = toMessage(raw);
        // 새 메시지는 가장 최근 페이지(첫 페이지) 끝에 붙인다.
        patchMessages((old) => {
          if (!old || old.pages.length === 0) return old;
          const exists = old.pages.some((page) =>
            page.messages.some((m) => m.messageId === message.messageId),
          );
          if (exists) return old;
          const [first, ...rest] = old.pages;
          return {
            ...old,
            pages: [
              { ...first, messages: [...first.messages, message] },
              ...rest,
            ],
          };
        });
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
      }),
      onChat<any>("message:deleted", (p) => {
        if (!sameRoom(p)) return;
        // 삭제된 메시지가 어느 페이지에 있든 반영한다.
        patchMessages((old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              messages: page.messages.map((m) =>
                m.messageId === p?.messageId
                  ? { ...m, deleted: true, content: "" }
                  : m,
              ),
            })),
          };
        });
      }),
      onChat<any>("message:hidden", (p) => {
        if (!sameRoom(p)) return;
        patchMessages(
          (old) =>
            old && {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                messages: page.messages.map((m) =>
                  m.messageId === p?.messageId
                    ? { ...m, hidden: true, content: HIDDEN_TEXT }
                    : m,
                ),
              })),
            },
        );
        setHiddenIds((ids) => [...ids, p.messageId]);
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
        queryClient.invalidateQueries({ queryKey: ["moderation"] });
      }),
      // 타임아웃을 받거나 클럽장이 풀어 주면 이 방에 보낼 수 있는지 다시 묻는다.
      onChat<any>("timeout:changed", () => {
        syncJoin(true);
        queryClient.invalidateQueries({ queryKey: ["moderation"] });
      }),
      onChat<any>("room:read", (p) => {
        if (!sameRoom(p)) return;
        setMembers((prev) =>
          prev.map((m) =>
            m.userId === p?.userId
              ? { ...m, lastReadMessageId: p.lastReadMessageId }
              : m,
          ),
        );
      }),
      onChat<any>("room:member-joined", (p) => sameRoom(p) && syncJoin(true)),
      onChat<any>("room:member-left", (p) => sameRoom(p) && syncJoin(true)),
      onChat<any>("room:read-only", (p) => sameRoom(p) && refreshRoom()),
      onChat<any>("room:closed", (p) => sameRoom(p) && refreshRoom()),
      onChat<any>("room:removed", (p) => sameRoom(p) && refreshRoom()),
      onChat<any>("direct:blocked", (p) => sameRoom(p) && refreshRoom()),
      onChat<any>("direct:unblocked", (p) => sameRoom(p) && refreshRoom()),
      onChat<any>("direct:closed", (p) => sameRoom(p) && refreshRoom()),
      onChat<string>("disconnect", (reason) => {
        // 로그아웃처럼 앱이 직접 끊은 경우는 알리지 않는다.
        if (reason !== "io client disconnect") setConnectionLost(true);
      }),
      onReconnect(() => {
        syncJoin(true);
        queryClient.invalidateQueries({ queryKey: ["moderation"] });
        queryClient.invalidateQueries({ queryKey: messagesKey });
        refreshRoom();
      }),
    ];

    return () => {
      active = false;
      offs.forEach((off) => off());
      leaveRoom(roomId);
    };
  }, [roomId, enabled, queryClient, attempt]);

  const reconnect = useCallback(() => {
    setReconnecting(true);
    setAttempt((n) => n + 1);
    queryClient.invalidateQueries({ queryKey: ["messages", roomId] });
    queryClient.invalidateQueries({ queryKey: ["room", roomId] });
  }, [queryClient, roomId]);

  return {
    members,
    timeoutUntil,
    hiddenIds,
    connectionLost,
    reconnecting,
    reconnect,
  };
}
