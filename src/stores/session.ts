import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";

import { tokenStorage } from "@/api/tokenStorage";
import type { Tokens } from "@/types/user";

// 서버가 /v1/me 등에 userId 쿼리를 요구해서, 로그인 때 받은 값을 기억해 둔다.
const USER_ID_KEY = "own.userId";

const userIdStorage = {
  async get(): Promise<number | null> {
    try {
      const raw =
        Platform.OS === "web"
          ? window.localStorage.getItem(USER_ID_KEY)
          : await SecureStore.getItemAsync(USER_ID_KEY);
      const id = Number(raw);
      return raw && Number.isFinite(id) ? id : null;
    } catch {
      return null;
    }
  },
  async set(id: number) {
    try {
      if (Platform.OS === "web")
        window.localStorage.setItem(USER_ID_KEY, String(id));
      else await SecureStore.setItemAsync(USER_ID_KEY, String(id));
    } catch {
      // 저장에 실패해도 이번 실행 동안은 메모리 값으로 동작한다.
    }
  },
  async clear() {
    try {
      if (Platform.OS === "web") window.localStorage.removeItem(USER_ID_KEY);
      else await SecureStore.deleteItemAsync(USER_ID_KEY);
    } catch {
      // 지우지 못해도 로그아웃 자체는 진행한다.
    }
  },
};

type Session = {
  ready: boolean;
  accessToken: string | null;
  userId: number | null;
  isLoggedIn: boolean;
  restore: () => Promise<void>;
  signIn: (tokens: Tokens) => Promise<void>;
  setUserId: (userId: number) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useSession = create<Session>((set) => ({
  ready: false,
  accessToken: null,
  userId: null,
  isLoggedIn: false,
  restore: async () => {
    const refreshToken = await tokenStorage.get().catch(() => null);
    const userId = refreshToken ? await userIdStorage.get() : null;
    // Access 토큰은 첫 요청이 401이면 client.ts가 다시 받는다.
    set({ ready: true, isLoggedIn: !!refreshToken, userId });
  },
  signIn: async ({ accessToken, refreshToken }) => {
    await tokenStorage.set(refreshToken);
    set({ accessToken, isLoggedIn: true });
  },
  setUserId: async (userId) => {
    set({ userId });
    await userIdStorage.set(userId);
  },
  signOut: async () => {
    await tokenStorage.clear();
    await userIdStorage.clear();
    set({ accessToken: null, userId: null, isLoggedIn: false });
  },
}));
