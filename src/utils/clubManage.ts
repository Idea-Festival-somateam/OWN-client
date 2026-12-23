import type { ClubDetail, ClubMember } from "@/types/club";

export type MemberAction = "assign" | "unassign" | "transfer" | "kick";

/** 이 멤버에게 내가 할 수 있는 일 (PRD v2 10장 권한표). 없으면 빈 배열이다 */
export function memberActions(
  myRole: ClubDetail["myRole"],
  target: ClubMember["role"],
): MemberAction[] {
  if (target === "LEADER") return [];
  if (myRole === "LEADER")
    return [target === "STAFF" ? "unassign" : "assign", "transfer", "kick"];
  return myRole === "STAFF" && target === "MEMBER" ? ["kick"] : [];
}

/** 12월 28일 */
export function monthDay(iso: string) {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}
