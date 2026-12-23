import { api, USE_MOCK } from "@/api/client";
import type { PageResponse } from "@/types/meeting";
import { useSession } from "@/stores/session";
import { useQuery } from "@tanstack/react-query";

export interface PostingClub {
  clubId: number;
  name: string;
  sport: string;
  sportOther: string | null;
}
type Membership = {
  club: PostingClub;
  myRole: "LEADER" | "STAFF" | "MEMBER" | "NONE";
};
export const mockPostingClub: PostingClub = {
  clubId: 2,
  name: "북구 셔틀콕",
  sport: "BADMINTON",
  sportOther: null,
};

async function loadPostingClubs() {
  if (USE_MOCK) return [mockPostingClub];
  const clubs: PostingClub[] = [];
  for (let page = 0; ; page++) {
    const { data } = await api.get<PageResponse<Membership>>("/v1/me/clubs", {
      params: { status: "JOINED", page, size: 20 },
    });
    for (const item of data.content)
      if (item.myRole === "LEADER" || item.myRole === "STAFF")
        clubs.push(item.club);
    if (!data.hasNext) return clubs;
  }
}

export function usePostingClubs(enabled: boolean) {
  const generation = useSession((s) => s.generation);
  return useQuery({
    queryKey: ["posting-clubs", generation],
    queryFn: loadPostingClubs,
    enabled,
    retry: false,
  });
}

export async function getPostRole(id: number) {
  if (USE_MOCK) return id === mockPostingClub.clubId ? "LEADER" : "NONE";
  const { data } = await api.get<Pick<Membership, "myRole">>("/v1/clubs/" + id);
  return data.myRole;
}

export function usePostRole(id?: number) {
  const generation = useSession((s) => s.generation);
  const loggedIn = useSession((s) => s.isLoggedIn);
  return useQuery({
    queryKey: ["post-club-role", generation, id],
    queryFn: () => getPostRole(id!),
    enabled: loggedIn && !!id,
    retry: false,
  }).data;
}
