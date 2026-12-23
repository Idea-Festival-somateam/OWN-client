export type AttendanceStatus = "PRESENT" | "LATE" | "EXCUSED" | "NO_SHOW";

export type AttendancePerson = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
};

export type AttendanceParticipant = AttendancePerson & {
  isAuthor: boolean;
  /** 아직 기록하지 않았으면 null */
  status: AttendanceStatus | null;
  /** 대리인으로 정할 수 있는 사람인지. 내가 대리인을 정할 수 있을 때만 값이 있다 */
  deputyCandidate: boolean | null;
};

/** 클럽 모집글 하나의 출석 (own-docs contracts/api/10-game-record.md) */
export type PostAttendance = {
  postId: number;
  recordDeadlineAt: string;
  recordedAt: string | null;
  /** 기한까지 기록하지 않아 서버가 전원 출석으로 처리했는지 */
  autoRecorded: boolean;
  canRecord: boolean;
  canSetDeputy: boolean;
  deputy: AttendancePerson | null;
  participants: AttendanceParticipant[];
};
