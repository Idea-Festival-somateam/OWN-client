import { socketDelete, socketRead, socketSend } from "@/api/chatSocket";
import { ApiError, chatApi, USE_CHAT_MOCK } from "@/api/client";
import { mockChat } from "@/api/mockChat";
import type {
  ChatMessage,
  ChatRoom,
  RoomType,
  SendBlocked,
} from "@/types/chat";

// 명세 '6. 채팅 (Nest)'. 서버 응답은 아래 Server… 모양이고, 화면에는 types/chat.ts 모양으로 바꿔 준다.
// 메시지 보내기·읽음·삭제는 REST가 아니라 Socket.IO다. (api/chatSocket.ts)

type CursorPage<T> = {
  content: T[];
  nextCursor: string | null;
  hasNext: boolean;
};

type ServerRoom = {
  roomId: number;
  type: RoomType;
  post: {
    postId: number;
    title: string;
    startAt: string;
    status: string;
  } | null;
  club: { clubId: number; name: string; imageUrl: string | null } | null;
  peer: {
    userId: number;
    nickname: string;
    profileImageUrl: string | null;
  } | null;
  lastMessage: {
    messageId: number;
    /** 가려진 메시지면 null */
    content: string | null;
    senderNickname: string;
    hidden?: boolean;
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
  hidden?: boolean;
  createdAt: string;
};

/** AI 검사에 걸리면 서버가 내용 없이 준다 */
const HIDDEN_TEXT = "가려진 메시지";

function sendBlockedOf(room: ServerRoom): SendBlocked | null {
  if (room.closed) return "DIRECT_CLOSED";
  if (room.blocked) return "DIRECT_BLOCKED";
  if (room.readOnly) return "MEETING_ENDED";
  return null;
}

export function toRoom(room: ServerRoom): ChatRoom {
  const last = room.lastMessage;
  const content = last?.hidden ? HIDDEN_TEXT : (last?.content ?? "");
  return {
    roomId: room.roomId,
    type: room.type,
    title:
      room.type !== "DIRECT"
        ? (room.post?.title ?? room.club?.name ?? "")
        : (room.peer?.nickname ?? ""),
    postId: room.post?.postId ?? null,
    clubId: room.club?.clubId ?? null,
    partnerId: room.peer?.userId ?? null,
    memberCount: 0,
    sendBlocked: sendBlockedOf(room),
    lastMessage: !last
      ? ""
      : room.type !== "DIRECT"
        ? `${last.senderNickname}: ${content}`
        : content,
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
    content: message.hidden ? HIDDEN_TEXT : (message.content ?? ""),
    deleted: message.deleted,
    sentAt: message.createdAt,
    // 안 읽은 사람 수는 방 멤버의 읽은 위치로 화면이 계산한다. (hooks/useChatRoomLive.ts)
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

export type MessagePage = {
  /** 이 페이지의 메시지. 오래된 것부터 순서대로 */
  messages: ChatMessage[];
  /** 더 이전 메시지를 받을 때 넘기는 커서 */
  nextCursor: string | null;
  hasNext: boolean;
};

/**
 * 메시지 50개 한 페이지. cursor가 null이면 가장 최근 50개,
 * 이후에는 받은 nextCursor를 넘기면 더 이전 50개를 준다.
 */
export async function getMessagePage(
  roomId: number,
  cursor: string | null,
): Promise<MessagePage> {
  if (USE_CHAT_MOCK) {
    return {
      messages: await mockChat.messages(roomId),
      nextCursor: null,
      hasNext: false,
    };
  }
  const { data } = await chatApi.get<CursorPage<ServerMessage>>(
    `/v1/chat/rooms/${roomId}/messages`,
    { params: { size: 50, cursor: cursor ?? undefined } },
  );
  return {
    // 서버는 최신순으로 준다.
    messages: data.content.map(toMessage).reverse(),
    nextCursor: data.nextCursor,
    hasNext: data.hasNext,
  };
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

/** 방에서 마지막으로 본 메시지를 서버에 알린다. */
export async function markRead(roomId: number, lastReadMessageId?: number) {
  if (USE_CHAT_MOCK) return mockChat.read(roomId);
  if (lastReadMessageId === undefined) return;
  await socketRead(roomId, lastReadMessageId);
}

/**
 * clientMessageId는 메시지마다 newClientMessageId()로 한 번 만들고,
 * 실패한 메시지를 다시 보낼 때는 같은 값을 넘긴다. 서버는 같은 값을 한 번만 저장한다.
 */
export async function sendMessage(
  roomId: number,
  content: string,
  clientMessageId: string,
) {
  if (USE_CHAT_MOCK) return mockChat.send(roomId, content);
  await socketSend(roomId, content, clientMessageId);
}

export async function deleteMessage(roomId: number, messageId: number) {
  if (USE_CHAT_MOCK) return mockChat.remove(roomId, messageId);
  await socketDelete(roomId, messageId);
}

/** 1:1은 '메시지 요청'을 보내서 시작한다. 요청 화면이 생기기 전까지는 막아 둔다. */
export async function openDirectRoom(userId: number): Promise<number> {
  if (USE_CHAT_MOCK) return mockChat.openDirect(userId);
  throw new ApiError(
    "CHAT_REQUEST_NOT_READY",
    "1:1 채팅은 메시지 요청으로 시작해요. 준비 중이에요.",
  );
}
