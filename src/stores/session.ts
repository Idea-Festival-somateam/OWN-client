import { create } from "zustand";

import { tokenStorage } from "@/api/tokenStorage";
import type { Tokens } from "@/types/user";

type Session = {
  ready: boolean;
  accessToken: string | null;
  isLoggedIn: boolean;
  restore: () => Promise<void>;
  signIn: (tokens: Tokens) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useSession = create<Session>((set) => ({
  ready: false,
  accessToken: null,
  isLoggedIn: false,
  restore: async () => {
    const refreshToken = await tokenStorage.get().catch(() => null);
    // Access 토큰은 첫 요청이 401이면 client.ts가 다시 받는다.
    set({ ready: true, isLoggedIn: !!refreshToken });
  },
  signIn: async ({ accessToken, refreshToken }) => {
    await tokenStorage.set(refreshToken);
    set({ accessToken, isLoggedIn: true });
  },
  signOut: async () => {
    await tokenStorage.clear();
    set({ accessToken: null, isLoggedIn: false });
  },
}));
