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
  unblock: async (userId: number) => {
    blocked = blocked.filter((user) => user.userId !== userId);
  },
};
