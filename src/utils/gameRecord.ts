import type { Attendance, SportLevel, SportRecord } from "@/types/user";

/** 이만큼 모이기 전에는 서버가 값을 주지 않는다 (PRD v2 BR-68, BR-71) */
const MIN_ATTENDANCE = 5;
const MIN_GAMES = 3;

const COLLECTING = "기록 모으는 중";

/** 출석 12/15회 (80%) · 지각 2회. 모자라면 null */
function fullAttendance(a: Attendance) {
  if (a.rate === null || a.attendedCount === null) return null;
  return `출석 ${a.attendedCount}/${a.recordCount}회 (${a.rate}%) · 지각 ${a.lateCount ?? 0}회`;
}

/** 프로필에 쓰는 출석률. 몇 번이 더 필요한지 같이 보여준다 */
export function attendanceText(a: Attendance) {
  return (
    fullAttendance(a) ?? `${COLLECTING} · ${a.recordCount}/${MIN_ATTENDANCE}회`
  );
}

/** 참가자 목록 한 줄에 쓰는 짧은 출석률 */
export function attendanceShortText(a: Attendance) {
  return fullAttendance(a) ?? `${COLLECTING} · ${a.recordCount}회`;
}

export function performanceText(r: SportRecord) {
  if (r.ratedGameCount < MIN_GAMES)
    return `${COLLECTING} · ${r.ratedGameCount}/${MIN_GAMES}경기`;
  if (r.performanceAverage === null) return "받은 점수 없음";
  return `${r.performanceAverage} / 5점 · ${r.ratedGameCount}경기`;
}

export function comparisonText(r: SportRecord) {
  const c = r.levelComparison;
  if (!c) return `${COLLECTING} · ${r.ratedGameCount}/${MIN_GAMES}경기`;
  return `높음 ${c.higher} · 맞음 ${c.same} · 낮음 ${c.lower}`;
}

const nameOf = (s: { sport: string; sportOther?: string | null }) =>
  s.sport === "OTHER" ? `OTHER:${s.sportOther ?? ""}` : s.sport;

/** 종목마다 본인이 정한 수준과 경기 기록을 묶는다. 한쪽에만 있는 종목도 넣는다 */
export function mergeSports(sports: SportLevel[], records: SportRecord[]) {
  const keys = [...new Set([...sports, ...records].map(nameOf))];
  return keys.map((key) => {
    const own = sports.find((s) => nameOf(s) === key);
    const record: SportRecord = records.find((r) => nameOf(r) === key) ?? {
      sport: own!.sport,
      sportOther: own!.sportOther ?? null,
      ownLevel: null,
      ratedGameCount: 0,
      performanceAverage: null,
      levelComparison: null,
      mvpCount: 0,
      videoGrade: null,
    };
    return { key, level: own?.level ?? null, record };
  });
}
