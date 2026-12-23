import { ApiError } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";
import type { BlockedUser, NotificationSettings } from "@/types/settings";

// 가짜 서버의 설정. 앱을 새로고침하면 초기화된다.
let notifications: NotificationSettings = {
  participationConfirmed: true,
  scheduleChanged: true,
  postCancelled: true,
  participationCancelled: true,
  postClosed: true,
  messageRequest: true,
  chatBanner: true,
  promotedPost: true,
  clubPromotion: true,
  postShortage: true,
  autoPromotionSent: true,
  clubJoinRequest: true,
  clubJoinResult: true,
  gameReview: true,
  alliance: true,
};

let blocked: BlockedUser[] = [
  {
    userId: 200,
    nickname: "운동스팸",
    profileImageUrl: null,
    blockedAt: "2026-12-01T09:00:00+09:00",
  },
];

export const mockSettings = {
  notifications: async () => ({ ...notifications }),
  saveNotifications: async (next: NotificationSettings) => {
    notifications = { ...next };
    return { ...notifications };
  },
  blockedUsers: async () => ({
    content: [...blocked],
    nextCursor: null,
    hasNext: false,
  }),
  block: async (userId: number): Promise<BlockedUser> => {
    const existing = blocked.find((user) => user.userId === userId);
    if (existing) return { ...existing };
    if (userId === mockProfile.currentId())
      throw new ApiError("CANNOT_BLOCK_SELF", "나 자신은 차단할 수 없어요.");
    // 목업 모임의 작성자는 프로필이 없을 수 있어 이름만 지어서 넣는다.
    const user = await mockProfile.user(userId).catch(() => null);
    const added: BlockedUser = {
      userId,
      nickname: user?.nickname ?? `메이트 ${userId}`,
      profileImageUrl: user?.profileImageUrl ?? null,
      blockedAt: new Date().toISOString(),
    };
    blocked = [added, ...blocked];
    return { ...added };
  },
  unblock: async (userId: number) => {
    blocked = blocked.filter((user) => user.userId !== userId);
  },
};
