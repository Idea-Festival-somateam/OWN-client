import { ApiError, api as meetingApi, USE_MOCK } from "@/api/client";
import { mockMeetings } from "@/api/mockMeetings";

import type {
  CancelParticipationResponse,
  CancelPostRequest,
  CreatePostRequest,
  JoinPostResponse,
  MyParticipationItem,
  MyParticipationsParams,
  MyPostsParams,
  PageResponse,
  Participant,
  PostDetail,
  PostListParams,
  PostSummary,
  RegionOption,
  SportOption,
  UpdatePostRequest,
  UpdateScheduleRequest,
  UpdateScheduleResponse,
  UploadPostImageResponse,
} from "@/types/meeting";

// 운동 종목 조회
export const getSports = async (): Promise<SportOption[]> => {
  if (USE_MOCK) return mockMeetings.getSports();

  const response = await meetingApi.get("/v1/sports");
  return response.data;
};

// 지역 조회
export const getRegions = async (): Promise<RegionOption[]> => {
  if (USE_MOCK) return mockMeetings.getRegions();

  const response = await meetingApi.get("/v1/regions");
  return response.data;
};

// 모집글 목록·검색 (로그인하지 않아도 볼 수 있다)
export const getPosts = async (
  params?: PostListParams,
): Promise<PageResponse<PostSummary>> => {
  if (USE_MOCK) return mockMeetings.getPosts(params);

  const response = await meetingApi.get("/v1/posts", { params });

  return response.data;
};

// 팔로우한 사람들의 모집 중인 글 (로그인 필요)
export const getFollowingPosts = async (
  params?: Pick<PostListParams, "page" | "size">,
): Promise<PageResponse<PostSummary>> => {
  if (USE_MOCK) return mockMeetings.getFollowingPosts(params);

  const response = await meetingApi.get("/v1/posts/following", { params });

  return response.data;
};

// 그 사람이 주최한 모임. 로그인 없이 볼 수 있고, 모집 취소된 글은 빠진다.
export const getHostedPosts = async (
  userId: number,
  params?: Pick<PostListParams, "page" | "size">,
): Promise<PageResponse<PostSummary>> => {
  if (USE_MOCK) return mockMeetings.getHostedPosts(userId, params);

  const response = await meetingApi.get(`/v1/users/${userId}/hosted-posts`, {
    params,
  });

  return response.data;
};

// 내 모집글 조회
export const getMyPosts = async (
  params?: MyPostsParams,
): Promise<PageResponse<PostSummary>> => {
  if (USE_MOCK) return mockMeetings.getMyPosts(params);

  const response = await meetingApi.get("/v1/me/posts", {
    params,
  });

  return response.data;
};

// 내 참가 모임 조회
export const getMyParticipations = async (
  params?: MyParticipationsParams,
): Promise<PageResponse<MyParticipationItem>> => {
  if (USE_MOCK) return mockMeetings.getMyParticipations(params);

  const response = await meetingApi.get("/v1/me/participations", { params });

  return response.data;
};

// 모임 상세 조회
export const getMeetingDetail = async (postId: number): Promise<PostDetail> => {
  if (USE_MOCK) return mockMeetings.getMeetingDetail(postId);

  const response = await meetingApi.get(`/v1/posts/${postId}`);
  return response.data;
};

// 참가자 목록 조회
export const getMeetingParticipants = async (
  postId: number,
): Promise<Participant[]> => {
  if (USE_MOCK) {
    return mockMeetings.getMeetingParticipants(postId);
  }

  const response = await meetingApi.get(`/v1/posts/${postId}/participants`);

  return response.data;
};

// 모집글 생성
export const createMeeting = async (
  data: CreatePostRequest,
): Promise<PostDetail> => {
  // Mock 모드
  if (USE_MOCK) {
    return mockMeetings.createMeeting(data);
  }

  // 실제 서버 모드
  const response = await meetingApi.post("/v1/posts", data);

  return response.data;
};

// 모집글 수정
export const updateMeeting = async (
  postId: number,
  data: UpdatePostRequest,
): Promise<PostDetail> => {
  if (USE_MOCK) {
    throw new Error("모임 수정 Mock API는 아직 구현되지 않았습니다.");
  }

  const response = await meetingApi.patch(`/v1/posts/${postId}`, data);

  return response.data;
};

// 일정 및 장소 변경
export const updateMeetingSchedule = async (
  postId: number,
  data: UpdateScheduleRequest,
): Promise<UpdateScheduleResponse> => {
  if (USE_MOCK) {
    throw new Error("일정 변경 Mock API는 아직 구현되지 않았습니다.");
  }

  const response = await meetingApi.patch(`/v1/posts/${postId}/schedule`, data);

  return response.data;
};

// 모집 취소
export const cancelMeeting = async (
  postId: number,
  data?: CancelPostRequest,
): Promise<PostDetail> => {
  if (USE_MOCK) return mockMeetings.cancelMeeting(postId);

  const response = await meetingApi.post(
    `/v1/posts/${postId}/cancel`,
    data ?? {},
  );

  return response.data;
};

// 모집글 삭제
export async function deleteMeeting(postId: number): Promise<void> {
  if (USE_MOCK) {
    return mockMeetings.deleteMeeting(postId);
  }

  await meetingApi.delete(`/v1/posts/${postId}`);
}

// 참가 신청
export const joinMeeting = async (
  postId: number,
): Promise<JoinPostResponse> => {
  if (USE_MOCK) {
    throw new Error("참가 신청 Mock API는 아직 구현되지 않았습니다.");
  }

  const response = await meetingApi.post<JoinPostResponse>(
    `/v1/posts/${postId}/participations`,
  );
  if (
    response.data?.status !== "CONFIRMED" ||
    response.data.post?.postId !== postId
  )
    throw new ApiError(
      "JOIN_UNKNOWN",
      "내 모임에서 참가 결과를 확인해 주세요.",
    );

  return response.data;
};

// 참가 취소
export const cancelParticipation = async (
  postId: number,
): Promise<CancelParticipationResponse> => {
  if (USE_MOCK) {
    return mockMeetings.cancelParticipation(postId);
  }

  const response = await meetingApi.delete(
    `/v1/posts/${postId}/participations/me`,
  );

  return response.data;
};

// 모집글 이미지 업로드
export const uploadMeetingImage = async (file: {
  uri: string;
  name: string;
  type: string;
}): Promise<UploadPostImageResponse> => {
  if (USE_MOCK) {
    return { imageUrl: file.uri };
  }

  const formData = new FormData();

  formData.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as unknown as Blob);

  const response = await meetingApi.post("/v1/posts/images", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    // 사진은 최대 5MB라 느린 통신에서는 기본 10초로 모자란다
    timeout: 60000,
  });

  return response.data;
};
