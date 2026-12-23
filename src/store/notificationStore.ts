import { create } from "zustand";

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  time: string;
  isRead: boolean;
}

interface NotificationState {
  notifications: AppNotification[];
  markAllAsRead: () => void;
  addNotification: (notification: AppNotification) => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [
    {
      id: "1",
      title: "참가가 확정되었어요",
      description: "퇴근 후 가볍게 3km 모임에 참여해요.",
      time: "방금 전",
      isRead: false,
    },
    {
      id: "2",
      title: "새 메시지 요청이 도착했어요",
      description: "김러너님이 1:1 대화를 요청했어요.",
      time: "1시간 전",
      isRead: false,
    },
    {
      id: "3",
      title: "새 팔로워가 생겼어요",
      description: "달리기좋아님이 팔로우했어요.",
      time: "어제",
      isRead: true,
    },
    {
      id: "4",
      title: "모집이 마감되었어요",
      description: "주말 아침 3대3 농구의 정원이 찼어요.",
      time: "2일 전",
      isRead: true,
    },
    {
      id: "5",
      title: "새로운 모임이 등록되었어요",
      description: "관심 있는 러닝 카테고리에 새로운 모임이 올라왔어요.",
      time: "3일 전",
      isRead: true,
    },
    {
      id: "6",
      title: "모임 일정이 변경되었어요",
      description: "참여 중인 모임의 시작 시간이 변경되었어요.",
      time: "3일 전",
      isRead: true,
    },
    {
      id: "7",
      title: "참여 신청이 승인되었어요",
      description: "주말 배드민턴 모임 참여 신청이 승인되었어요.",
      time: "4일 전",
      isRead: true,
    },
    {
      id: "8",
      title: "새 댓글이 등록되었어요",
      description: "회원님의 모임 게시글에 댓글이 달렸어요.",
      time: "5일 전",
      isRead: true,
    },
    {
      id: "9",
      title: "모임 시작이 얼마 남지 않았아요",
      description: "신청한 모임이 내일 시작돼요.",
      time: "5일 전",
      isRead: true,
    },
    {
      id: "10",
      title: "새로운 메이트를 추천해요",
      description: "관심사가 비슷한 메이트를 확인해 보세요.",
      time: "1주 전",
      isRead: true,
    },
    {
      id: "11",
      title: "모임 참여가 취소되었어요",
      description: "참여 중이던 모임의 신청이 취소되었어요.",
      time: "1주 전",
      isRead: true,
    },
    {
      id: "12",
      title: "OWN에 오신 것을 환영해요!",
      description: "관심 있는 운동을 찾고 새로운 메이트를 만나보세요.",
      time: "2주 전",
      isRead: true,
    },
  ],

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((item) => ({
        ...item,
        isRead: true,
      })),
    })),

  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
    })),
}));
