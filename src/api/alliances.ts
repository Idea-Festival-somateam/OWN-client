import { api, USE_MOCK } from "@/api/client";
import { mockAlliances } from "@/api/mockAlliances";
import type { Alliance, AllianceRequest } from "@/types/alliance";
import type { PageResponse } from "@/types/meeting";

// 클럽 연합 (own-docs contracts/api/09-club.md). clubId는 늘 내가 클럽장인 클럽이다.

/** 맺은 연합. 최근 순 */
export async function getAlliances(
  clubId: number,
  page = 0,
  size = 50,
): Promise<PageResponse<Alliance>> {
  if (USE_MOCK) return mockAlliances.list(clubId);
  const { data } = await api.get<PageResponse<Alliance>>(
    `/v1/clubs/${clubId}/alliances`,
    { params: { page, size } },
  );
  return data;
}

const requests =
  (direction: "RECEIVED" | "SENT") =>
  async (
    clubId: number,
    page = 0,
    size = 50,
  ): Promise<PageResponse<AllianceRequest>> => {
    if (USE_MOCK) return mockAlliances.requests(clubId, direction);
    const { data } = await api.get<PageResponse<AllianceRequest>>(
      `/v1/clubs/${clubId}/alliance-requests`,
      { params: { direction, page, size } },
    );
    return data;
  };

/** 받은 요청. 대기 중인 것만 온다 */
export const getReceivedAllianceRequests = requests("RECEIVED");
/** 보낸 요청. 거절과 만료도 여기에서만 알 수 있다 */
export const getSentAllianceRequests = requests("SENT");

export async function requestAlliance(clubId: number, targetClubId: number) {
  if (USE_MOCK) return mockAlliances.request(clubId, targetClubId);
  await api.post(`/v1/clubs/${clubId}/alliance-requests`, { targetClubId });
}

export async function decideAllianceRequest(
  clubId: number,
  requestId: number,
  decision: "accept" | "reject",
) {
  if (USE_MOCK) return mockAlliances.decide(clubId, requestId, decision);
  await api.post(
    `/v1/clubs/${clubId}/alliance-requests/${requestId}/${decision}`,
  );
}

/** 연합 풀기. 두 클럽장 중 누구든 언제든 할 수 있다 */
export async function endAlliance(clubId: number, allianceId: number) {
  if (USE_MOCK) return mockAlliances.end(clubId, allianceId);
  await api.delete(`/v1/clubs/${clubId}/alliances/${allianceId}`);
}
