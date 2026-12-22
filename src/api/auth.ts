import { api, USE_MOCK } from "@/api/client";
import { mockAuth } from "@/api/mock";
import { mockProfile } from "@/api/mockProfile";
import { savePreferences } from "@/api/profile";
import { useSession } from "@/stores/session";
import type {
  AuthResponse,
  Region,
  SignupRequest,
  SportLevel,
} from "@/types/user";

// 닉네임+비밀번호 방식. 서버 문서(Swagger)도 같은 방식이다.
// 재발급(reissue)은 client.ts에 있다.

// 로그인·가입 응답의 user.userId를 기억해 둔다. 이후 요청에 쿼리로 붙는다. (client.ts)
type ServerAuth = AuthResponse & { user?: { userId?: number } };

async function rememberUser(data: ServerAuth) {
  const id = data.user?.userId;
  if (typeof id === "number") await useSession.getState().setUserId(id);
}

export async function isNicknameAvailable(nickname: string): Promise<boolean> {
  if (USE_MOCK) return mockAuth.isNicknameAvailable(nickname);
  const { data } = await api.get<{ available: boolean }>(
    "/v1/auth/nicknames/availability",
    {
      params: { nickname },
    },
  );
  return data.available;
}

// 서버에서 약관이 없어졌다. 서버는 agreements를 받아도 무시하므로 빈 배열로 보낸다.
// 가짜 서버만 예전처럼 필수 약관 동의를 확인해서, 그 모양으로 채워 보낸다.
export async function signup(
  body: Pick<SignupRequest, "nickname" | "password">,
): Promise<AuthResponse> {
  if (USE_MOCK) {
    const terms = await mockAuth.terms();
    return mockAuth.signup({
      ...body,
      agreements: terms.map((t) => ({
        termsCode: t.termsCode,
        version: t.version,
        agreed: t.required,
      })),
    });
  }
  const { data } = await api.post<ServerAuth>("/v1/auth/signup", {
    ...body,
    agreements: [],
  });
  await rememberUser(data);
  return data;
}

export async function login(
  nickname: string,
  password: string,
): Promise<AuthResponse> {
  if (USE_MOCK) return mockAuth.login(nickname, password);
  const { data } = await api.post<ServerAuth>("/v1/auth/login", {
    nickname,
    password,
  });
  await rememberUser(data);
  return data;
}

export async function logout() {
  if (USE_MOCK) return;
  // refreshToken과 userId는 client.ts가 보내기 직전에 넣는다.
  await api.post("/v1/auth/logout");
}

// 처음 설정(온보딩)에서 쓴다. 저장은 프로필 명세의 PUT /v1/me/preferences다.
export async function saveSports(sports: SportLevel[]) {
  if (USE_MOCK) return mockProfile.update({ sports });
  await savePreferences({ sports });
}

export async function saveRegions(regions: Region[]) {
  if (USE_MOCK) {
    await mockProfile.update({ regions });
    return mockAuth.completeOnboarding();
  }
  await savePreferences({ regions });
}
