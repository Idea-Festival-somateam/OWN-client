import { api, chatApi, USE_CHAT_MOCK, USE_MOCK } from "@/api/client";
import { mockChat } from "@/api/mockChat";
import { mockClubs } from "@/api/mockClubs";
import { Platform } from "react-native";
import type { Photo } from "@/utils/pickPhoto";
import type {
  ClubApplicant,
  ClubDetail,
  ClubJoinResult,
  ClubListParams,
  ClubMember,
  ClubSummary,
  CreateClubRequest,
  KickedMember,
  UpdateClubRequest,
  MyClubItem,
} from "@/types/club";
import type { PageResponse } from "@/types/meeting";

// 클럽 API (own-docs/contracts/api/09-club.md). 클럽 화면들이 같이 쓴다.

/** 클럽 목록·이름 검색. 로그인하지 않아도 볼 수 있다 */
export async function getClubs(
  params: ClubListParams = {},
): Promise<PageResponse<ClubSummary>> {
  if (USE_MOCK) return mockClubs.list(params);
  const { data } = await api.get<PageResponse<ClubSummary>>("/v1/clubs", {
    params,
  });
  return data;
}

/** 관심 종목·활동 지역에 맞는 클럽 (회원) */
export async function getRecommendedClubs(
  page = 0,
  size = 20,
): Promise<PageResponse<ClubSummary>> {
  if (USE_MOCK) return mockClubs.recommended(page, size);
  const { data } = await api.get<PageResponse<ClubSummary>>(
    "/v1/clubs/recommended",
    { params: { page, size } },
  );
  return data;
}

/** 내 클럽. JOINED 가입한 클럽, PENDING 신청 중인 클럽 (회원) */
export async function getMyClubs(
  status: "JOINED" | "PENDING",
  page = 0,
  size = 20,
): Promise<PageResponse<MyClubItem>> {
  if (USE_MOCK) return mockClubs.mine(status, page, size);
  const { data } = await api.get<PageResponse<MyClubItem>>("/v1/me/clubs", {
    params: { status, page, size },
  });
  return data;
}

/** 클럽 상세. 로그인하지 않아도 볼 수 있다 */
export async function getClub(clubId: number): Promise<ClubDetail> {
  if (USE_MOCK) return mockClubs.detail(clubId);
  const { data } = await api.get<ClubDetail>(`/v1/clubs/${clubId}`);
  return data;
}

/** 바로 가입 또는 가입 신청. 이미 멤버거나 신청 중이면 지금 상태를 준다 */
export async function joinClub(clubId: number): Promise<ClubJoinResult> {
  if (USE_MOCK) return mockClubs.join(clubId);
  const { data } = await api.post<ClubJoinResult>(
    `/v1/clubs/${clubId}/members`,
  );
  return data;
}

/** 클럽 나가기. 클럽장은 CLUB_LEADER_CANNOT_LEAVE */
export async function leaveClub(clubId: number): Promise<void> {
  if (USE_MOCK) return mockClubs.leave(clubId);
  await api.delete(`/v1/clubs/${clubId}/members/me`);
}

/** 내 가입 신청 취소. 그 사이에 처리됐으면 CLUB_JOIN_REQUEST_NOT_FOUND */
export async function cancelClubJoinRequest(clubId: number): Promise<void> {
  if (USE_MOCK) return mockClubs.cancelJoinRequest(clubId);
  await api.delete(`/v1/clubs/${clubId}/join-requests/me`);
}

type ClubRoomPage = {
  content: { roomId: number; club: { clubId: number } | null }[];
  hasNext: boolean;
  nextCursor: string | null;
};

/** 클럽 채팅방 번호. Spring은 방 번호를 모르므로 채팅 서버의 CLUB 방 목록에서 찾는다 */
export async function getClubRoomId(clubId: number): Promise<number | null> {
  if (USE_CHAT_MOCK) {
    const rooms = await mockChat.rooms();
    return rooms.find((r) => r.clubId === clubId)?.roomId ?? null;
  }
  let cursor: string | null = null;
  do {
    const response = await chatApi.get<ClubRoomPage>("/v1/chat/rooms", {
      params: { type: "CLUB", size: 50, cursor: cursor ?? undefined },
    });
    const page: ClubRoomPage = response.data;
    const room = page.content.find((r) => r.club?.clubId === clubId);
    if (room) return room.roomId;
    cursor = page.hasNext ? page.nextCursor : null;
  } while (cursor);
  return null;
}

export async function createClub(
  input: CreateClubRequest,
): Promise<ClubDetail> {
  if (USE_MOCK) return mockClubs.create(input);
  return (await api.post<ClubDetail>("/v1/clubs", input)).data;
}

