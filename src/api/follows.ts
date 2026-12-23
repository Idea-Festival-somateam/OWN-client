import { api, USE_MOCK } from "@/api/client";

// 팔로우 목록 API.
//  GET /v1/users/{userId}/followers    나를 팔로우한 사람 (커서)
//  GET /v1/users/{userId}/followings   내가 팔로우한 사람 (커서)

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

export async function getFollows(
  userId: number,
  type: FollowType,
  cursor: string | null,
): Promise<FollowUserPage> {
  // 가짜 서버에는 팔로우 기능이 없어 항상 비어 있다.
  if (USE_MOCK) return { content: [], nextCursor: null, hasNext: false };
  const { data } = await api.get<FollowUserPage>(
    `/v1/users/${userId}/${type}`,
    { params: { cursor: cursor ?? undefined } },
  );
  return data;
}
