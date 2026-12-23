import { mockMeetings } from "@/api/mockMeetings";
import { mockProfile } from "@/api/mockProfile";
import type { AttendanceStatus, PostAttendance } from "@/types/attendance";

// 가짜 서버의 출석. 앱을 새로고침하면 초기화된다.
const saved = new Map<
  number,
  { records: Map<number, AttendanceStatus>; at: string }
>();
const deputies = new Map<number, number>();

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
      status: record?.records.get(userId) ?? null,
      deputyCandidate: canSetDeputy ? true : null,
    }),
  );
  return {
    postId,
    recordDeadlineAt: new Date(deadline).toISOString(),
    recordedAt: record?.at ?? null,
    autoRecorded: false,
    canRecord: open && post.myParticipation === "AUTHOR",
    canSetDeputy,
    deputy: people.find((p) => p.userId === deputies.get(postId)) ?? null,
    participants: people,
  };
}

export const mockAttendance = {
  get: view,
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
