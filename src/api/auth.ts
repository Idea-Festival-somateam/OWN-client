import { api, USE_MOCK } from "@/api/client";
import { mockAuth } from "@/api/mock";
import { mockProfile } from "@/api/mockProfile";
import { savePreferences } from "@/api/profile";
import type {
  AuthResponse,
  Region,
  SignupRequest,
  SportLevel,
} from "@/types/user";

// 닉네임+비밀번호 방식. 서버 문서(Swagger)도 같은 방식이다.
// 재발급(reissue)은 client.ts에 있다.
// 서버는 사용자를 토큰에서만 알아낸다. userId·viewerId 쿼리는 보내지 않는다.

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

// 서버 가입 요청에는 닉네임과 비밀번호만 보낸다.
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
  const { data } = await api.post<AuthResponse>("/v1/auth/signup", {
    nickname: body.nickname,
    password: body.password,
  });
  return data;
}

export async function login(
  nickname: string,
  password: string,
): Promise<AuthResponse> {
  if (USE_MOCK) return mockAuth.login(nickname, password);
  const { data } = await api.post<AuthResponse>("/v1/auth/login", {
    nickname,
    password,
  });
  return data;
}

export async function logout() {
  if (USE_MOCK) return;
  // refreshToken은 client.ts가 보내기 직전에 최신 값으로 넣는다.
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
