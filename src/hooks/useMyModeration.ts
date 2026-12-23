import { useQuery } from "@tanstack/react-query";

import { getMyModeration } from "@/api/moderation";
import { useSession } from "@/stores/session";

/** 내 걸린 횟수와 타임아웃. 바뀌면 ["moderation"]을 새로 받게 한다 */
export function useMyModeration() {
  const { isLoggedIn, generation } = useSession();
  return useQuery({
    queryKey: ["moderation", generation],
    queryFn: getMyModeration,
    enabled: isLoggedIn,
    retry: false,
  });
}
