import type { ClubSummary } from "@/types/club";

// 클럽 연합 API 계약: own-docs/contracts/api/09-club.md '연합'

/** 맺은 연합. club은 상대 클럽이다 */
export type Alliance = {
  allianceId: number;
  club: ClubSummary;
  alliedAt: string;
};

/** 연합 요청. club은 늘 상대 클럽이다 */
export type AllianceRequest = {
  requestId: number;
  club: ClubSummary;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  createdAt: string;
  expiresAt: string;
};
