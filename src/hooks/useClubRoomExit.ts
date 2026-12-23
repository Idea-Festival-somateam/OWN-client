import { useQueryClient } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

import { connectChat, onChat } from "@/api/chatSocket";
import { USE_CHAT_MOCK } from "@/api/client";
import { useClubRoomNoticeStore } from "@/stores/clubRoomNotice";
import type { ChatRoom } from "@/types/chat";

type Exit = { roomId: number; reason?: string };

/**
 * 화면을 보고 있는 동안 클럽에서 강퇴되거나 클럽이 해체되면 안내를 남긴다.
 * roomId를 주면 그 방의 일만 받고, 안내를 남긴 뒤 onExit을 부른다.
 */
export function useClubRoomExit(
  enabled: boolean,
  roomId?: number,
  onExit?: () => void,
) {
  const queryClient = useQueryClient();
  const show = useClubRoomNoticeStore((s) => s.show);

  useFocusEffect(
    useCallback(() => {
      if (USE_CHAT_MOCK || !enabled) return;
      // 목록에서도 바로 알 수 있게 연결해 둔다. 실패해도 목록은 주기적으로 새로 받는다.
      connectChat().catch(() => {});

      const handle = (exit: Exit) => {
        const { reason } = exit;
        if (reason !== "CLUB_KICKED" && reason !== "CLUB_DISBANDED") return;
        if (roomId !== undefined && exit.roomId !== roomId) return;
        const room =
          queryClient.getQueryData<ChatRoom>(["room", exit.roomId]) ??
          queryClient
            .getQueryData<ChatRoom[]>(["rooms"])
            ?.find((r) => r.roomId === exit.roomId);
        show({ reason, clubName: room?.title || "클럽" });
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
        onExit?.();
      };
      const offs = [
        onChat<Exit>("room:removed", handle),
        onChat<Exit>("room:closed", handle),
      ];
      return () => offs.forEach((off) => off());
    }, [enabled, onExit, queryClient, roomId, show]),
  );
}
