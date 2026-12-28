import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getAttendance } from "@/api/attendance";
import { getClubMembers } from "@/api/clubs";
import { getMeetingDetail } from "@/api/meetings";
import { useSession } from "@/stores/session";
import type { PostAttendance } from "@/types/attendance";
import type { ClubMember } from "@/types/club";

/** 모집글 하나의 출석과 모집글 정보 */
export function useAttendance(postId: number, refetchInterval?: number) {
  const { isLoggedIn, generation } = useSession();
  const enabled = isLoggedIn && Number.isSafeInteger(postId) && postId > 0;
  const attendance = useQuery({
    queryKey: ["attendance", postId, generation],
    queryFn: () => getAttendance(postId),
    enabled,
    retry: false,
    refetchInterval,
  });
  const post = useQuery({
    queryKey: ["post", String(postId), "attendance", generation],
    queryFn: () => getMeetingDetail(postId),
    enabled,
    retry: false,
  });
  const clubId = post.data?.club?.clubId;
  // 이름 옆에 역할을 붙일 때만 쓴다. 못 받아도 출석은 기록할 수 있다.
  const roles = useQuery({
    queryKey: ["club", clubId, "roles", generation],
    queryFn: () => getClubRoles(clubId!),
    enabled: enabled && !!clubId,
    retry: false,
  });
  return { attendance, post, roles: roles.data };
}

async function getClubRoles(clubId: number) {
  const roles = new Map<number, ClubMember["role"]>();
  for (let page = 0; ; page++) {
    const data = await getClubMembers(clubId, page);
    for (const m of data.content) roles.set(m.userId, m.role);
    if (!data.hasNext) return roles;
  }
}

/** 출석이나 대리인을 바꾸는 요청. 실패해도 새로 받는다 (참가자나 기한이 바뀌었을 수 있다) */
export function useAttendanceAction<T>(
  postId: number,
  run: (input: T) => Promise<PostAttendance>,
) {
  const cache = useQueryClient();
  const generation = useSession((s) => s.generation);
  return useMutation({
    mutationFn: run,
    onSuccess: (data) => {
      cache.setQueryData(["attendance", postId, generation], data);
      // 저장하면 프로필의 출석률이 바로 바뀐다.
      cache.invalidateQueries({ queryKey: ["me"] });
      cache.invalidateQueries({ queryKey: ["user"] });
    },
    onError: () =>
      cache.invalidateQueries({ queryKey: ["attendance", postId] }),
  });
}
