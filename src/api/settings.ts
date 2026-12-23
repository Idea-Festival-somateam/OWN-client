import { api, ApiError, USE_MOCK } from "@/api/client";
import { mockAuth } from "@/api/mock";
import { mockSettings } from "@/api/mockSettings";
import type { BlockedUserPage, NotificationSettings } from "@/types/settings";

// 설정 화면이 쓰는 API.
//  GET·PUT /v1/me/notification-settings   알림 설정
//  GET     /v1/blocks                     차단 목록 (커서)
//  DELETE  /v1/blocks/{userId}            차단 해제
// 공개 설정(PATCH /v1/me/visibility)은 profile.ts에 있다.

export async function getNotificationSettings(): Promise<NotificationSettings> {
  if (USE_MOCK) return mockSettings.notifications();
  const { data } = await api.get<NotificationSettings>(
    "/v1/me/notification-settings",
  );
  return data;
}

export async function saveNotificationSettings(
  settings: NotificationSettings,
): Promise<NotificationSettings> {
  if (USE_MOCK) return mockSettings.saveNotifications(settings);
  const { data } = await api.put<NotificationSettings>(
    "/v1/me/notification-settings",
    settings,
  );
  return data;
}

export async function getBlockedUsers(
  cursor: string | null,
): Promise<BlockedUserPage> {
  if (USE_MOCK) return mockSettings.blockedUsers();
  const { data } = await api.get<BlockedUserPage>("/v1/blocks", {
    params: { cursor: cursor ?? undefined },
  });
  return data;
}

export async function unblockUser(userId: number) {
  if (USE_MOCK) return mockSettings.unblock(userId);
  await api.delete(`/v1/blocks/${userId}`);
}

// 비밀번호 변경과 회원 탈퇴는 아직 서버에 API가 없다. 가짜 서버에서만 동작한다.
// API가 생기면 아래 두 함수에 요청을 넣고 이 값을 true로 바꾼다.
export const ACCOUNT_API_READY = USE_MOCK;

const notReady = () =>
  new ApiError("NOT_READY", "아직 준비 중인 기능이에요. 변경된 내용은 없어요.");

export async function changePassword(current: string, next: string) {
  if (USE_MOCK) return mockAuth.changePassword(current, next);
  throw notReady();
}

export async function withdraw(password: string) {
  if (USE_MOCK) return mockAuth.withdraw(password);
  throw notReady();
}
