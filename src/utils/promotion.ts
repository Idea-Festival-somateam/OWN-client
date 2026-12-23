import type { PostDetail, UpdateScheduleRequest } from "@/types/meeting";

export function canPromote(post: PostDetail, role?: string) {
  return post.club
    ? role === "LEADER" || role === "STAFF"
    : !post.joinScope && post.myParticipation === "AUTHOR";
}
export function canExtend(post: PostDetail, now = Date.now()) {
  return (
    Date.parse(post.startAt) > now &&
    post.confirmedCount < post.capacity &&
    (post.status === "OPEN" ||
      (post.status === "CLOSED" && post.closedReason === "DEADLINE"))
  );
}
export function validDeadline(
  post: PostDetail,
  time: number,
  now = Date.now(),
) {
  return (
    post.deadlineCustom &&
    canExtend(post, now) &&
    time > Math.max(now, Date.parse(post.deadlineAt)) &&
    time <= Date.parse(post.startAt)
  );
}
// 일정과 함께 기존 마감도 같은 시간만큼 이동한다. 기본 마감은 시작 시각을 따른다.
export function movedSchedule(
  post: PostDetail,
  start: number,
  end: number,
  reopen?: boolean,
): UpdateScheduleRequest {
  const delta = start - Date.parse(post.startAt);
  return {
    region: post.region,
    place: post.place,
    startAt: new Date(start).toISOString(),
    endAt: new Date(end).toISOString(),
    deadlineAt: post.deadlineCustom
      ? new Date(Date.parse(post.deadlineAt) + delta).toISOString()
      : null,
    reopen: reopen ?? null,
  };
}
