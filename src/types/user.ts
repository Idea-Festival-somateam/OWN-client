export type Gender = "MALE" | "FEMALE";
export type Level = "ENTRY" | "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
// 지역 코드는 서버(GET /v1/regions)가 주는 값을 그대로 쓴다. 앱에 고정하지 않는다.
export type Region = string;
export type Sport =
  | "BADMINTON"
  | "SOCCER"
  | "FUTSAL"
  | "BASKETBALL"
  | "BASEBALL"
  | "VOLLEYBALL"
  | "TABLE_TENNIS"
  | "TENNIS"
  | "BOWLING"
  | "RUNNING"
  | "CYCLING"
  | "HIKING"
  | "FITNESS"
  | "SWIMMING"
  | "CLIMBING"
  | "OTHER";

export type SportLevel = {
  sport: Sport;
  level: Level;
  sportOther?: string | null;
};

export type Tokens = { accessToken: string; refreshToken: string };

export type AuthResponse = Tokens & {
  user: {
    userId: number;
    nickname: string;
    profileImageUrl: string | null;
    onboardingCompleted: boolean;
  };
};

// 서버에서 약관이 없어졌다. 가짜 서버(mock.ts)만 쓴다.
export type Term = {
  termsCode: string;
  version: number;
  title: string;
  required: boolean;
  url: string;
};

export type SignupRequest = {
  nickname: string;
  password: string;
  agreements: { termsCode: string; version: number; agreed: boolean }[];
};

export type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";
export type TimeSlot = "MORNING" | "AFTERNOON" | "EVENING" | "NIGHT";
// 서버의 선호 시간 8개(평일·주말 × 시간대). 예: WEEKDAY_MORNING
export type PreferredTime = `${"WEEKDAY" | "WEEKEND"}_${TimeSlot}`;

// 명세 '공통 객체'의 UserPublic. 비공개면 gender, ageGroup은 null (BR-16).
export type UserPublic = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  bio: string;
  regions: Region[];
  sports: SportLevel[];
  gender: Gender | null;
  ageGroup: number | null;
  // 아래는 서버 버전에 따라 없을 수 있다. 없으면 화면에서 뺀다.
  followerCount?: number;
  followingCount?: number;
  /** 내가 팔로우 중인지. 내 프로필에는 없다 */
  isFollowing?: boolean;
  attendance?: Attendance;
  sportRecords?: SportRecord[];
};

/** 출석률. 기록이 5번보다 적으면 recordCount만 있다 */
export type Attendance = {
  recordCount: number;
  attendedCount: number | null;
  lateCount: number | null;
  rate: number | null;
};

/** 종목별 경기 기록. 평가받은 경기가 3번보다 적으면 평균과 비교가 null이다 */
export type SportRecord = {
  sport: Sport;
  sportOther: string | null;
  ownLevel: Level | null;
  ratedGameCount: number;
  performanceAverage: number | null;
  levelComparison: { higher: number; same: number; lower: number } | null;
  mvpCount: number;
  videoGrade: {
    level: Level;
    motions?: { motion: string; name: string; level: Level }[];
  } | null;
};

// 다른 회원에게 보일지 여부 (PATCH /v1/me/visibility)
export type Visibility = {
  genderPublic: boolean;
  agePublic: boolean;
  regionPublic: boolean;
};

export type MyProfile = UserPublic &
  Visibility & {
    preferredDays: DayOfWeek[];
    preferredTimes: TimeSlot[];
  };

export type ProfileUpdate = Pick<
  MyProfile,
  | "nickname"
  | "bio"
  | "regions"
  | "sports"
  | "preferredDays"
  | "preferredTimes"
>;
