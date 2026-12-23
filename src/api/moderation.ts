import { api, USE_MOCK } from "@/api/client";
import { mockModeration } from "@/api/mockModeration";
import type { PageResponse } from "@/types/meeting";
import type {
  MyModeration,
  ReleaseRequest,
  ReleaseRequestDetail,
} from "@/types/moderation";

// AI 검사·타임아웃 (own-docs contracts/api/11-moderation.md)

export async function getMyModeration(): Promise<MyModeration> {
  if (USE_MOCK) return mockModeration.me();
  return (await api.get<MyModeration>("/v1/me/moderation")).data;
}

const path = (clubId: number) => `/v1/clubs/${clubId}/timeout-release-requests`;

/** 클럽장에게 타임아웃을 풀어 달라고 요청. 타임아웃 한 번에 클럽마다 한 번만 보낸다 */
export async function sendReleaseRequest(clubId: number, message: string) {
  if (USE_MOCK) return mockModeration.send();
  await api.post(path(clubId), { message });
}

/** 대기 중인 해제 요청. 먼저 보낸 순 (클럽장) */
export async function getReleaseRequests(
  clubId: number,
  page = 0,
  size = 50,
): Promise<PageResponse<ReleaseRequest>> {
  if (USE_MOCK) return mockModeration.list(clubId);
  const { data } = await api.get<PageResponse<ReleaseRequest>>(path(clubId), {
    params: { page, size },
  });
  return data;
}

/** 해제 요청 하나와 걸린 글 원문 (클럽장) */
export async function getReleaseRequest(
  clubId: number,
  requestId: number,
): Promise<ReleaseRequestDetail> {
  if (USE_MOCK) return mockModeration.detail(clubId, requestId);
  const { data } = await api.get<ReleaseRequestDetail>(
    `${path(clubId)}/${requestId}`,
  );
  return data;
}

/** release는 풀기, keep은 그대로 두기. 정한 뒤에는 바꿀 수 없다 (클럽장) */
export async function decideReleaseRequest(
  clubId: number,
  requestId: number,
  decision: "release" | "keep",
) {
  if (USE_MOCK) return mockModeration.decide(clubId, requestId, decision);
  await api.post(`${path(clubId)}/${requestId}/${decision}`);
}
