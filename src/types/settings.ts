// GET·PUT /v1/me/notification-settings. 저장할 때도 일곱 칸을 모두 보낸다.
export type NotificationSettings = {
  // 필수 알림. 서버가 끄는 것을 막는다(REQUIRED_NOTIFICATION).
  participationConfirmed: boolean;
  scheduleChanged: boolean;
  postCancelled: boolean;
  participationCancelled: boolean;
  postClosed: boolean;
  messageRequest: boolean;
  chatBanner: boolean;
};

export type BlockedUser = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  blockedAt: string;
};

export type BlockedUserPage = {
  content: BlockedUser[];
  nextCursor: string | null;
  hasNext: boolean;
};
