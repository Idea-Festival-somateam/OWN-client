import { useMutation, useQueryClient } from "@tanstack/react-query";

import { setFollow } from "@/api/follows";
import type { UserPublic } from "@/types/user";

/** 팔로우와 팔로우 취소. 성공하면 프로필의 버튼과 팔로워 수가 바로 바뀐다 */
export function useFollow(userId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (following: boolean) => setFollow(userId, following),
    onSuccess: ({ following, followerCount }) => {
      queryClient.setQueryData<UserPublic>(
        ["user", userId],
        (old) => old && { ...old, isFollowing: following, followerCount },
      );
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["follows"] });
      queryClient.invalidateQueries({ queryKey: ["posts", "following"] });
    },
  });
}
