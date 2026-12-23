import { api, USE_MOCK } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";

// 팔로우 API (own-docs contracts/api/02-profile.md).

export type FollowType = "followers" | "followings";

export type FollowUser = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  isFollowing: boolean;
};

export type FollowUserPage = {
  content: FollowUser[];
  nextCursor: string | null;
  hasNext: boolean;
};

export type FollowResult = { following: boolean; followerCount: number };

export async function getFollows(
  userId: number,
  type: FollowType,
  cursor: string | null,
): Promise<FollowUserPage> {
  if (USE_MOCK)
    return {
      content: await mockProfile.follows(userId, type),
      nextCursor: null,
      hasNext: false,
    };
  const { data } = await api.get<FollowUserPage>(
    `/v1/users/${userId}/${type}`,
    { params: { cursor: cursor ?? undefined } },
  );
  return data;
}

/** 승인 없이 바로 팔로우된다. 이미 그 상태여도 같은 결과가 온다 */
export async function setFollow(
  userId: number,
  following: boolean,
): Promise<FollowResult> {
  if (USE_MOCK) return mockProfile.setFollow(userId, following);
  const url = `/v1/users/${userId}/follow`;
  const { data } = await (following
    ? api.post<FollowResult>(url)
    : api.delete<FollowResult>(url));
  return data;
}
