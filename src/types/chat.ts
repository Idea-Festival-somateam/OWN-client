export type RoomType = "GROUP" | "CLUB" | "ALLIANCE" | "DIRECT";

/**
 * 보낼 수 없는 이유.
 * 모임이 끝남(읽기 전용), 차단으로 막힘, 한 사람이 나가서 닫힘.
 */
export type SendBlocked = "MEETING_ENDED" | "DIRECT_BLOCKED" | "DIRECT_CLOSED";

/** 화면에서 쓰는 채팅방 모양. 서버 응답은 api/chat.ts에서 이 모양으로 바꾼다. */
export type ChatRoom = {
  roomId: number;
  type: RoomType;
  /** 단체방은 모임 제목, 클럽방은 클럽 이름, 연합방은 두 클럽 이름, 1:1은 상대 닉네임 */
  title: string;
  /** 모임 상세로 이동할 때 쓰는 모집글 번호. 1:1은 null */
  postId: number | null;
  /** 클럽 상세로 이동할 때 쓰는 클럽 번호. 클럽방만 있다 */
  clubId: number | null;
  /** 1:1 상대. 단체방은 null */
  partnerId: number | null;
  /** 참가자 수. 목록 응답에는 없어서 모르면 0 (방에 들어갈 때 받는다) */
  memberCount: number;
  sendBlocked: SendBlocked | null;
  /** 단체방은 '닉네임: 내용' 모양 */
  lastMessage: string;
  lastMessageAt: string | null;
  unreadCount: number;
};

export type ChatMessage = {
  messageId: number;
  /** 같은 메시지를 다시 보내도 한 번만 저장되게 앱이 만드는 UUID */
  clientMessageId?: string;
  /** 탈퇴한 사람이면 0 */
  senderId: number;
  senderName: string;
  content: string;
  deleted: boolean;
  /** AI 검사에 걸려 모두에게 가려진 메시지 */
  hidden?: boolean;
  sentAt: string;
  /** 이 메시지를 아직 안 읽은 사람 수 */
  unreadCount: number;
};
