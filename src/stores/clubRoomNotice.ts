import { create } from "zustand";

/** 보고 있던 클럽 채팅방에서 나오게 된 이유. 채팅 목록이 시트로 보여준다 */
export type ClubRoomNotice = {
  reason: "CLUB_KICKED" | "CLUB_DISBANDED";
  clubName: string;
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
