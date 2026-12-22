import {
  create,
  isAxiosError,
  AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import { tokenStorage } from "@/api/tokenStorage";
import { useSession } from "@/stores/session";
import type { Tokens } from "@/types/user";

export const API_URL = process.env.EXPO_PUBLIC_API_URL;
export const USE_MOCK = !API_URL;

export const api = create({
  baseURL: API_URL,
  timeout: 10000,
});

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
// Refresh 토큰은 한 번 쓰면 폐기되므로 재발급 요청은 반드시 하나로 모은다.
let refreshing: Promise<void> | null = null;

async function refresh() {
  const refreshToken = await tokenStorage.get();
  if (!refreshToken) {
    await useSession.getState().signOut();
    throw new ApiError("UNAUTHORIZED", "다시 로그인해 주세요.");
  }
  try {
    const { data } = await create().post<Tokens>(
      `${API_URL}/v1/auth/reissue`,
      { refreshToken },
      { timeout: 10000 },
    );
    if ((await tokenStorage.get()) !== refreshToken)
      throw new ApiError("SESSION_CHANGED", "로그인 상태가 변경되었어요.");
    await useSession.getState().signIn(data, true);
  } catch (error) {
    // 네트워크 오류면 로그인 상태를 유지하고, 서버가 거절했을 때만 로그아웃한다.
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      (await tokenStorage.get()) === refreshToken
    ) {
      await useSession.getState().signOut();
    }
    throw error;
  }
}

function refreshOnce() {
  refreshing ??= refresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

// 로그아웃은 인증이 필요하다. 나머지 /v1/auth/ 는 공개 API다.
const LOGOUT = "/v1/auth/logout";
const isPublicAuth = (url?: string) =>
  !!url?.startsWith("/v1/auth/") && url !== LOGOUT;

api.interceptors.request.use(async (config) => {
  // 개인화가 필요 없는 공개 요청에는 만료된 토큰도 보내지 않는다.
  if (
    isPublicAuth(config.url) ||
    ["/v1/sports", "/v1/regions"].includes(config.url ?? "")
  ) {
    config.headers.delete("Authorization");
    return config;
  }
  const { isLoggedIn, accessToken, generation } = useSession.getState();
  const request = config as RetryConfig;
  request.generation ??= generation;
  if (isLoggedIn && !accessToken) await refreshOnce();
  if (request.generation !== useSession.getState().generation)
    throw new ApiError("SESSION_CHANGED", "로그인 상태가 변경되었어요.");
  const token = useSession.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // 재발급하면 Refresh 토큰이 바뀌므로 보내기 직전에 읽는다.
  if (config.url === LOGOUT)
    config.data = { refreshToken: await tokenStorage.get() };
  return config;
});

type RetryConfig = InternalAxiosRequestConfig & {
  generation?: number;
  retried?: boolean;
};

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as RetryConfig | undefined;
  const code = (error.response?.data as { code?: string } | undefined)?.code;
  if (
    (code === "TOKEN_EXPIRED" ||
      (code === "UNAUTHORIZED" && error.response?.status === 401)) &&
    config &&
    !config.retried &&
    config.headers.Authorization
  ) {
    config.retried = true;
    const current = useSession.getState();
    if (current.generation !== config.generation || !current.isLoggedIn)
      throw error;
    if (config.headers.Authorization === "Bearer " + current.accessToken)
      await refreshOnce();
    return api(config);
  }
  throw error;
});

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (isAxiosError(error)) {
    const body = error.response?.data as
      { code?: string; message?: string } | undefined;
    if (body?.message)
      return new ApiError(body.code ?? "UNKNOWN", body.message);
    if (!error.response) {
      return new ApiError(
        "NETWORK",
        "네트워크 연결을 확인하고 다시 시도해 주세요.",
      );
    }
  }
  return new ApiError("SERVER", "잠시 후 다시 시도해 주세요.");
}
