import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";

import { tokenStorage } from "@/api/tokenStorage";
import { useSession } from "@/stores/session";
import type { Tokens } from "@/types/user";

export const API_URL = process.env.EXPO_PUBLIC_API_URL;
export const USE_MOCK = !API_URL;

// 채팅은 별도 서버(Nest)다. 같은 Access 토큰을 쓰고, 주소만 다르다.
export const CHAT_URL = process.env.EXPO_PUBLIC_CHAT_URL;
export const USE_CHAT_MOCK = !CHAT_URL;

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const createClient = (baseURL?: string) =>
  axios.create({ baseURL, timeout: 10000 });

export const api = createClient(API_URL);
export const chatApi = createClient(CHAT_URL);

// Refresh 토큰은 한 번 쓰면 폐기되므로 재발급 요청은 반드시 하나로 모은다.
let refreshing: Promise<void> | null = null;

async function refresh() {
  const refreshToken = await tokenStorage.get();
  if (!refreshToken) {
    await useSession.getState().signOut();
    throw new ApiError("UNAUTHORIZED", "다시 로그인해 주세요.");
  }
  try {
    const { data } = await axios.post<Tokens>(
      `${API_URL}/v1/auth/reissue`,
      { refreshToken },
      { timeout: 10000 },
    );
    await useSession.getState().signIn(data);
  } catch (error) {
    // 네트워크 오류면 로그인 상태를 유지하고, 서버가 거절했을 때만 로그아웃한다.
    if (axios.isAxiosError(error) && error.response?.status === 401) {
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

// 채팅 소켓이 만료된 토큰을 새로 받을 때 쓴다. (api/chatSocket.ts)
export const reissueToken = () => refreshOnce();

// 로그아웃은 인증이 필요하다. 나머지 /v1/auth/ 는 공개 API다.
const LOGOUT = "/v1/auth/logout";
const isPublicAuth = (url?: string) =>
  !!url?.startsWith("/v1/auth/") && url !== LOGOUT;

// 서버 문서(Swagger)가 요구하는 쿼리를 대신 붙인다.
// - 내 정보(/v1/me, /v1/me/...)와 로그아웃: userId
// - 다른 사람 프로필·팔로워·팔로잉 조회: viewerId (나)
function addUserParams(config: InternalAxiosRequestConfig) {
  const userId = useSession.getState().userId;
  if (userId === null) return;
  const url = config.url ?? "";
  const method = (config.method ?? "get").toLowerCase();
  const needsUserId =
    url === LOGOUT || url === "/v1/me" || url.startsWith("/v1/me/");
  const needsViewerId =
    method === "get" &&
    /^\/v1\/users\/\d+(\/followers|\/followings)?$/.test(url);
  if (needsUserId) config.params = { userId, ...config.params };
  if (needsViewerId) config.params = { viewerId: userId, ...config.params };
}

type RetryConfig = InternalAxiosRequestConfig & { retried?: boolean };

// 일반 서버와 채팅 서버가 같은 토큰 규칙을 쓰도록 두 통신 도구에 똑같이 붙인다.
// userId 쿼리는 일반 서버(Spring)에만 붙인다.
function addAuth(client: AxiosInstance, sendUserId: boolean) {
  client.interceptors.request.use(async (config) => {
    // 앱을 다시 켠 직후에는 Access 토큰이 없다. 공개 API는 401을 주지 않으므로 먼저 받는다.
    const { isLoggedIn, accessToken } = useSession.getState();
    if (isLoggedIn && !accessToken && !isPublicAuth(config.url))
      await refreshOnce();
    const token = useSession.getState().accessToken;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    if (sendUserId) addUserParams(config);
    // 재발급하면 Refresh 토큰이 바뀌므로 보내기 직전에 읽는다.
    if (config.url === LOGOUT)
      config.data = { refreshToken: await tokenStorage.get() };
    return config;
  });

  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    const code = (error.response?.data as { code?: string } | undefined)?.code;
    if (
      code === "TOKEN_EXPIRED" &&
      config &&
      !config.retried &&
      !isPublicAuth(config.url)
    ) {
      config.retried = true;
      await refreshOnce();
      return client(config);
    }
    throw error;
  });
}

addAuth(api, true);
addAuth(chatApi, false);

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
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
