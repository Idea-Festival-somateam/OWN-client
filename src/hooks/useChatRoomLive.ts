import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { toMessage } from "@/api/chat";
import {
  joinRoom,
  leaveRoom,
  onChat,
  onReconnect,
  type RoomMember,
} from "@/api/chatSocket";
import { USE_CHAT_MOCK } from "@/api/client";
import type { ChatMessage } from "@/types/chat";

// 서버 이벤트 payload의 정확한 모양은 own-docs contracts/api/06-chat.md로 확인해야 한다.
// 여기서는 { message } 또는 message 자체, { messageId }, { userId, lastReadMessageId }로 가정한다.
/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 채팅방 화면에서 실시간으로 받은 이벤트를 메시지 목록에 반영하고,
 * 방 멤버별 '마지막으로 읽은 메시지'를 돌려준다. (가짜 서버에서는 아무 일도 하지 않는다.)
 */
export function useChatRoomLive(roomId: number, enabled: boolean) {
  const queryClient = useQueryClient();
  const [members, setMembers] = useState<RoomMember[]>([]);

  useEffect(() => {
    if (USE_CHAT_MOCK || !enabled || !Number.isFinite(roomId)) return;
    let active = true;

    const syncJoin = (force = false) =>
      joinRoom(roomId, force)
        .then((r) => {
          if (active) setMembers(r.members);
        })
        .catch(() => {});
    const refreshRoom = () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    };
    const sameRoom = (p: any) => p?.roomId === undefined || p.roomId === roomId;

    syncJoin();

    const offs = [
      onChat<any>("message:new", (p) => {
        const raw = p?.message ?? p;
        if (!raw || raw.roomId !== roomId) return;
        const message = toMessage(raw);
        queryClient.setQueryData<ChatMessage[]>(
          ["messages", roomId],
          (old = []) =>
            old.some((m) => m.messageId === message.messageId)
              ? old
              : [...old, message],
        );
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
      }),
      onChat<any>("message:deleted", (p) => {
        if (!sameRoom(p)) return;
        queryClient.setQueryData<ChatMessage[]>(
          ["messages", roomId],
          (old = []) =>
            old.map((m) =>
              m.messageId === p?.messageId
                ? { ...m, deleted: true, content: "" }
                : m,
            ),
        );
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
      onReconnect(() => {
        syncJoin(true);
        queryClient.invalidateQueries({ queryKey: ["messages", roomId] });
        refreshRoom();
      }),
    ];

    return () => {
      active = false;
      offs.forEach((off) => off());
      leaveRoom(roomId);
    };
  }, [roomId, enabled, queryClient]);

  return members;
}
