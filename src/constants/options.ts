import type { DayOfWeek, Gender, Level, Region, Sport, TimeSlot } from "@/types/user";

// 종목 목록은 팀 미정(PRD Q-01). 디자인에 있는 8개를 임시로 사용한다.
export const SPORTS: { code: Sport; label: string; icon: string }[] = [
  { code: "RUNNING", label: "러닝", icon: "🏃" },
  { code: "BASKETBALL", label: "농구", icon: "🏀" },
  { code: "BADMINTON", label: "배드민턴", icon: "🏸" },
  { code: "CYCLING", label: "자전거", icon: "🚴" },
  { code: "SOCCER", label: "축구", icon: "⚽" },
  { code: "HIKING", label: "등산", icon: "🥾" },
  { code: "FITNESS", label: "헬스", icon: "🏋️" },
  { code: "TENNIS", label: "테니스", icon: "🎾" },
];

export const LEVELS: { code: Level; label: string }[] = [
  { code: "ENTRY", label: "입문" },
  { code: "BEGINNER", label: "초급" },
  { code: "INTERMEDIATE", label: "중급" },
  { code: "ADVANCED", label: "고급" },
];

export const REGIONS: { code: Region; label: string }[] = [
  { code: "DONG_GU", label: "동구" },
  { code: "SEO_GU", label: "서구" },
  { code: "NAM_GU", label: "남구" },
  { code: "BUK_GU", label: "북구" },
  { code: "GWANGSAN_GU", label: "광산구" },
];

export const GENDERS: { code: Gender; label: string }[] = [
  { code: "MALE", label: "남성" },
  { code: "FEMALE", label: "여성" },
];

export const DAYS: { code: DayOfWeek; label: string }[] = [
  { code: "MON", label: "월" },
  { code: "TUE", label: "화" },
  { code: "WED", label: "수" },
  { code: "THU", label: "목" },
  { code: "FRI", label: "금" },
  { code: "SAT", label: "토" },
  { code: "SUN", label: "일" },
];

export const TIME_SLOTS: { code: TimeSlot; label: string }[] = [
  { code: "MORNING", label: "오전 6~12시" },
  { code: "AFTERNOON", label: "오후 12~18시" },
  { code: "EVENING", label: "저녁 18~22시" },
  { code: "NIGHT", label: "야간 22~6시" },
];
