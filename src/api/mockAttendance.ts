import { mockMeetings } from "@/api/mockMeetings";
import { mockProfile } from "@/api/mockProfile";
import type { AttendanceStatus, PostAttendance } from "@/types/attendance";

// 가짜 서버의 출석. 앱을 새로고침하면 초기화된다.
const saved = new Map<
  number,
  { records: Map<number, AttendanceStatus>; at: string }
>();
const deputies = new Map<number, number>();
const opened = new Set<number>();
const checked = new Map<number, Set<number>>();
const reports = new Map<number, Set<number>>();

async function view(postId: number): Promise<PostAttendance> {
  const post = await mockMeetings.getMeetingDetail(postId);
  const me = mockProfile.currentId();
  const deadline = new Date(post.endAt).getTime() + 48 * 60 * 60 * 1000;
  const open = Date.now() < deadline;
  const joined = post.participants.some((p) => p.userId === me);
  const record = saved.get(postId);
  const canSetDeputy = open && !joined;
  const people = post.participants.map(
    ({ userId, nickname, profileImageUrl, isAuthor }) => ({
      userId,
      nickname,
      profileImageUrl,
      isAuthor,
      status:
        record?.records.get(userId) ??
        (checked.get(postId)?.has(userId) ? ("PRESENT" as const) : null),
      deputyCandidate: canSetDeputy ? true : null,
    }),
  );
  const host = post.myParticipation === "AUTHOR";
  const start = Date.parse(post.startAt);
  const running = Date.now() < Date.parse(post.endAt);
  const myStatus = people.find((p) => p.userId === me)?.status ?? null;
  const reporters = reports.get(postId);
  const reportsNeeded = Math.max(1, Math.ceil((people.length - 1) / 2));
  const hostAbsent = (reporters?.size ?? 0) >= reportsNeeded;
  return {
    qr: {
      opened: opened.has(postId),
      hostAbsent,
      canOpen:
        host && !hostAbsent && running && Date.now() >= start - 30 * 60 * 1000,
      canCheckIn: !host && joined && opened.has(postId) && running && !myStatus,
      canReportHostAbsent:
        !host &&
        joined &&
        !opened.has(postId) &&
        !reporters?.has(me) &&
        Date.now() >= start + 15 * 60 * 1000 &&
        open,
      reported: !!reporters?.has(me),
      reportCount: reporters?.size ?? 0,
      reportsNeeded,
      myStatus,
      opensAt: new Date(start - 30 * 60 * 1000).toISOString(),
      reportableAt: new Date(start + 15 * 60 * 1000).toISOString(),
      hasLocation: false,
    },
    postId,
    recordDeadlineAt: new Date(deadline).toISOString(),
    recordedAt: record?.at ?? null,
    autoRecorded: false,
    canRecord: open && host && opened.has(postId),
    canSetDeputy,
    deputy: people.find((p) => p.userId === deputies.get(postId)) ?? null,
    participants: people,
  };
}

function add(map: Map<number, Set<number>>, key: number, value: number) {
  map.set(key, (map.get(key) ?? new Set()).add(value));
}

export const mockAttendance = {
  get: view,
  openQr: async (postId: number) => {
    opened.add(postId);
    add(checked, postId, mockProfile.currentId());
    const post = await mockMeetings.getMeetingDetail(postId);
    return { token: "mock", expiresAt: post.endAt };
  },
  checkIn: async (postId: number, _token: string) => {
    add(checked, postId, mockProfile.currentId());
    return view(postId);
  },
  reportHostAbsent: async (postId: number) => {
    add(reports, postId, mockProfile.currentId());
    return view(postId);
  },
  save: async (
    postId: number,
    records: { userId: number; status: AttendanceStatus }[],
  ) => {
    saved.set(postId, {
      records: new Map(records.map((r) => [r.userId, r.status])),
      at: saved.get(postId)?.at ?? new Date().toISOString(),
    });
    return view(postId);
  },
  setDeputy: async (postId: number, userId: number | null) => {
    if (userId === null) deputies.delete(postId);
    else deputies.set(postId, userId);
    return view(postId);
  },
};
