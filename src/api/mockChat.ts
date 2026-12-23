import { ApiError, USE_MOCK } from "@/api/client";
import { mockClubs } from "@/api/mockClubs";
import { mockProfile } from "@/api/mockProfile";
import type { MessageRequest } from "@/api/messageRequests";
import type { ChatMessage, ChatRoom } from "@/types/chat";

// 가짜 채팅 서버. 사용자별로 예시 방을 만들고, 새로고침하면 초기화된다.
type Room = { info: ChatRoom; messages: ChatMessage[] };

const REQUEST_SENDER = {
  userId: 100,
  nickname: "달리기좋아",
  profileImageUrl: null,
};
// 가짜 알림(notifications.ts)이 가리키는 501번 요청 하나를 받은 상태로 시작한다.
const requests: MessageRequest[] = [
  {
    requestId: 501,
    sender: REQUEST_SENDER,
    receiver: { userId: 0, nickname: "나", profileImageUrl: null },
    content: "안녕하세요! 이번 주말에 함께 뛰어요!",
    createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    status: "PENDING",
    roomId: null,
  },
];
const sentTo = new Set<number>();

const findRequest = (requestId: number) => {
  const found = requests.find((r) => r.requestId === requestId);
  if (!found)
    throw new ApiError("REQUEST_NOT_FOUND", "메시지 요청을 찾을 수 없어요.");
  return found;
};

const byUser = new Map<number, Room[]>();
let nextId = 1000;

const message = (
  senderId: number,
  senderName: string,
  content: string,
): ChatMessage => ({
  messageId: ++nextId,
  senderId,
  senderName,
  content,
  deleted: false,
  sentAt: new Date().toISOString(),
  unreadCount: 0,
});

const room = (
  info: Pick<
    ChatRoom,
    "type" | "title" | "partnerId" | "memberCount" | "sendBlocked"
  >,
  messages: ChatMessage[],
  meeting?: { roomId: number; postId: number },
  clubId: number | null = null,
): Room => ({
  info: {
    ...info,
    roomId: meeting?.roomId ?? ++nextId,
    postId: meeting?.postId ?? null,
    clubId,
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
      message(
        100,
        "달리기좋아",
        "안녕하세요! 수요일 저녁에 가볍게 3km 달려요 😊",
      ),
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

/** 가입한 클럽의 방만 남긴다. 가입하면 생기고, 나가거나 해체하면 없어진다 */
const syncClubRooms = async () => {
  if (!USE_MOCK) return;
  const list = rooms();
  const { content } = await mockClubs.mine("JOINED");
  const joined = new Set(content.map(({ club }) => club.clubId));
  for (let i = list.length - 1; i >= 0; i--) {
    const { clubId } = list[i].info;
    if (clubId !== null && !joined.has(clubId)) list.splice(i, 1);
  }
  for (const { club } of content) {
    if (list.some((r) => r.info.clubId === club.clubId)) continue;
    list.push(
      room(
        {
          type: "CLUB",
          title: club.name,
          partnerId: null,
          memberCount: club.memberCount,
          sendBlocked: null,
        },
        [message(100, "달리기좋아", "오늘 저녁 7시에 만나요 😊")],
        undefined,
        club.clubId,
      ),
    );
  }
};

const find = (roomId: number) => {
  const found = rooms().find((r) => r.info.roomId === roomId);
  if (!found)
    throw new ApiError("CHAT_ROOM_NOT_FOUND", "들어갈 수 없는 채팅방이에요.");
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
  rooms: async () => {
    await syncClubRooms();
    return rooms()
      .map(summary)
      .sort((a, b) =>
        (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""),
      );
  },
  room: async (roomId: number) => {
    await syncClubRooms();
    return summary(find(roomId));
  },
  messages: async (roomId: number) =>
    find(roomId).messages.map((m) => ({ ...m })),
  read: async (roomId: number) => {
    find(roomId).info.unreadCount = 0;
  },
  send: async (roomId: number, content: string) => {
    const target = find(roomId);
    if (target.info.sendBlocked) {
      throw new ApiError(
        "CHAT_SEND_BLOCKED",
        "지금은 메시지를 보낼 수 없어요.",
      );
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
  sendRequest: async (userId: number) => {
    if (sentTo.has(userId))
      throw new ApiError(
        "REQUEST_ALREADY_PENDING",
        "이미 보낸 요청이 있어요. 상대의 수락을 기다려 주세요.",
      );
    sentTo.add(userId);
  },
  receivedRequests: async () =>
    requests.filter((r) => r.status === "PENDING").map((r) => ({ ...r })),
  request: async (requestId: number) => ({ ...findRequest(requestId) }),
  acceptRequest: async (requestId: number) => {
    const request = findRequest(requestId);
    const { userId, nickname } = request.sender;
    const roomId = await mockChat.openDirect(userId);
    find(roomId).messages.push(message(userId, nickname, request.content));
    request.status = "ACCEPTED";
    request.roomId = roomId;
    return roomId;
  },
  rejectRequest: async (requestId: number) => {
    findRequest(requestId).status = "REJECTED";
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
