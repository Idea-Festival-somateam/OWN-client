import type {
  DayOfWeek,
  Gender,
  Level,
  Region,
  Sport,
  TimeSlot,
} from "@/types/user";

// 종목 목록은 팀 미정(PRD Q-01). 디자인에 있는 8개를 임시로 사용한다.
export const SPORTS: { code: Sport; label: string; icon: string }[] = [
  { code: "RUNNING", label: "러닝", icon: "🏃" },
  { code: "BASKETBALL", label: "농구", icon: "🏀" },
  { code: "BADMINTON", label: "배드민턴", icon: "🏸" },
  { code: "CYCLING", label: "자전거", icon: "🚴" },
  { code: "SOCCER", label: "축구", icon: "⚽" },
  { code: "HIKING", label: "등산", icon: "🥾" },
  { code: "FITNESS", label: "헬스", icon: "🏋️" },
  { code: "TABLE_TENNIS", label: "탁구", icon: "🏓" },
];

// 서버의 종목 코드 전체(GET /v1/sports). 화면에서 고르는 목록은 위 SPORTS 8개다.
export const SPORT_LABELS: Record<Sport, string> = {
  BADMINTON: "배드민턴",
  SOCCER: "축구",
  FUTSAL: "풋살",
  BASKETBALL: "농구",
  BASEBALL: "야구",
  VOLLEYBALL: "배구",
  TABLE_TENNIS: "탁구",
  TENNIS: "테니스",
  BOWLING: "볼링",
  RUNNING: "러닝",
  CYCLING: "자전거",
  HIKING: "등산",
  FITNESS: "헬스",
  SWIMMING: "수영",
  CLIMBING: "클라이밍",
  OTHER: "기타",
};

export const LEVELS: { code: Level; label: string }[] = [
  { code: "ENTRY", label: "입문" },
  { code: "BEGINNER", label: "초급" },
  { code: "INTERMEDIATE", label: "중급" },
  { code: "ADVANCED", label: "고급" },
];

export const REGIONS: { code: Region; label: string }[] = [
  { code: "DONG_GU", label: "광주 동구" },
  { code: "SEO_GU", label: "광주 서구" },
  { code: "NAM_GU", label: "광주 남구" },
  { code: "BUK_GU", label: "광주 북구" },
  { code: "GWANGSAN_GU", label: "광주 광산구" },
];

// 검색용 동네 목록(임시). 고르면 서버에는 소속 구 코드(region)로 저장된다.
export const DONGS: {
  name: string;
  region: Region;
  recommended?: boolean;
}[] = [
  { name: "치평동", region: "SEO_GU", recommended: true },
  { name: "용봉동", region: "BUK_GU", recommended: true },
  { name: "수완동", region: "GWANGSAN_GU", recommended: true },
  { name: "충장동", region: "DONG_GU", recommended: true },
  { name: "상무동", region: "SEO_GU" },
  { name: "금호동", region: "SEO_GU" },
  { name: "농성동", region: "SEO_GU" },
  { name: "운암동", region: "BUK_GU" },
  { name: "오치동", region: "BUK_GU" },
  { name: "첨단동", region: "GWANGSAN_GU" },
  { name: "우산동", region: "GWANGSAN_GU" },
  { name: "월계동", region: "GWANGSAN_GU" },
  { name: "학동", region: "DONG_GU" },
  { name: "지산동", region: "DONG_GU" },
  { name: "산수동", region: "DONG_GU" },
  { name: "봉선동", region: "NAM_GU" },
  { name: "백운동", region: "NAM_GU" },
  { name: "월산동", region: "NAM_GU" },
  { name: "주월동", region: "NAM_GU" },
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
