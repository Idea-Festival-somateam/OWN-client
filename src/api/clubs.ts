import { api, USE_MOCK } from "@/api/client";
import { mockClubs } from "@/api/mockClubs";
import { Platform } from "react-native";
import type { Photo } from "@/utils/pickPhoto";
import type {
  ClubDetail,
  ClubListParams,
  ClubSummary,
  CreateClubRequest,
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
