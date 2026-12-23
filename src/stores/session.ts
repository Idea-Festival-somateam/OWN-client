import { create } from "zustand";

import { tokenStorage } from "@/api/tokenStorage";
import type { Tokens } from "@/types/user";

type Session = {
  generation: number;
  ready: boolean;
  accessToken: string | null;
  isLoggedIn: boolean;
  restore: () => Promise<void>;
  signIn: (tokens: Tokens, refresh?: boolean) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useSession = create<Session>((set) => ({
  generation: 0,
  ready: false,
  accessToken: null,
  isLoggedIn: false,
  restore: async () => {
    const refreshToken = await tokenStorage.get().catch(() => null);
    // Access 토큰은 첫 요청이 401이면 client.ts가 다시 받는다.
    set({ ready: true, isLoggedIn: !!refreshToken });
  },
  signIn: async ({ accessToken, refreshToken }, refresh = false) => {
    await tokenStorage.set(refreshToken);
    set((state) => ({
      generation: state.generation + (refresh ? 0 : 1),
      accessToken,
      isLoggedIn: true,
    }));
  },
  signOut: async () => {
    await tokenStorage.clear();
    set((state) => ({
      generation: state.generation + 1,
      accessToken: null,
      isLoggedIn: false,
    }));
  },
}));
