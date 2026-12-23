import { ApiError } from "@/api/client";
import type { FollowResult, FollowType, FollowUser } from "@/api/follows";
import type { MyProfile, UserPublic } from "@/types/user";

// 가짜 서버의 프로필. 앱을 새로고침하면 초기화된다.
const MATE: UserPublic = {
  userId: 100,
  nickname: "달리기좋아",
  profileImageUrl: null,
  bio: "퇴근 후에는 러닝, 주말엔 가끔 농구",
  regions: ["12240"],
  sports: [
    { sport: "RUNNING", level: "BEGINNER" },
    { sport: "BASKETBALL", level: "ENTRY" },
  ],
  gender: "FEMALE",
  ageGroup: 10,
};

// 내가 팔로우한 사람
const following = new Set<number>();

const profiles = new Map<number, MyProfile>();
let currentId = 0;

const current = () => {
  const me = profiles.get(currentId);
  if (!me) throw new ApiError("UNAUTHORIZED", "다시 로그인해 주세요.");
  return me;
};

export const mockProfile = {
  currentId: () => currentId,
  /** 로그인한 사용자를 바꾼다. 처음이면 빈 프로필을 만든다. */
  use: (user: { userId: number; nickname: string }) => {
    currentId = user.userId;
    if (profiles.has(currentId)) return;
    profiles.set(currentId, {
      userId: user.userId,
      nickname: user.nickname,
      profileImageUrl: null,
      bio: "",
      regions: [],
      sports: [],
      gender: null,
      ageGroup: null,
      preferredDays: [],
      preferredTimes: [],
      genderPublic: true,
      agePublic: true,
      regionPublic: true,
    });
  },
  me: async (): Promise<MyProfile> => ({
    ...current(),
    followerCount: 0,
    followingCount: following.size,
  }),
  update: async (patch: Partial<MyProfile>) => {
    const taken =
      patch.nickname !== undefined &&
      [MATE, ...profiles.values()].some(
        (p) =>
          p.userId !== currentId &&
          p.nickname.toLowerCase() === patch.nickname!.toLowerCase(),
      );
    if (taken)
      throw new ApiError("NICKNAME_DUPLICATED", "이미 쓰고 있는 닉네임이에요.");
    profiles.set(currentId, { ...current(), ...patch });
  },
  user: async (userId: number): Promise<UserPublic> => {
    const isFollowing = following.has(userId);
    const follows = { isFollowing, followerCount: isFollowing ? 1 : 0 };
    if (userId === MATE.userId) return { ...MATE, ...follows };
    const found = profiles.get(userId);
    if (!found)
      throw new ApiError("USER_NOT_FOUND", "찾을 수 없는 사용자예요.");
    return {
      ...found,
      ...follows,
      gender: found.genderPublic ? found.gender : null,
      ageGroup: found.agePublic ? found.ageGroup : null,
      regions: found.regionPublic ? found.regions : [],
    };
  },
  setFollow: async (userId: number, on: boolean): Promise<FollowResult> => {
    if (on) following.add(userId);
    else following.delete(userId);
    return { following: on, followerCount: on ? 1 : 0 };
  },
  follows: async (userId: number, type: FollowType): Promise<FollowUser[]> => {
    const ids =
      userId === currentId
        ? type === "followings"
          ? [...following]
          : []
        : type === "followers" && following.has(userId)
          ? [currentId]
          : [];
    return Promise.all(
      ids.map(async (id) => {
        const user = await mockProfile.user(id);
        return {
          userId: id,
          nickname: user.nickname,
          profileImageUrl: user.profileImageUrl,
          isFollowing: following.has(id),
        };
      }),
    );
  },
};
