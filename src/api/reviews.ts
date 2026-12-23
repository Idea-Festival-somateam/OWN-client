import { api } from "@/api/client";
import type { Level, Sport } from "@/types/user";

export const attendanceLabels = {
  PRESENT: "출석",
  LATE: "지각",
  EXCUSED: "연락 후 불참",
  NO_SHOW: "노쇼",
};
export type Player = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  attendance: keyof typeof attendanceLabels;
};
export function attended(player: Player) {
  return player.attendance === "PRESENT" || player.attendance === "LATE";
}
export type Review = {
  levelComparison: "LOWER" | "SAME" | "HIGHER" | null;
  performance: number | null;
  comment: string | null;
};
export type Target = Player & { ownLevel: Level | null; review: Review | null };
export type Reviews = {
  sport: Sport;
  sportOther: string | null;
  deadlineAt: string;
  open: boolean;
  mvpVoteUserId: number | null;
  targets: Target[];
};
export type Result = Player & {
  performanceAverage: number | null;
  levelComparison: { higher: number; same: number; lower: number };
  comments: string[] | null;
};
export type Results = {
  finalized: boolean;
  reviewDeadlineAt: string | null;
  mvps: Pick<Player, "userId" | "nickname">[];
  participants: Result[];
};

export async function getReviews(id: number) {
  return (await api.get<Reviews>(`/v1/posts/${id}/reviews`)).data;
}
export async function getResults(id: number) {
  return (await api.get<Results>(`/v1/posts/${id}/results`)).data;
}
export async function saveReview(id: number, target: Target, draft: Review) {
  const body: Review = {
    levelComparison:
      attended(target) && target.ownLevel ? draft.levelComparison : null,
    performance: attended(target) ? draft.performance : null,
    comment: draft.comment?.trim() || null,
  };
  return (
    await api.put<Target>(`/v1/posts/${id}/reviews/${target.userId}`, body)
  ).data;
}
export async function deleteComment(id: number, userId: number) {
  await api.delete(`/v1/posts/${id}/reviews/${userId}/comment`);
}
export async function vote(id: number, userId: number | null) {
  return (
    await api.put<{ mvpVoteUserId: number | null }>(
      `/v1/posts/${id}/mvp-vote`,
      { userId },
    )
  ).data;
}
