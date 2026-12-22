export type Gender = "MALE" | "FEMALE";
export type Level = "ENTRY" | "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type Region = "DONG_GU" | "SEO_GU" | "NAM_GU" | "BUK_GU" | "GWANGSAN_GU";
export type Sport =
  | "RUNNING"
  | "BASKETBALL"
  | "BADMINTON"
  | "CYCLING"
  | "SOCCER"
  | "HIKING"
  | "FITNESS"
  | "TABLE_TENNIS"
  | "FUTSAL"
  | "BASEBALL"
  | "VOLLEYBALL"
  | "TENNIS"
  | "BOWLING"
  | "SWIMMING"
  | "CLIMBING"
  | "OTHER";

export type SportLevel = {
  sport: Sport;
  sportOther?: string | null;
  level: Level;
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
};

export type MyProfile = UserPublic & {
  preferredTimes: `${"WEEKDAY" | "WEEKEND"}_${TimeSlot}`[];
  genderPublic: boolean;
  agePublic: boolean;
};

export type ProfileUpdate = Pick<
  MyProfile,
  | "nickname"
  | "bio"
  | "regions"
  | "sports"
  | "preferredTimes"
  | "genderPublic"
  | "agePublic"
>;
