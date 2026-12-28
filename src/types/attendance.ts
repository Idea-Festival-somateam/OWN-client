export type AttendanceStatus = "PRESENT" | "LATE" | "EXCUSED" | "NO_SHOW";

export type AttendancePerson = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
};

export type AttendanceParticipant = AttendancePerson & {
  isAuthor: boolean;
  /** 아직 출석이 없으면 null */
  status: AttendanceStatus | null;
  /** 대리인으로 정할 수 있는 사람인지. 내가 대리인을 정할 수 있을 때만 값이 있다 */
  deputyCandidate: boolean | null;
};

/** QR 출석에서 지금 내가 할 수 있는 일 */
export type QrState = {
  opened: boolean;
  /** 방장이 오지 않은 것으로 처리됐는지 */
  hostAbsent: boolean;
  canOpen: boolean;
  canCheckIn: boolean;
  canReportHostAbsent: boolean;
  /** 내가 "방장이 안 왔어요"를 눌렀는지 */
  reported: boolean;
  reportCount: number;
  reportsNeeded: number;
  myStatus: AttendanceStatus | null;
  opensAt: string;
  reportableAt: string;
  /** 모임 좌표가 있어 300m 판정을 하는지 */
  hasLocation: boolean;
};

/** 모집글 하나의 출석 (own-docs contracts/api/10-game-record.md) */
export type PostAttendance = {
  postId: number;
  recordDeadlineAt: string;
  recordedAt: string | null;
  /** 모임이 끝나 서버가 QR 출석을 마감했는지 */
  autoRecorded: boolean;
  canRecord: boolean;
  canSetDeputy: boolean;
  deputy: AttendancePerson | null;
  participants: AttendanceParticipant[];
  qr: QrState;
};
