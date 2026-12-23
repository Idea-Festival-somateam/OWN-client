import type { Sport } from "@/types/user";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "./client";
import { getSports, getMeetingDetail } from "./meetings";
import type { PostSummary, PageResponse, SportOption } from "@/types/meeting";
import { useSession } from "@/stores/session";
function card(p: PostSummary, sports?: SportOption[]) {
  return {
    author: p.author.nickname,
    id: String(p.postId),
    title: p.title,
    category:
      p.sportOther || sports?.find((s) => s.code === p.sport)?.name || p.sport,
    date: p.startAt.slice(0, 10),
    time: [p.startAt, p.endAt].map((t) => t.slice(11, 16)).join(" – "),
    location: p.place,
    members: p.confirmedCount + " / " + p.capacity + "명",
    remaining: p.capacity - p.confirmedCount + "자리 남음",
    tag: p.capacity - p.confirmedCount === 1 ? "마감 임박" : "",
  };
}
export function useSports() {
  return useQuery({
    queryKey: ["sports"],
    queryFn: getSports,
    staleTime: 3600000,
  });
}
export function usePost(id: string) {
  const sports = useSports();
  const loggedIn = useSession((s) => s.isLoggedIn);
  const generation = useSession((s) => s.generation);
  const query = useQuery({
    queryKey: ["post", id, loggedIn, generation],
    queryFn: () => getMeetingDetail(Number(id)),
    enabled: Number.isSafeInteger(Number(id)) && Number(id) > 0,
    retry: false,
  });
  const p = query.data;
  return {
    query,
    meeting: p
      ? {
          ...card(p, sports.data),
          host: p.author.nickname,
          imageUrls: p.imageUrls,
          description: p.description,
          status: p.status,
          myParticipation: p.myParticipation,
          chatRoomId: p.chatRoomId,
        }
      : undefined,
  };
}
export function usePosts(
  search: string,
  category: string,
  filters: Record<string, string | undefined> = {},
  following = false,
) {
  const sports = useSports();
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const sport = sports.data?.find((s) => s.name === category)?.code;
  const signedIn = useSession((s) => s.isLoggedIn);
  const feed = useInfiniteQuery({
    enabled: (!following || signedIn) && (category === "전체" || !!sport),
    queryKey: ["posts", q, sport, filters, following],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) =>
      (
        await api.get<PageResponse<PostSummary>>(
          following ? "/v1/posts/following" : "/v1/posts",
          {
            signal,
            params: { ...filters, q: q || undefined, sport, page: pageParam },
          },
        )
      ).data,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    retry: 1,
  });
  return {
    feed,
    categories: ["전체", ...(sports.data ?? []).map((s) => s.name)],
    filteredMeetings:
      feed.data?.pages.flatMap((page) =>
        page.content.map((post) => card(post, sports.data)),
      ) ?? [],
  };
}
export function useSportOptions() {
  const q = useSports();
  return {
    ...q,
    options: (q.data ?? [])
      .filter((s) => s.code !== "OTHER")
      .map((s) => ({ code: s.code as Sport, label: s.name })),
  };
}
