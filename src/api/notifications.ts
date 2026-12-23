import type { Href } from "expo-router";

import { api, USE_MOCK } from "@/api/client";
import { getMessageRequest } from "@/api/messageRequests";

export type NotificationType =
  | "REVIEW_OPENED"
  | "MVP_SELECTED"
  | "PARTICIPATION_CONFIRMED"
  | "PARTICIPATION_CANCELLED"
  | "POST_CLOSED"
  | "SCHEDULE_CHANGED"
  | "POST_CANCELLED"
  | "POST_SHORTAGE"
  | "PROMOTED_POST"
  | "PROMOTION_SENT"
  | "CLUB_PROMOTED"
  | "MESSAGE_REQUEST_RECEIVED"
  | "MESSAGE_REQUEST_ACCEPTED"
  | "CLUB_JOIN_REQUESTED"
  | "CLUB_JOIN_APPROVED"
  | "VIDEO_ANALYSIS_FINISHED"
  | "CLUB_JOIN_REJECTED"
  | "CLUB_KICKED"
  | "CLUB_ROLE_CHANGED"
  | "ATTENDANCE_REQUESTED"
  | "ATTENDANCE_NO_SHOW"
  | "OWN_LEVEL_CHANGED"
  | "ALLIANCE_REQUESTED"
  | "ALLIANCE_ACCEPTED"
  | "ALLIANCE_ENDED"
  | "MODERATION_WARNED"
  | "USER_TIMED_OUT"
  | "TIMEOUT_RELEASE_REQUESTED"
  | "TIMEOUT_RELEASE_DECIDED";

export type AppNotification = {
  notificationId: number;
  // 앱이 모르는 새 종류가 와도 목록은 보여준다.
  type: NotificationType | (string & {});
  title: string;
  body: string;
  aiGenerated?: boolean;
  postId: number | null;
  requestId: number | null;
  analysisId?: number | null;
  clubId: number | null;
  read: boolean;
  createdAt: string;
};

export type NotificationPage = {
  content: AppNotification[];
  nextCursor: string | null;
  hasNext?: boolean;
};

// 서버 주소가 없을 때 쓰는 예시 알림. 목업 모임 번호(1: 참가한 모임, 5: 내가 만든 모임)와
// 목업 클럽 번호(1: 가입한 클럽, 2: 내가 클럽장인 클럽, 5: 가입할 수 있는 클럽)를 가리킨다.
const minutesAgo = (m: number) =>
  new Date(Date.now() - m * 60 * 1000).toISOString();
const mockList: AppNotification[] = [
  {
    notificationId: 8,
    type: "CLUB_JOIN_REQUESTED",
    title: "새 가입 신청",
    body: "민턴초보 님이 북구 셔틀콕에 가입하고 싶어 해요.",
    postId: null,
    requestId: null,
    clubId: 2,
    read: false,
    createdAt: minutesAgo(1),
  },
  {
    notificationId: 7,
    type: "CLUB_JOIN_APPROVED",
    title: "클럽 가입이 승인됐어요",
    body: "상무 러닝크루의 멤버가 됐어요.",
    postId: null,
    requestId: null,
    clubId: 1,
    read: false,
    createdAt: minutesAgo(2),
  },
  {
    notificationId: 6,
    type: "CLUB_JOIN_REJECTED",
    title: "클럽 가입이 거절됐어요",
    body: "풍암호수 러너스에 다시 신청할 수 있어요.",
    postId: null,
    requestId: null,
    clubId: 5,
    read: true,
    createdAt: minutesAgo(60 * 20),
  },
  {
    notificationId: 5,
    type: "PARTICIPATION_CONFIRMED",
    title: "참가가 확정되었어요",
    body: "주말 저녁 러닝에 새 메이트가 참가했어요.",
    postId: 5,
    requestId: null,
    clubId: null,
    read: false,
    createdAt: minutesAgo(5),
  },
  {
    notificationId: 4,
    type: "MESSAGE_REQUEST_RECEIVED",
    title: "새 메시지 요청",
    body: "달리기좋아 님이 메시지를 보내고 싶어 해요.",
    postId: null,
    requestId: 501,
    clubId: null,
    read: false,
    createdAt: minutesAgo(40),
  },
  {
    notificationId: 3,
    type: "SCHEDULE_CHANGED",
    title: "일정이 바뀌었어요",
    body: "퇴근 후 가볍게 3km 일정이 바뀌었어요.",
    postId: 1,
    requestId: null,
    clubId: null,
    read: false,
    createdAt: minutesAgo(180),
  },
  {
    notificationId: 2,
    type: "POST_CLOSED",
    title: "모집이 마감되었어요",
    body: "주말 저녁 러닝의 모집이 끝났어요.",
    postId: 5,
    requestId: null,
    clubId: null,
    read: true,
    createdAt: minutesAgo(60 * 26),
  },
];

/** 알림 목록 (최신순, 커서로 이어 받기) */
export async function getNotifications(
  cursor: string | null,
): Promise<NotificationPage> {
  if (USE_MOCK)
    return {
      content: mockList.map((n) => ({ ...n })),
      nextCursor: null,
      hasNext: false,
    };
  const response = await api.get<NotificationPage>("/v1/notifications", {
    params: { cursor },
  });
  return response.data;
}