export async function updateClub(
  id: number,
  changes: UpdateClubRequest,
): Promise<ClubDetail> {
  if (USE_MOCK) return mockClubs.update(id, changes);
  return (await api.patch<ClubDetail>(`/v1/clubs/${id}`, changes)).data;
}

export async function uploadClubImage(photo: Photo) {
  if (USE_MOCK) return photo.uri;
  const form = new FormData();
  const name = photo.type === "image/png" ? "club.png" : "club.jpg";
  if (Platform.OS === "web") {
    const response = await fetch(photo.uri);
    form.append("file", await response.blob(), name);
  } else {
    form.append("file", { ...photo, name } as unknown as Blob);
  }
  const { data } = await api.post<{ imageUrl: string }>(
    "/v1/clubs/images",
    form,
    {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60_000,
    },
  );
  return data.imageUrl;
}

// 아래는 클럽 관리. 권한은 서버가 요청마다 다시 확인한다.

/** 멤버 목록. 클럽장, 운영진, 멤버 순 (클럽 멤버) */
export async function getClubMembers(
  clubId: number,
  page = 0,
  size = 50,
): Promise<PageResponse<ClubMember>> {
  if (USE_MOCK) return mockClubs.members(clubId, page, size);
  const { data } = await api.get<PageResponse<ClubMember>>(
    `/v1/clubs/${clubId}/members`,
    { params: { page, size } },
  );
  return data;
}

/** 강퇴. 운영진은 일반 멤버만, 클럽장은 운영진도 내보낸다 */
export async function kickClubMember(clubId: number, userId: number) {
  if (USE_MOCK) return mockClubs.kick(clubId, userId);
  await api.delete(`/v1/clubs/${clubId}/members/${userId}`);
}

/** 대기 중인 가입 신청. 먼저 신청한 순 (클럽장·운영진) */
export async function getClubJoinRequests(
  clubId: number,
  page = 0,
  size = 50,
): Promise<PageResponse<ClubApplicant>> {
  if (USE_MOCK) return mockClubs.joinRequests(clubId, page, size);
  const { data } = await api.get<PageResponse<ClubApplicant>>(
    `/v1/clubs/${clubId}/join-requests`,
    { params: { page, size } },
  );
  return data;
}

/** 가입 승인. 정원이 차 있으면 CLUB_FULL이고 신청은 그대로 남는다 */
export async function approveClubJoinRequest(
  clubId: number,
  requestId: number,
): Promise<{ requestId: number; memberCount: number }> {
  if (USE_MOCK) return mockClubs.approve(clubId, requestId);
  const { data } = await api.post<{ requestId: number; memberCount: number }>(
    `/v1/clubs/${clubId}/join-requests/${requestId}/approve`,
  );
  return data;
}

export async function rejectClubJoinRequest(clubId: number, requestId: number) {
  if (USE_MOCK) return mockClubs.reject(clubId, requestId);
  await api.post(`/v1/clubs/${clubId}/join-requests/${requestId}/reject`);
}

/** 강퇴 목록. 최근에 강퇴한 순 (클럽장·운영진) */
export async function getKickedMembers(
  clubId: number,
  page = 0,
  size = 50,
): Promise<PageResponse<KickedMember>> {
  if (USE_MOCK) return mockClubs.kickedMembers(clubId, page, size);
  const { data } = await api.get<PageResponse<KickedMember>>(
    `/v1/clubs/${clubId}/kicked-members`,
    { params: { page, size } },
  );
  return data;
}

/** 강퇴 목록에서 풀기. 바로 멤버가 되지는 않는다 */
export async function releaseKickedMember(clubId: number, userId: number) {
  if (USE_MOCK) return mockClubs.release(clubId, userId);
  await api.delete(`/v1/clubs/${clubId}/kicked-members/${userId}`);
}

/** 운영진 지정(staff true) 또는 해제 (클럽장) */
export async function setClubStaff(
  clubId: number,
  userId: number,
  staff: boolean,
) {
  if (USE_MOCK) return mockClubs.setStaff(clubId, userId, staff);
  const path = `/v1/clubs/${clubId}/staff/${userId}`;
  await (staff ? api.put(path) : api.delete(path));
}

/** 클럽장 넘기기. 나는 일반 멤버가 된다 (클럽장) */
export async function transferClubLeader(clubId: number, userId: number) {
  if (USE_MOCK) return mockClubs.transfer(clubId, userId);
  await api.put(`/v1/clubs/${clubId}/leader`, { userId });
}

/** 해체. 끝나지 않은 모집글이나 출석·평가 기한이 남았으면 막힌다 (클럽장) */
export async function disbandClub(clubId: number) {
  if (USE_MOCK) return mockClubs.disband(clubId);
  await api.delete(`/v1/clubs/${clubId}`);
}
