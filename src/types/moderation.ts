// AI 검사·타임아웃 API 계약: own-docs/contracts/api/11-moderation.md

export type ModerationCategory =
  | "INSULT"
  | "HATE"
  | "SEXUAL"
  | "PERSONAL_INFO";

/** AI 검사에 걸린 글. 30일이 지나면 서버가 지운다 */
export type FlaggedContent = {
  /** COMMENT 참가자 댓글, GROUP_CHAT 단체 채팅(모임·클럽·연합) */
  source: "COMMENT" | "GROUP_CHAT";
  content: string;
  categories: ModerationCategory[];
  flaggedAt: string;
};

export type ReleaseStatus = "PENDING" | "RELEASED" | "KEPT" | "EXPIRED";

export type MyTimeout = {
  timeoutId: number;
  startedAt: string;
  until: string;
  /** 클럽장이 풀어 준 클럽 */
  releasedClubIds: number[];
  /** 이 타임아웃에서 보낸 해제 요청. 클럽마다 한 번만 보낼 수 있다 */
  releaseRequests: {
    requestId: number;
    clubId: number;
    status: ReleaseStatus;
    createdAt: string;
  }[];
};

/** 내 걸린 횟수와 타임아웃 */
export type MyModeration = {
  strikeCount: number;
  strikeResetAt: string | null;
  timeout: MyTimeout | null;
  lastFlagged: FlaggedContent[];
};

/** 클럽장이 받은 해제 요청 */
export type ReleaseRequest = {
  requestId: number;
  user: { userId: number; nickname: string; profileImageUrl: string | null };
  message: string;
  timeoutUntil: string;
  createdAt: string;
};

export type ReleaseRequestDetail = ReleaseRequest & {
  status: ReleaseStatus;
  flagged: FlaggedContent[];
};
