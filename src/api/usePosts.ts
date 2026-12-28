import type { Sport } from "@/types/user";
import { useQuery } from "@tanstack/react-query";
import { getSports, getMeetingDetail } from "./meetings";
import type { PostSummary, SportOption } from "@/types/meeting";
import { useSession } from "@/stores/session";
import { useRegions } from "@/hooks/useRegions";
import {
  conditionsLabel,
  formatDay,
  formatRange,
  sportLabel,
} from "@/utils/post";
function card(p: PostSummary, region: string, sports?: SportOption[]) {
  return {
    author: p.author.nickname,
    id: String(p.postId),
    title: p.title,
    category:
      p.sportOther ||
      sports?.find((s) => s.code === p.sport)?.name ||
      sportLabel(p.sport),
    date: formatDay(p.startAt),
    time: formatRange(p.startAt, p.endAt),
    location: `${region} ${p.place}`.trim(),
    conditions: conditionsLabel(p.conditions),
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
  const { labelOf } = useRegions();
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
          ...card(p, labelOf(p.region), sports.data),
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
export function useSportOptions() {
  const q = useSports();
  return {
    ...q,
    options: (q.data ?? [])
      .filter((s) => s.code !== "OTHER")
      .map((s) => ({ code: s.code as Sport, label: s.name })),
  };
}
