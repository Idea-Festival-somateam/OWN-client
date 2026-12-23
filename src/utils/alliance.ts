import type { AllianceRequest } from "@/types/alliance";

/**
 * 보낸 요청 중 화면에 보일 것. 최근에 보낸 순으로 와서 클럽마다 처음 나온 것이 지금 상태다.
 * 수락된 요청은 연합 목록에 나오거나 이미 풀린 것이라 뺀다.
 */
export function latestSent(requests: AllianceRequest[]) {
  const seen = new Set<number>();
  return requests.filter(({ club, status }) => {
    if (seen.has(club.clubId)) return false;
    seen.add(club.clubId);
    return status !== "ACCEPTED";
  });
}
