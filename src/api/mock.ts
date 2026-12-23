import { ApiError } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";
import type { AuthResponse, SignupRequest, Term } from "@/types/user";

// 서버 주소(EXPO_PUBLIC_API_URL)가 없을 때 쓰는 가짜 서버. 앱을 새로고침하면 초기화된다.
type User = SignupRequest & { userId: number; onboardingCompleted: boolean };

const users: User[] = [];
let lastLogin: User | null = null;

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

const checkPassword = (password: string) => {
  if (!lastLogin) throw new ApiError("UNAUTHORIZED", "다시 로그인해 주세요.");
  if (lastLogin.password !== password)
    throw new ApiError("PASSWORD_MISMATCH", "비밀번호가 일치하지 않아요.");
  return lastLogin;
};

export const mockAuth = {
  isNicknameAvailable: async (nickname: string) =>
    !users.some((u) => u.nickname.toLowerCase() === nickname.toLowerCase()),
  terms: async (): Promise<Term[]> => [
    {
      termsCode: "SERVICE",
      version: 1,
      title: "서비스 이용약관",
      required: true,
      url: "",
    },
    {
      termsCode: "PRIVACY",
      version: 1,
      title: "개인정보 수집·이용 동의",
      required: true,
      url: "",
    },
  ],
  signup: async (body: SignupRequest) => {
    if (
      users.some(
        (u) => u.nickname.toLowerCase() === body.nickname.toLowerCase(),
      )
    ) {
      throw new ApiError("NICKNAME_DUPLICATED", "이미 쓰고 있는 닉네임이에요.");
    }
    const user = {
      ...body,
      userId: users.length + 1,
      onboardingCompleted: false,
    };
    users.push(user);
    return respond(user);
  },
  login: async (nickname: string, password: string) => {
    const user = users.find(
      (u) => u.nickname === nickname && u.password === password,
    );
    if (!user)
      throw new ApiError("LOGIN_FAILED", "닉네임 또는 비밀번호가 맞지 않아요.");
    return respond(user);
  },
  changePassword: async (current: string, next: string) => {
    checkPassword(current).password = next;
  },
  withdraw: async (password: string) => {
    users.splice(users.indexOf(checkPassword(password)), 1);
    lastLogin = null;
  },
  completeOnboarding: async () => {
    if (lastLogin) lastLogin.onboardingCompleted = true;
  },
};
