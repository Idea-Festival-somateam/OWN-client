import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useRef, useState } from "react";

import {
  getAlliances,
  getReceivedAllianceRequests,
  getSentAllianceRequests,
} from "@/api/alliances";
import { toApiError, type ApiError } from "@/api/client";
import {
  getClubJoinRequests,
  getClubMembers,
  getKickedMembers,
} from "@/api/clubs";
import { getReleaseRequests } from "@/api/moderation";
import { useSession } from "@/stores/session";
import type { PageResponse } from "@/types/meeting";

const LOADERS = {
  members: getClubMembers,
  requests: getClubJoinRequests,
  kicked: getKickedMembers,
  alliances: getAlliances,
  allianceReceived: getReceivedAllianceRequests,
  allianceSent: getSentAllianceRequests,
  releases: getReleaseRequests,
};
type Kind = keyof typeof LOADERS;
type Item<K extends Kind> = Awaited<
  ReturnType<(typeof LOADERS)[K]>
>["content"][number];

// 앞부분이 클럽 상세의 키와 같아서 ["club", id]를 새로 받으면 목록도 같이 새로 받는다.
const listKey = (clubId: number, kind: Kind, generation: number) => [
  "club",
  clubId,
  kind,
  generation,
];

/** 멤버, 가입 신청(requests), 강퇴, 연합, 타임아웃 해제 요청(releases) 목록 */
export function useClubList<K extends Kind>(
  clubId: number,
  kind: K,
  enabled = true,
) {
  const generation = useSession((s) => s.generation);
  const load = LOADERS[kind] as (
    id: number,
    page: number,
  ) => Promise<PageResponse<Item<K>>>;
  const query = useInfiniteQuery({
    queryKey: listKey(clubId, kind, generation),
    initialPageParam: 0,
    queryFn: ({ pageParam }) => load(clubId, pageParam),
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    enabled,
    retry: false,
  });
  return {
    query,
    items: query.data?.pages.flatMap((page) => page.content) ?? [],
    total: query.data?.pages[0]?.totalElements,
  };
}

/**
 * 관리 버튼 하나의 요청. 한 번에 하나만 보내고, 끝나면 클럽 상세와 목록을 새로 받는다.
 * 실패해도 새로 받는다. 그 사이에 다른 운영진이 처리했거나 내 역할이 바뀌었을 수 있다.
 */
export function useClubAction(clubId: number) {
  const cache = useQueryClient();
  const generation = useSession((s) => s.generation);
  const busy = useRef(false);
  const [error, setError] = useState<ApiError | null>(null);

  const mutation = useMutation({
    mutationFn: ({ run }: { id: string; run: () => Promise<unknown> }) => run(),
  });

  /** 성공하면 true. id는 어느 버튼이 진행 중인지 구분하는 이름이다 */
  const act = async (id: string, run: () => Promise<unknown>) => {
    if (busy.current) return false;
    busy.current = true;
    setError(null);
    try {
      await mutation.mutateAsync({ id, run });
      return true;
    } catch (e) {
      setError(toApiError(e));
      return false;
    } finally {
      busy.current = false;
      void cache.invalidateQueries({ queryKey: ["club", clubId] });
      void cache.invalidateQueries({ queryKey: ["clubs"] });
    }
  };

  /** 처리한 줄을 바로 뺀다. 새 목록이 올 때까지 남아 있으면 다시 누를 수 있다 */
  const removeFrom = <K extends Kind>(
    kind: K,
    matches: (item: Item<K>) => boolean,
  ) =>
    cache.setQueryData<InfiniteData<PageResponse<Item<K>>>>(
      listKey(clubId, kind, generation),
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            content: page.content.filter((item) => !matches(item)),
            totalElements: Math.max(0, page.totalElements - 1),
          })),
        },
    );

  return {
    act,
    removeFrom,
    error,
    clearError: () => setError(null),
    pendingId: mutation.isPending ? mutation.variables.id : null,
  };
}
