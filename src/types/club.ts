import type { Region, Sport } from "@/types/meeting";

// 클럽 API 계약: own-docs/contracts/api/09-club.md

/** LEADER 클럽장, STAFF 운영진, MEMBER 멤버 */
export type ClubRole = "LEADER" | "STAFF" | "MEMBER";

/** INSTANT 바로 가입, APPROVAL 승인 후 가입 */
export type ClubJoinType = "INSTANT" | "APPROVAL";

export type CreateClubRequest = Pick<
  ClubSummary,
  | "name"
  | "sport"
  | "sportOther"
  | "region"
  | "capacity"
  | "joinType"
  | "imageUrl"
> & { description: string | null };

// PATCH에서 소개와 사진 삭제는 빈 문자열, 미변경은 필드 생략.
export type UpdateClubRequest = Partial<
  Pick<ClubSummary, "name" | "region" | "capacity" | "joinType"> & {
    description: string;
    imageUrl: string;
  }
>;

/** 목록·카드용 클럽. memberCount와 capacity는 클럽장을 포함한다 */
export interface ClubSummary {
  clubId: number;
  name: string;
  sport: Sport;
  sportOther: string | null;
  region: Region;
  imageUrl: string | null;
  memberCount: number;
  capacity: number;
  joinType: ClubJoinType;
}

export interface ClubJoinRequest {
  requestId: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "CANCELLED";
  createdAt: string;
  expiresAt: string;
}

export interface ClubDetail extends ClubSummary {
  description: string | null;
  leader: { userId: number; nickname: string; profileImageUrl: string | null };
  /** 로그인 안 했으면 null, 멤버가 아니면 NONE */
  myRole: ClubRole | "NONE" | null;
  /** 대기 중인 내 가입 신청 */
  myJoinRequest: ClubJoinRequest | null;
  /** 로그인 안 했거나, 이미 멤버거나, 신청 중이면 null */
  joinable: {
    available: boolean;
    reason: "CLUB_FULL" | "CLUB_KICKED" | null;
  } | null;
  createdAt: string;
}

export interface ClubListParams {
  q?: string;
  /** 시·군·구 코드. 여러 개는 쉼표로 */
  region?: string;
  /** 종목 코드. 여러 개는 쉼표로 */
  sport?: string;
  page?: number;
  size?: number;
}

/** 내 클럽 한 줄. JOINED면 joinedAt이, PENDING이면 joinRequest가 있다 */
export interface MyClubItem {
  club: ClubSummary;
  myRole: ClubRole | "NONE";
  joinedAt: string | null;
  joinRequest: ClubJoinRequest | null;
}

/** 멤버 목록 한 줄. 클럽 멤버만 본다 */
export interface ClubMember {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  role: ClubRole;
  joinedAt: string;
}

/** 대기 중인 가입 신청. 클럽장과 운영진만 본다 */
export interface ClubApplicant {
  requestId: number;
  user: { userId: number; nickname: string; profileImageUrl: string | null };
  createdAt: string;
  expiresAt: string;
}

/** 강퇴 목록 한 줄. 풀어 줄 때까지 다시 가입할 수 없다 */
export interface KickedMember {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  kickedAt: string;
}

/** POST /v1/clubs/{clubId}/members 응답. 화면은 joinType이 아니라 result를 보고 다음 상태를 정한다 */
export interface ClubJoinResult {
  clubId: number;
  result: "JOINED" | "REQUESTED";
  myRole: ClubRole | "NONE";
  joinRequest: ClubJoinRequest | null;
}
