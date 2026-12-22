import { savePreferences } from "./profile";
import { api, USE_MOCK } from "@/api/client";
import { mockAuth } from "@/api/mock";
import { mockProfile } from "@/api/mockProfile";
import type {
  AuthResponse,
  Region,
  SignupRequest,
  SportLevel,
  Term,
} from "@/types/user";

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
  throw new Error("약관 조회 API가 제공되지 않아요.");
}

export async function signup(body: SignupRequest): Promise<AuthResponse> {
  if (USE_MOCK) return mockAuth.signup(body);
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
