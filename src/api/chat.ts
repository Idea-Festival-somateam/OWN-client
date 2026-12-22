import { ApiError, chatApi, USE_CHAT_MOCK } from "@/api/client";
import { mockChat } from "@/api/mockChat";
import type { ChatMessage, ChatRoom, SendBlocked } from "@/types/chat";

// 명세 '6. 채팅 (Nest)'. 서버 응답은 아래 Server… 모양이고, 화면에는 types/chat.ts 모양으로 바꿔 준다.
// 메시지 보내기·읽음·삭제는 REST가 아니라 Socket.IO다. 연결은 다음 단계에서 붙인다.

type CursorPage<T> = {
  content: T[];
  nextCursor: string | null;
  hasNext: boolean;
};

type ServerRoom = {
  roomId: number;
  type: "GROUP" | "DIRECT";
  post: {
    postId: number;
    title: string;
    startAt: string;
    status: string;
  } | null;
  peer: {
    userId: number;
    nickname: string;
    profileImageUrl: string | null;
  } | null;
  lastMessage: {
    messageId: number;
    content: string;
    senderNickname: string;
    createdAt: string;
  } | null;
  unreadCount: number;
  readOnly: boolean;
  blocked: boolean;
  closed: boolean;
  lastActivityAt: string;
};

type ServerMessage = {
  messageId: number;
  roomId: number;
  clientMessageId: string;
  sender: {
    userId: number | null;
    nickname: string;
    profileImageUrl: string | null;
    withdrawn: boolean;
  };
  content: string | null;
  deleted: boolean;
  createdAt: string;
};

function sendBlockedOf(room: ServerRoom): SendBlocked | null {
  if (room.closed) return "DIRECT_CLOSED";
  if (room.blocked) return "DIRECT_BLOCKED";
  if (room.readOnly) return "MEETING_ENDED";
  return null;
}

export function toRoom(room: ServerRoom): ChatRoom {
  const last = room.lastMessage;
  return {
    roomId: room.roomId,
    type: room.type,
    title:
      room.type === "GROUP"
        ? (room.post?.title ?? "")
        : (room.peer?.nickname ?? ""),
    partnerId: room.peer?.userId ?? null,
    memberCount: 0,
    sendBlocked: sendBlockedOf(room),
    lastMessage: !last
      ? ""
      : room.type === "GROUP"
        ? `${last.senderNickname}: ${last.content}`
        : last.content,
    lastMessageAt: last?.createdAt ?? null,
    unreadCount: room.unreadCount,
  };
}

export function toMessage(message: ServerMessage): ChatMessage {
  return {
    messageId: message.messageId,
    clientMessageId: message.clientMessageId,
    senderId: message.sender.userId ?? 0,
    senderName: message.sender.nickname,
    content: message.content ?? "",
    deleted: message.deleted,
    sentAt: message.createdAt,
    // 안 읽은 사람 수는 방에 들어갈 때 받은 멤버 정보로 앱이 계산한다 (다음 단계).
    unreadCount: 0,
  };
}

/** 최근 활동 순. 방이 많아도 끝까지 이어 받는다. */
export async function getRooms(): Promise<ChatRoom[]> {
  if (USE_CHAT_MOCK) return mockChat.rooms();
  const rooms: ChatRoom[] = [];
  let cursor: string | null = null;
  do {
    const response = await chatApi.get<CursorPage<ServerRoom>>(
      "/v1/chat/rooms",
      {
        params: { size: 50, cursor: cursor ?? undefined },
      },
    );
    const page: CursorPage<ServerRoom> = response.data;
    rooms.push(...page.content.map(toRoom));
    cursor = page.hasNext ? page.nextCursor : null;
  } while (cursor);
  return rooms;
}

/** 방 하나만 주는 API가 없어서 목록에서 찾는다. */
export async function getRoom(roomId: number): Promise<ChatRoom> {
  if (USE_CHAT_MOCK) return mockChat.room(roomId);
  const found = (await getRooms()).find((r) => r.roomId === roomId);
  if (!found)
    throw new ApiError("ROOM_NOT_FOUND", "들어갈 수 없는 채팅방이에요.");
  return found;
}

/** 오래된 것부터 순서대로. 가장 최근 50개만 받는다. (이전 대화 더 보기는 나중에) */
export async function getMessages(roomId: number): Promise<ChatMessage[]> {
  if (USE_CHAT_MOCK) return mockChat.messages(roomId);
  const { data } = await chatApi.get<CursorPage<ServerMessage>>(
    `/v1/chat/rooms/${roomId}/messages`,
    { params: { size: 50 } },
  );
  // 서버는 최신순으로 준다.
  return data.content.map(toMessage).reverse();
}

/** 채팅 탭에 보여줄 전체 안 읽은 메시지 수 */
export async function getUnreadCount(): Promise<number> {
  if (USE_CHAT_MOCK) {
    return (await mockChat.rooms()).reduce((sum, r) => sum + r.unreadCount, 0);
  }
  const { data } = await chatApi.get<{ total: number }>(
    "/v1/chat/unread-count",
  );
  return data.total;
}

// 아래 셋은 Socket.IO(message:read / message:send / message:delete)로 바꿀 자리다.
const SOCKET_NOT_READY = new ApiError(
  "CHAT_SOCKET_NOT_READY",
  "실시간 채팅 연결을 준비 중이에요.",
);

export async function markRead(roomId: number) {
  if (USE_CHAT_MOCK) return mockChat.read(roomId);
  throw SOCKET_NOT_READY;
}

export async function sendMessage(roomId: number, content: string) {
  if (USE_CHAT_MOCK) return mockChat.send(roomId, content);
  throw SOCKET_NOT_READY;
}

export async function deleteMessage(roomId: number, messageId: number) {
  if (USE_CHAT_MOCK) return mockChat.remove(roomId, messageId);
  throw SOCKET_NOT_READY;
}

/** 1:1은 '메시지 요청'을 보내서 시작한다. 요청 화면이 생기기 전까지는 막아 둔다. */
export async function openDirectRoom(userId: number): Promise<number> {
  if (USE_CHAT_MOCK) return mockChat.openDirect(userId);
  throw new ApiError(
    "CHAT_REQUEST_NOT_READY",
    "1:1 채팅은 메시지 요청으로 시작해요. 준비 중이에요.",
  );
}
