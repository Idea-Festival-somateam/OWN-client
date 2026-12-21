import { create } from "zustand";

type Draft = { nickname: string; password: string };

// 비밀번호가 들어 있으므로 기기에 저장하지 않고, 가입이 끝나면 비운다.
export const useSignupDraft = create<
  Draft & { update: (v: Partial<Draft>) => void; reset: () => void }
>((set) => ({
  nickname: "",
  password: "",
  update: (value) => set(value),
  reset: () => set({ nickname: "", password: "" }),
}));
