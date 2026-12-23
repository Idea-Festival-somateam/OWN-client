import { ApiError, USE_MOCK } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";
import type { ChatMessage, ChatRoom } from "@/types/chat";

// 가짜 채팅 서버. 사용자별로 예시 방을 만들고, 새로고침하면 초기화된다.
type Room = { info: ChatRoom; messages: ChatMessage[] };

const byUser = new Map<number, Room[]>();
let nextId = 1000;

const message = (senderId: number, senderName: string, content: string): ChatMessage => ({
  messageId: ++nextId,
  senderId,
  senderName,
  content,
  deleted: false,
  sentAt: new Date().toISOString(),
  unreadCount: 0,
});

const room = (
  info: Pick<ChatRoom, "type" | "title" | "partnerId" | "memberCount" | "sendBlocked">,
  messages: ChatMessage[],
  meeting?: { roomId: number; postId: number },
): Room => ({
  info: {
    ...info,
    roomId: meeting?.roomId ?? ++nextId,
    postId: meeting?.postId ?? null,
    lastMessage: "",
    lastMessageAt: null,
    unreadCount: messages.length,
  },
  messages,
});

const samples = () => [
  room(
    {
      type: "GROUP",
      title: "퇴근 후 가볍게 3km",
      partnerId: null,
      memberCount: 3,
      sendBlocked: null,
    },
    [
      message(100, "달리기좋아", "안녕하세요! 수요일 저녁에 가볍게 3km 달려요 😊"),
      message(101, "김러너", "운동화만 챙겨 가면 되죠?"),
    ],
    USE_MOCK ? { roomId: 1, postId: 1 } : undefined,
  ),
  room(
    {
      type: "GROUP",
      title: USE_MOCK ? "함께하는 저녁 러닝" : "주말 아침 3대3 농구",
      partnerId: null,
      memberCount: 6,
      sendBlocked: "MEETING_ENDED",
    },
    [message(101, "김러너", "오늘 즐거웠어요!")],
    USE_MOCK ? { roomId: 4, postId: 4 } : undefined,
  ),
];

const rooms = () => {
  const me = mockProfile.currentId();
  if (!byUser.has(me)) {
    const initial = samples();
    if (USE_MOCK) {
      initial.push(
        room(
          {
            type: "GROUP",
            title: "초보 배드민턴 한 게임",
            partnerId: null,
            memberCount: 2,
            sendBlocked: null,
          },
          [],
          { roomId: 2, postId: 2 },
        ),
      );
    }
    byUser.set(me, initial);
  }
  return byUser.get(me)!;
};

const find = (roomId: number) => {
  const found = rooms().find((r) => r.info.roomId === roomId);
  if (!found) throw new ApiError("CHAT_ROOM_NOT_FOUND", "들어갈 수 없는 채팅방이에요.");
  return found;
};

const summary = ({ info, messages }: Room): ChatRoom => {
  const last = messages.at(-1);
  return {
    ...info,
    lastMessage: !last ? "" : last.deleted ? "삭제된 메시지" : last.content,
    lastMessageAt: last?.sentAt ?? null,
  };
};

export const mockChat = {
  rooms: async () =>
    rooms()
      .map(summary)
      .sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? "")),
  room: async (roomId: number) => summary(find(roomId)),
  messages: async (roomId: number) => find(roomId).messages.map((m) => ({ ...m })),
  read: async (roomId: number) => {
    find(roomId).info.unreadCount = 0;
  },
  send: async (roomId: number, content: string) => {
    const target = find(roomId);
    if (target.info.sendBlocked) {
      throw new ApiError("CHAT_SEND_BLOCKED", "지금은 메시지를 보낼 수 없어요.");
    }
    const me = await mockProfile.me();
    const sent = message(me.userId, me.nickname, content);
    sent.unreadCount = target.info.memberCount - 1;
    target.messages.push(sent);
  },
  remove: async (roomId: number, messageId: number) => {
    const found = find(roomId).messages.find((m) => m.messageId === messageId);
    if (found?.senderId !== mockProfile.currentId()) return;
    found.deleted = true;
    found.content = "";
  },
  /** 두 사람 사이의 1:1 방은 하나 */
  openDirect: async (userId: number) => {
    const existing = rooms().find((r) => r.info.partnerId === userId);
    if (existing) return existing.info.roomId;
    const partner = await mockProfile.user(userId);
    const created = room(
      {
        type: "DIRECT",
        title: partner.nickname,
        partnerId: userId,
        memberCount: 2,
        sendBlocked: null,
      },
      [],
    );
    rooms().push(created);
    return created.info.roomId;
  },
};