export async function getUnreadNotificationCount(): Promise<number> {
  if (USE_MOCK) return mockList.filter((n) => !n.read).length;
  const response = await api.get<{ count: number }>(
    "/v1/notifications/unread-count",
  );
  return response.data.count;
}

export async function markNotificationRead(notificationId: number) {
  if (USE_MOCK) {
    const found = mockList.find((n) => n.notificationId === notificationId);
    if (found) found.read = true;
    return;
  }
  await api.patch(`/v1/notifications/${notificationId}/read`);
}

const meetingHref = (
  pathname:
    | "/meetings/manage/detail"
    | "/meetings/manage/my-detail"
    | "/meetings/manage/attendance",
  postId: number,
): Href => ({ pathname, params: { postId: String(postId) } });

/**
 * 알림을 눌렀을 때 열 화면. 열 화면이 없으면 null이다.
 * - 참가 확정·참가 취소·모집 마감은 작성자가 받으므로 내가 만든 모임 상세로 간다.
 * - 일정 변경·모집 취소는 참가자가 받으므로 참가한 모임 상세로 간다.
 * - 메시지 요청은 요청 상세로, 수락 알림은 열린 1:1 방으로 간다.
 * - 가입 신청 알림은 클럽장·운영진이 받으므로 가입 신청 목록으로, 다른 클럽 알림은 클럽 상세로 간다.
 * - 출석 기록 요청, 노쇼, 대리인 알림은 출석 화면으로, OWN 등급 알림은 내 프로필로 간다.
 * - 연합 알림의 clubId는 내 클럽이라 그 클럽의 연합 화면으로 간다.
 * - 경고·타임아웃은 내 타임아웃 화면으로, 해제 요청은 그 클럽의 요청 목록으로 간다.
 */
export async function notificationHref(
  n: AppNotification,
): Promise<Href | null> {
  switch (n.type) {
    case "REVIEW_OPENED":
    case "MVP_SELECTED":
      return n.postId
        ? {
            pathname: "/meetings/reviews",
            params: {
              postId: String(n.postId),
              view: n.type === "MVP_SELECTED" ? "results" : "list",
            },
          }
        : null;
    case "PARTICIPATION_CONFIRMED":
    case "PARTICIPATION_CANCELLED":
    case "POST_CLOSED":
      return n.postId ? meetingHref("/meetings/manage/detail", n.postId) : null;
    case "SCHEDULE_CHANGED":
    case "POST_CANCELLED":
      return n.postId
        ? meetingHref("/meetings/manage/my-detail", n.postId)
        : null;
    case "POST_SHORTAGE":
      return n.postId
        ? {
            pathname: "/meetings/manage/promotion",
            params: { postId: String(n.postId), step: "shortage" },
          }
        : null;
    case "PROMOTED_POST":
    case "PROMOTION_SENT":
    case "CLUB_PROMOTED":
      return n.postId ? `/meetings/${n.postId}` : null;
    case "MESSAGE_REQUEST_RECEIVED":
      return n.requestId
        ? `/message-requests/${n.requestId}`
        : "/message-requests";
    case "MESSAGE_REQUEST_ACCEPTED": {
      if (!n.requestId) return "/chats";
      // 방 번호를 못 받으면 채팅 목록에서 찾을 수 있게 한다.
      const request = await getMessageRequest(n.requestId).catch(() => null);
      return request?.roomId ? `/chats/${request.roomId}` : "/chats";
    }
    case "CLUB_JOIN_REQUESTED":
      return n.clubId ? `/clubs/${n.clubId}/join-requests` : null;
    case "ATTENDANCE_REQUESTED":
    case "ATTENDANCE_NO_SHOW":
      return n.postId
        ? meetingHref("/meetings/manage/attendance", n.postId)
        : null;
    case "OWN_LEVEL_CHANGED":
      return "/profile";
    case "ALLIANCE_REQUESTED":
    case "ALLIANCE_ACCEPTED":
    case "ALLIANCE_ENDED":
      return n.clubId ? `/clubs/${n.clubId}/alliances` : null;
    case "MODERATION_WARNED":
    case "USER_TIMED_OUT":
    case "TIMEOUT_RELEASE_DECIDED":
      return "/moderation";
    case "TIMEOUT_RELEASE_REQUESTED":
      return n.clubId ? `/clubs/${n.clubId}/release-requests` : null;
    case "CLUB_ROLE_CHANGED":
      // postId가 있으면 출석 기록 대리인으로 지정되거나 해제된 것이다.
      if (n.postId)
        return meetingHref("/meetings/manage/attendance", n.postId);
      return n.clubId ? `/clubs/${n.clubId}` : null;
    case "CLUB_JOIN_APPROVED":
    case "CLUB_JOIN_REJECTED":
    case "CLUB_KICKED":
      return n.clubId ? `/clubs/${n.clubId}` : null;
    case "VIDEO_ANALYSIS_FINISHED":
      return n.analysisId
        ? {
            pathname: "/video-grade",
            params: { analysisId: String(n.analysisId) },
          }
        : null;
    default:
      return null;
  }
}
