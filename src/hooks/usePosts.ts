import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import { getFollowingPosts, getHostedPosts, getPosts } from "@/api/meetings";
import { useSession } from "@/stores/session";
import type { PostListParams } from "@/types/meeting";

// 홈·탐색·모임 상세는 다른 화면 아래에 계속 떠 있다. 다시 돌아왔을 때 새 글과 바뀐 인원을 받아 온다.
export function useRefetchOnFocus(refetch: () => unknown) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      refetch();
    }, [refetch]),
  );
}

/** 모집글 목록·검색. 끝까지 내리면 fetchNextPage로 다음 쪽을 이어 받는다 */
export function usePosts(params: PostListParams) {
  const query = useInfiniteQuery({
    queryKey: ["posts", "list", params],
    queryFn: ({ pageParam }) => getPosts({ ...params, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
  useRefetchOnFocus(query.refetch);

  // 쪽을 넘기는 사이에 새 글이 올라오면 같은 글이 두 쪽에 걸쳐 온다. 한 번만 보여준다.
  const all = query.data?.pages.flatMap((page) => page.content) ?? [];
  const posts = [...new Map(all.map((post) => [post.postId, post])).values()];
  const total = query.data?.pages.at(-1)?.totalElements ?? 0;

  return { ...query, posts, total };
}

/** 팔로우한 사람들의 모집글. 로그인하지 않았으면 부르지 않는다 */
export function useFollowingPosts(size: number) {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const query = useQuery({
    queryKey: ["posts", "following", size],
    queryFn: () => getFollowingPosts({ size }),
    enabled: isLoggedIn,
  });
  useRefetchOnFocus(query.refetch);

  return { ...query, posts: query.data?.content ?? [] };
}

/** 그 사람이 주최한 모임. 끝까지 내리면 fetchNextPage로 다음 쪽을 이어 받는다 */
export function useHostedPosts(userId: number | undefined) {
  const query = useInfiniteQuery({
    queryKey: ["posts", "hosted", userId],
    queryFn: ({ pageParam }) => getHostedPosts(userId!, { page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    enabled: Number.isInteger(userId),
  });

  const all = query.data?.pages.flatMap((page) => page.content) ?? [];
  const posts = [...new Map(all.map((post) => [post.postId, post])).values()];

  return { ...query, posts };
}
