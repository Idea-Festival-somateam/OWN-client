import type {
  AttendanceParticipant,
  AttendanceStatus,
  PostAttendance,
} from "@/types/attendance";
import type { ClubMember } from "@/types/club";

export const ATTENDANCE_LABELS: { code: AttendanceStatus; label: string }[] = [
  { code: "PRESENT", label: "출석" },
  { code: "LATE", label: "지각" },
  { code: "EXCUSED", label: "연락 후 불참" },
  { code: "NO_SHOW", label: "노쇼" },
];

const ROLE_LABELS: Record<ClubMember["role"], string> = {
  LEADER: "클럽장",
  STAFF: "운영진",
  MEMBER: "클럽 멤버",
};

/** 이름 옆 설명. 멤버 목록을 못 받았으면 역할은 뺀다 */
export function participantLabel(
  userId: number,
  myId: number | undefined,
  roles: Map<number, ClubMember["role"]> | undefined,
) {
  const role = roles?.get(userId);
  return [
    userId === myId && "나",
    roles && (role ? ROLE_LABELS[role] : "클럽 밖 참가자"),
  ]
    .filter(Boolean)
    .join(" · ");
}

export type Picks = Partial<Record<number, AttendanceStatus>>;

/** 저장할 값. 아직 고르지 않은 사람이 있으면 null이다 */
export function recordsToSave(
  participants: AttendanceParticipant[],
  picks: Picks,
) {
  const records = participants.flatMap(({ userId, status }) => {
    const next = picks[userId] ?? status;
    return next ? [{ userId, status: next }] : [];
  });
  return records.length === participants.length ? records : null;
}

/** 화면 위의 안내 상자. deadline은 '12월 24일 21:00' 모양이다 */
export function attendanceNotice(
  a: PostAttendance,
  ended: boolean,
  now: number,
  deadline: string,
) {
  if (a.qr?.hostAbsent)
    return {
      title: "방장이 오지 않은 모임이에요",
      body: "출석은 더 고칠 수 없어요.",
    };
  if (now >= Date.parse(a.recordDeadlineAt))
    return {
      title: "출석 기록 기한이 지났어요",
      body: a.recordedAt
        ? "출석은 더 고칠 수 없어요."
        : "QR 출석을 하지 않아 기록이 없어요.",
    };
  if (!ended)
    return {
      title: "QR을 찍으면 출석이 돼요",
      body: "모임이 끝날 때까지 찍지 않으면 노쇼로 기록돼요.",
    };
  if (a.canRecord)
    return {
      title: `${deadline}까지 고칠 수 있어요`,
      body: "노쇼나 연락 후 불참으로 고치면 그 사람이 남긴 평가와 받은 평가가 빠져요.",
    };
  return a.recordedAt
    ? {
        title: "출석이 기록됐어요",
        body: `${deadline}까지 고쳐질 수 있어요.`,
      }
    : {
        title: "아직 출석이 마감되지 않았어요",
        body: "방장이 QR을 만들지 않은 모임은 출석이 기록되지 않아요.",
      };
}
