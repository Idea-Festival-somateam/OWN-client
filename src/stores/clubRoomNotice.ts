import { create } from "zustand";

/** 보고 있던 클럽·연합 채팅방에서 나오게 된 이유. 채팅 목록이 시트로 보여준다 */
export type ClubRoomNotice = {
  reason:
    | "CLUB_KICKED"
    | "CLUB_DISBANDED"
    | "ALLIANCE_ENDED"
    | "ALLIANCE_LEFT";
  /** 클럽 이름. 연합방이면 두 클럽 이름 */
  roomTitle: string;
};

export const useClubRoomNoticeStore = create<{
  notice: ClubRoomNotice | null;
  show: (notice: ClubRoomNotice) => void;
  clear: () => void;
}>((set) => ({
  notice: null,
  show: (notice) => set({ notice }),
  clear: () => set({ notice: null }),
}));
