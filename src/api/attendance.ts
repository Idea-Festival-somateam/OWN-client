import { api, USE_MOCK } from "@/api/client";
import { mockAttendance } from "@/api/mockAttendance";
import type { AttendanceStatus, PostAttendance } from "@/types/attendance";

// 출석 API (own-docs contracts/api/10-game-record.md). 출석은 QR로 인정한다.

const path = (postId: number) => `/v1/posts/${postId}/attendance`;

export async function getAttendance(postId: number): Promise<PostAttendance> {
  if (USE_MOCK) return mockAttendance.get(postId);
  return (await api.get<PostAttendance>(path(postId))).data;
}

/** 방장이 지금 위치에서 출석 QR을 만든다. 모임 장소에서 300m 밖이면 실패한다 */
export async function openAttendanceQr(
  postId: number,
  location: { latitude: number; longitude: number },
): Promise<{ token: string; expiresAt: string }> {
  if (USE_MOCK) return mockAttendance.openQr(postId);
  return (await api.post(`${path(postId)}/qr`, location)).data;
}

/** 참가자가 방장의 QR을 찍는다 */
export async function checkInAttendance(
  postId: number,
  token: string,
): Promise<PostAttendance> {
  if (USE_MOCK) return mockAttendance.checkIn(postId, token);
  return (await api.post<PostAttendance>(`${path(postId)}/check-in`, { token }))
    .data;
}

/** "방장이 안 왔어요" */
export async function reportHostAbsent(
  postId: number,
): Promise<PostAttendance> {
  if (USE_MOCK) return mockAttendance.reportHostAbsent(postId);
  return (await api.post<PostAttendance>(`${path(postId)}/host-absent`)).data;
}

/** 참가자 전원을 보내야 한다. 기한 안이면 다시 저장해서 고칠 수 있다 */
export async function saveAttendance(
  postId: number,
  records: { userId: number; status: AttendanceStatus }[],
): Promise<PostAttendance> {
  if (USE_MOCK) return mockAttendance.save(postId, records);
  return (await api.put<PostAttendance>(path(postId), { records })).data;
}

/** 대리인 지정·변경. null이면 해제한다 */
export async function setAttendanceDeputy(
  postId: number,
  userId: number | null,
): Promise<PostAttendance> {
  if (USE_MOCK) return mockAttendance.setDeputy(postId, userId);
  const url = `${path(postId)}/deputy`;
  const { data } = await (userId === null
    ? api.delete<PostAttendance>(url)
    : api.put<PostAttendance>(url, { userId }));
  return data;
}
