// GET·PUT /v1/me/notification-settings. 저장할 때도 받은 칸을 모두 보낸다.
export type NotificationSettings = {
  // 필수 알림. 서버가 끄는 것을 막는다(REQUIRED_NOTIFICATION).
  participationConfirmed: boolean;
  scheduleChanged: boolean;
  postCancelled: boolean;
  participationCancelled: boolean;
  postClosed: boolean;
  messageRequest: boolean;
  chatBanner: boolean;
  // 아래는 서버가 기능을 붙일 때마다 늘어난다. 서버가 주지 않은 항목은 화면에 보이지 않는다.
  promotedPost?: boolean;
  clubPromotion?: boolean;
  postShortage?: boolean;
  autoPromotionSent?: boolean;
  clubJoinRequest?: boolean;
  clubJoinResult?: boolean;
  gameReview?: boolean;
  alliance?: boolean;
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
