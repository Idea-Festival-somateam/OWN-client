import type { Attendance } from "@/types/user";

// 운동 종목
// 서버의 고정 종목 목록이 아직 확정되지 않아 string으로 정의
export type Sport = string;

// 활동 지역
// 시·군·구 행정 코드 5자리 (예: 서울 강남구 11680, 광주 북구 12300). 목록과 이름은 서버(GET /v1/regions)가 준다.
export type Region = string;

// 운동 수준
export type Level = "ENTRY" | "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

// 성별
export type Gender = "MALE" | "FEMALE";

// 모집글 상태
export type PostStatus = "OPEN" | "CLOSED" | "CANCELLED" | "ENDED";

// 모집 마감 사유
export type ClosedReason = "CAPACITY" | "DEADLINE";

// 참가 상태
export type ParticipationStatus = "CONFIRMED" | "CANCELLED";

// 나의 참가 상태
export type MyParticipation = "NONE" | "CONFIRMED" | "CANCELLED" | "AUTHOR";

// 내 참가 모임 조회 범위
export type ParticipationScope = "UPCOMING" | "PAST" | "CANCELLED";

// 운동 종목 및 지역 목록
export interface SportOption {
  code: Sport;
  name: string;
}

export interface RegionOption {
  code: Region;
  name: string;
}

// 페이지네이션
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

// 참가 조건
export type JoinScope = "MEMBERS_ONLY" | "ANYONE";
export interface PostConditions {
  levelBasis?: "SELF" | "OWN_LEVEL";
  attendanceRateMin?: 50 | 70 | 90 | null;
  levelMin: Level | null;
  levelMax: Level | null;
  gender: Gender | null;
  ageMin: number | null;
  ageMax: number | null;
}

// 작성자 정보
export interface PostAuthor {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
}

// 참가자 정보
export interface Participant extends PostAuthor {
  isAuthor: boolean;
  /** 모집글 작성자가 볼 때만 있다 */
  attendance?: Attendance | null;
}

// 모집글 목록 및 카드
export interface PostSummary {
  club?: { clubId: number; name: string } | null;
  joinScope?: JoinScope | null;
  postId: number;
  title: string;
  sport: Sport;
  sportOther: string | null;
  region: Region;
  place: string;
  startAt: string;
  endAt: string;
  deadlineAt: string;
  deadlineCustom: boolean;
  capacity: number;
  confirmedCount: number;
  status: PostStatus;
  closedReason: ClosedReason | null;
  conditions: PostConditions;
  thumbnailUrl: string | null;
  author: PostAuthor;
}

// 참가 가능 여부
export interface Joinable {
  available: boolean;
  reason: string | null;
}

// 모집글 상세
export interface PostDetail extends PostSummary {
  description: string;
  imageUrls: string[];
  participants: Participant[];
  myParticipation: MyParticipation | null;
  joinable: Joinable;
  /** 멤버만 글인데 연합 클럽 멤버라서 참가할 자격이 있으면 true */
  viaAlliance?: boolean;
  chatRoomId: number | null;
  createdAt: string;
}

// 모집글 생성 요청
export interface CreatePostRequest {
  /** 장소의 좌표. QR 출석의 300m 판정에 쓴다 */
  latitude?: number;
  longitude?: number;
  clubId?: number;
  joinScope?: JoinScope;
  title: string;
  sport: Sport;
  sportOther: string | null;
  region: Region;
  place: string;
  startAt: string;
  endAt: string;
  deadlineAt: string | null;
  capacity: number;
  conditions: PostConditions;
  imageUrls?: string[];
  description: string;
}

// 모집글 수정 요청
export interface UpdatePostRequest {
  title?: string;
  description?: string;
  capacity?: number;
  conditions?: PostConditions;
  imageUrls?: string[];
}

// 일정 및 장소 변경 요청
export interface UpdateScheduleRequest {
  latitude?: number;
  longitude?: number;
  startAt: string;
  endAt: string;
  deadlineAt: string | null;
  region: Region;
  place: string;
  reopen?: boolean | null;
}

// 일정 변경 응답
export interface UpdateScheduleResponse {
  post: PostDetail;
  reopened: boolean;
}

// 모집 취소 요청
export interface CancelPostRequest {
  reason?: string;
}

// 내 참가 모임
export interface MyParticipationItem {
  participationId: number;
  status: ParticipationStatus;
  post: PostSummary;
  chatRoomId: number | null;
}

// 참가 상태 변경 시 반환되는 모집글 정보
export interface ParticipationPost {
  postId: number;
  status: PostStatus;
  closedReason: ClosedReason | null;
  confirmedCount: number;
  capacity: number;
}

// 참가 신청 응답
export interface JoinPostResponse {
  participationId: number;
  status: "CONFIRMED";
  post: ParticipationPost;
  chatRoomId: number | null;
}

// 참가 취소 응답
export interface CancelParticipationResponse {
  status: "CANCELLED";
  post: ParticipationPost;
}

// 모집글 사진 업로드 응답
export interface UploadPostImageResponse {
  imageUrl: string;
}

// 모집글 목록·검색 조건 (GET /v1/posts)
export interface PostListParams {
  q?: string;
  sport?: string;
  region?: string;
  dateFrom?: string;
  dateTo?: string;
  level?: Level;
  status?: PostStatus | "ALL";
  sort?: "LATEST" | "START_SOON" | "REMAINING" | "DEADLINE_SOON";
  page?: number;
  size?: number;
}

// 내 모집글 조회 옵션
export interface MyPostsParams {
  status?: PostStatus;
  page?: number;
  size?: number;
}

// 내 참가 모임 조회 옵션
export interface MyParticipationsParams {
  scope?: ParticipationScope;
  page?: number;
  size?: number;
}
