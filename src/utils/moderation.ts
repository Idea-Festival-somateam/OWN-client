import type { ApiError } from "@/api/client";
import type {
  FlaggedContent,
  ModerationCategory,
  MyModeration,
} from "@/types/moderation";

const CATEGORIES: Record<ModerationCategory, string> = {
  INSULT: "욕설·모욕",
  HATE: "비하",
  SEXUAL: "성적인 내용",
  PERSONAL_INFO: "개인정보·사적 접근",
};
export const SOURCES: Record<FlaggedContent["source"], string> = {
  COMMENT: "참가자 댓글",
  GROUP_CHAT: "단체 채팅",
};

/** 걸린 항목을 겹치지 않게 이어 쓴다 */
export function categoryText(flagged: Pick<FlaggedContent, "categories">[]) {
  const codes = new Set(flagged.flatMap((f) => f.categories));
  return [...codes].map((c) => CATEGORIES[c] ?? "부적절한 말").join(", ");
}

const MINUTE = 60 * 1000;

/** 23시간 42분 남음. 24시간이 넘으면 '6일 3시간 남음' */
export function remainingText(until: string, now: number) {
  // now는 30초마다 바뀌어 조금 늦을 수 있다. 올리면 24시간이 1일로 보이므로 내린다.
  const minutes = Math.max(1, Math.floor((Date.parse(until) - now) / MINUTE));
  const hours = Math.floor(minutes / 60);
  const parts =
    minutes > 24 * 60
      ? [`${Math.floor(hours / 24)}일`, hours % 24 && `${hours % 24}시간`]
      : [hours && `${hours}시간`, minutes % 60 && `${minutes % 60}분`];
  return `${parts.filter(Boolean).join(" ")} 남음`;
}

/** 24시간, 7일, 30일 */
export function timeoutLength(startedAt: string, until: string) {
  const hours = Math.round(
    (Date.parse(until) - Date.parse(startedAt)) / (60 * MINUTE),
  );
  return hours <= 24 ? `${hours}시간` : `${Math.round(hours / 24)}일`;
}

/** 댓글이 걸렸을 때 입력창 아래에 쓰는 말 (CONTENT_FLAGGED의 details) */
export function flaggedCommentText({ details }: ApiError) {
  const found: unknown[] = Array.isArray(details) ? details : [];
  const text = categoryText(
    (found as { field: string; reason: ModerationCategory }[])
      .filter((d) => d.field === "comment")
      .map((d) => ({ categories: [d.reason] })),
  );
  return text ? `${text}에 해당하는 말이 있어요.` : "쓸 수 없는 표현이 있어요.";
}

/** 다음에 걸리면 받는 타임아웃 (PRD v2 BR-79) */
const nextTimeout = (count: number) =>
  count <= 1 ? "24시간" : count === 2 ? "7일" : "30일";

/** 타임아웃이 아닐 때의 경고 안내. 걸린 적이 없으면 null */
export function strikeNotice({ strikeCount }: MyModeration) {
  if (strikeCount < 1) return null;
  return {
    title:
      strikeCount === 1
        ? "1번째 경고예요"
        : `지금까지 ${strikeCount}번 걸렸어요`,
    body: `한 번 더 걸리면 ${nextTimeout(strikeCount)} 동안 댓글과 채팅을 쓸 수 없어요.\n30일 동안 걸리지 않으면 횟수가 0이 돼요.`,
  };
}
