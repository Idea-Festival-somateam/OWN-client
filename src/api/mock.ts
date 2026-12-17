import { ApiError } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";
import type { AuthResponse, EmailCode, SignupRequest, Term } from "@/types/user";

// 서버 주소(EXPO_PUBLIC_API_URL)가 없을 때 쓰는 가짜 서버. 앱을 새로고침하면 초기화된다.
export const MOCK_CODE = "123456";

type User = SignupRequest & { userId: number; onboardingCompleted: boolean };

const users: User[] = [];
let lastLogin: User | null = null;
let wrongCount = 0;
let expiresAt = 0;

const respond = (user: User): AuthResponse => {
  lastLogin = user;
  mockProfile.use(user);
  return {
    accessToken: "mock-access",
    refreshToken: "mock-refresh",
    user: {
      userId: user.userId,
      nickname: user.nickname,
      profileImageUrl: null,
      onboardingCompleted: user.onboardingCompleted,
    },
  };
};

export const mockAuth = {
  sendCode: async (email: string): Promise<EmailCode> => {
    if (users.some((u) => u.email === email)) {
      throw new ApiError("EMAIL_ALREADY_REGISTERED", "이미 가입한 이메일이에요.");
    }
    wrongCount = 0;
    expiresAt = Date.now() + 5 * 60 * 1000;
    return {
      expiresAt: new Date(expiresAt).toISOString(),
      resendAvailableAt: new Date(Date.now() + 60 * 1000).toISOString(),
    };
  },
  verifyCode: async (code: string) => {
    if (Date.now() > expiresAt) {
      throw new ApiError("CODE_EXPIRED", "인증코드가 만료됐어요.");
    }
    if (wrongCount < 5 && code === MOCK_CODE) return "mock-verification";
    wrongCount += 1;
    if (wrongCount >= 5) {
      throw new ApiError("CODE_ATTEMPTS_EXCEEDED", "인증코드를 새로 받아 주세요.");
    }
    throw new ApiError("CODE_INVALID", `인증코드가 맞지 않아요. (남은 횟수 ${5 - wrongCount}번)`);
  },
  isNicknameAvailable: async (nickname: string) => !users.some((u) => u.nickname === nickname),
  terms: async (): Promise<Term[]> => [
    { termsCode: "SERVICE", version: 1, title: "서비스 이용약관", required: true, url: "" },
    { termsCode: "PRIVACY", version: 1, title: "개인정보 수집·이용 동의", required: true, url: "" },
  ],
  signup: async (body: SignupRequest) => {
    if (users.some((u) => u.nickname === body.nickname)) {
      throw new ApiError("NICKNAME_DUPLICATED", "이미 쓰고 있는 닉네임이에요.");
    }
    const user = { ...body, userId: users.length + 1, onboardingCompleted: false };
    users.push(user);
    return respond(user);
  },
  login: async (email: string, password: string) => {
    const user = users.find((u) => u.email === email && u.password === password);
    if (!user) throw new ApiError("LOGIN_FAILED", "이메일 또는 비밀번호가 맞지 않아요.");
    return respond(user);
  },
  completeOnboarding: async () => {
    if (lastLogin) lastLogin.onboardingCompleted = true;
  },
};
