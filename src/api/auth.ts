import { api, USE_MOCK } from "@/api/client";
import { mockAuth } from "@/api/mock";
import { mockProfile } from "@/api/mockProfile";
import { savePreferences } from "@/api/profile";
import type {
  AuthResponse,
  Region,
  SignupRequest,
  SportLevel,
  Term,
} from "@/types/user";

// 닉네임+비밀번호 방식. 명세 '1. 회원·인증'(이메일 방식)과 달라서 서버도 맞춰야 한다.
// 재발급(reissue)은 client.ts에 있다.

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

export async function getTerms(): Promise<Term[]> {
  if (USE_MOCK) return mockAuth.terms();
  const { data } = await api.get<Term[]>("/v1/terms");
  return data;
}

export async function signup(body: SignupRequest): Promise<AuthResponse> {
  if (USE_MOCK) return mockAuth.signup(body);
  const { data } = await api.post<AuthResponse>("/v1/auth/signup", body);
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
