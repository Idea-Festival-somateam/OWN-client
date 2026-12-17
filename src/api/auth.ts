import { api, USE_MOCK } from "@/api/client";
import { mockAuth } from "@/api/mock";
import { mockProfile } from "@/api/mockProfile";
import type {
  AuthResponse,
  EmailCode,
  Region,
  SignupRequest,
  SportLevel,
  Term,
} from "@/types/user";

// 인증 API는 명세 '1. 회원·인증'을 따른다. 재발급(reissue)은 client.ts에 있다.

export async function sendEmailCode(email: string): Promise<EmailCode> {
  if (USE_MOCK) return mockAuth.sendCode(email);
  const { data } = await api.post<EmailCode>("/v1/auth/email-codes", { email });
  return data;
}

export async function verifyEmailCode(email: string, code: string): Promise<string> {
  if (USE_MOCK) return mockAuth.verifyCode(code);
  const { data } = await api.post<{ verificationToken: string }>("/v1/auth/email-codes/verify", {
    email,
    code,
  });
  return data.verificationToken;
}

export async function isNicknameAvailable(nickname: string): Promise<boolean> {
  if (USE_MOCK) return mockAuth.isNicknameAvailable(nickname);
  const { data } = await api.get<{ available: boolean }>("/v1/auth/nicknames/availability", {
    params: { nickname },
  });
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

export async function login(email: string, password: string): Promise<AuthResponse> {
  if (USE_MOCK) return mockAuth.login(email, password);
  const { data } = await api.post<AuthResponse>("/v1/auth/login", { email, password });
  return data;
}

export async function logout() {
  if (USE_MOCK) return;
  // refreshToken은 client.ts가 보내기 직전에 최신 값으로 넣는다.
  await api.post("/v1/auth/logout");
}

// 아래 두 개는 '2. 프로필' 명세를 받기 전까지 임시다.
export async function saveSports(sports: SportLevel[]) {
  if (USE_MOCK) return mockProfile.update({ sports });
  await api.patch("/v1/users/me", { sports });
}

export async function saveRegions(regions: Region[]) {
  if (USE_MOCK) {
    await mockProfile.update({ regions });
    return mockAuth.completeOnboarding();
  }
  await api.patch("/v1/users/me", { regions });
}
