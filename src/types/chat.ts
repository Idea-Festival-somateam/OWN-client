export type RoomType = "GROUP" | "DIRECT";

/** 보낼 수 없는 이유. 모임 종료, 또는 작성자가 '1:1 안 할게요'를 고른 경우. */
export type SendBlocked = "MEETING_ENDED" | "DIRECT_DISABLED";

export type ChatRoom = {
  roomId: number;
  type: RoomType;
  /** 단체방은 모임 제목, 1:1은 상대 닉네임 */
  title: string;
  /** 1:1 상대. 단체방은 null */
  partnerId: number | null;
  memberCount: number;
  sendBlocked: SendBlocked | null;
  lastMessage: string;
  lastMessageAt: string | null;
  unreadCount: number;
};

export type ChatMessage = {
  messageId: number;
  senderId: number;
  senderName: string;
  content: string;
  deleted: boolean;
  sentAt: string;
  /** 이 메시지를 아직 안 읽은 사람 수 */
  unreadCount: number;
};
