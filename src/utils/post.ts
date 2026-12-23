import { LEVELS, SPORT_LABELS, SPORTS } from "@/constants/options";
import type { PostListParams, PostStatus, PostSummary } from "@/types/meeting";

// 날짜와 시간은 기기 설정과 상관없이 한국 시간으로 보여준다. 한국은 서머타임이 없어서 9시간만 더하면 된다.
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const KST = 9 * HOUR;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function seoul(value: string | number) {
  const shifted = new Date(new Date(value).getTime() + KST);
  const two = (n: number) => String(n).padStart(2, "0");
  return {
    /** 1970-01-01부터 센 날수. 날짜 차이를 구할 때 쓴다 */
    day: Math.floor(shifted.getTime() / DAY),
    weekday: WEEKDAYS[shifted.getUTCDay()],
    date: `${shifted.getUTCMonth() + 1}월 ${shifted.getUTCDate()}일`,
    time: `${two(shifted.getUTCHours())}:${two(shifted.getUTCMinutes())}`,
  };
}

/** 카드에 쓰는 짧은 일정. 오늘 19:30 / 내일 09:00 / 토요일 10:00 / 1월 3일 (일) 10:00 */
export function formatStart(startAt: string, now = Date.now()) {
  const start = seoul(startAt);
  const diff = start.day - seoul(now).day;
  if (diff === 0) return `오늘 ${start.time}`;
  if (diff === 1) return `내일 ${start.time}`;
  if (diff > 1 && diff < 7) return `${start.weekday}요일 ${start.time}`;
  return `${start.date} (${start.weekday}) ${start.time}`;
}

/**
 * 날짜 필터를 서버가 받는 기간(둘 다 포함)으로 바꾼다. 한 주는 월요일에 시작한다.
 * 이번 주는 오늘부터 일요일까지, 주말은 이번 토·일요일이다 (일요일이면 오늘만).
 */
export function dateRange(
  filter: string,
  now = Date.now(),
): Pick<PostListParams, "dateFrom" | "dateTo"> {
  const today = seoul(now).day;
  // 1970-01-01은 목요일이다
  const weekday = (today + 4) % 7;
  const sunday = today + ((7 - weekday) % 7);
  const iso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

  if (filter === "오늘") return { dateFrom: iso(today), dateTo: iso(today) };
  if (filter === "이번 주") {
    return { dateFrom: iso(today), dateTo: iso(sunday) };
  }
  if (filter === "주말") {
    return {
      dateFrom: iso(Math.max(today, sunday - 1)),
      dateTo: iso(sunday),
    };
  }
  return {};
}

const SPORT_CODES = Object.fromEntries(
  Object.entries(SPORT_LABELS).map(([code, label]) => [label, code]),
);

/** 화면의 종목 이름을 서버 코드로. '전체'처럼 종목이 아니면 undefined다 */
export const sportCodeOf = (label: string): string | undefined =>
  SPORT_CODES[label];

/** 화면의 수준 이름을 서버 코드로. '누구나'면 undefined다 */
export const levelCodeOf = (label: string) =>
  LEVELS.find((level) => level.label === label)?.code;

export function sportLabel(sport: string, sportOther?: string | null) {
  if (sport === "OTHER") return sportOther || "기타";
  return SPORT_LABELS[sport as keyof typeof SPORT_LABELS] ?? sport;
}

export const sportIcon = (sport: string) =>
  SPORTS.find((item) => item.code === sport)?.icon ?? "🏅";

export const membersLabel = (
  post: Pick<PostSummary, "confirmedCount" | "capacity">,
) => `${post.confirmedCount}/${post.capacity}명`;

/** 모집 중이 아닌 글에만 붙이는 상태. 모집 중이면 undefined다 */
export const closedLabel = (status: PostStatus) =>
  ({
    OPEN: undefined,
    CLOSED: "모집 완료",
    CANCELLED: "모집 취소",
    ENDED: "종료",
  })[status];

export const seatsLeft = (
  post: Pick<PostSummary, "confirmedCount" | "capacity">,
) => Math.max(0, post.capacity - post.confirmedCount);

/** 모집 중이고 마감까지 24시간이 남지 않았으면 '마감 임박'을 붙인다 */
export function isClosingSoon(
  post: Pick<PostSummary, "status" | "deadlineAt">,
  now = Date.now(),
) {
  const left = new Date(post.deadlineAt).getTime() - now;
  return post.status === "OPEN" && left > 0 && left <= DAY;
}

// 모임 상세(/meetings/[id])는 아직 고정 데이터라 진짜 모집글을 열 수 없다 (이슈 #18).
// 그 화면이 서버와 연결되면 여기만 `/meetings/${postId}`로 바꾼다.
export const postDetailHref = (postId: number) =>
  ({
    pathname: "/meetings/manage/detail",
    params: { postId: String(postId) },
  }) as const;
