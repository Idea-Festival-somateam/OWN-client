import { create } from "zustand";

import type { Photo } from "@/utils/pickPhoto";

type MeetingPhoto = {
  photo: Photo | null;
  setPhoto: (photo: Photo | null) => void;
};

/**
 * 모임 만들기에서 고른 사진. 상세 단계와 장소 단계가 같이 쓴다.
 * 화면 이동 값(params)으로 넘기면 파일 주소의 % 글자가 풀려서 파일을 찾지 못한다.
 */
export const useMeetingPhoto = create<MeetingPhoto>((set) => ({
  photo: null,
  setPhoto: (photo) => set({ photo }),
}));
