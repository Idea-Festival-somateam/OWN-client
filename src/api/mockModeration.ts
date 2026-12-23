import { ApiError } from "@/api/client";
import type { MyModeration, ReleaseRequestDetail } from "@/types/moderation";

// 가짜 서버의 해제 요청. 내가 클럽장인 2번 클럽에 하나가 와 있다.
const ago = (hours: number) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
const requests: (ReleaseRequestDetail & { clubId: number })[] = [
  {
    clubId: 2,
    requestId: 81,
    user: { userId: 2005, nickname: "백핸드", profileImageUrl: null },
    message: "친한 사이라 장난으로 한 말이었어요.\n앞으로 조심할게요.",
    timeoutUntil: ago(-22),
    createdAt: ago(1),
    status: "PENDING",
    flagged: [
      {
        source: "GROUP_CHAT",
        content: "바보야 왜 또 늦어",
        categories: ["INSULT"],
        flaggedAt: ago(2),
      },
    ],
  },
];
const find = (clubId: number, requestId: number) => {
  const found = requests.find(
    (r) => r.clubId === clubId && r.requestId === requestId,
  );
  if (!found)
    throw new ApiError(
      "RELEASE_REQUEST_NOT_FOUND",
      "해제 요청을 찾을 수 없어요.",
    );
  return found;
};

export const mockModeration = {
  me: async (): Promise<MyModeration> => ({
    strikeCount: 0,
    strikeResetAt: null,
    timeout: null,
    lastFlagged: [],
  }),
  send: async () => {
    throw new ApiError("NOT_TIMED_OUT", "지금은 타임아웃 중이 아니에요.");
  },
  list: async (clubId: number) => {
    const content = requests.filter(
      (r) => r.clubId === clubId && r.status === "PENDING",
    );
    return {
      content,
      page: 0,
      size: 50,
      totalElements: content.length,
      totalPages: 1,
      hasNext: false,
    };
  },
  detail: async (clubId: number, requestId: number) => ({
    ...find(clubId, requestId),
  }),
  decide: async (
    clubId: number,
    requestId: number,
    decision: "release" | "keep",
  ) => {
    find(clubId, requestId).status =
      decision === "release" ? "RELEASED" : "KEPT";
  },
};
