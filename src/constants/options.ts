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
export const SPORT_LABELS: Partial<Record<Sport, string>> = {
  BADMINTON: "배드민턴",
  SOCCER: "축구",
  BASKETBALL: "농구",
  TABLE_TENNIS: "탁구",
  TENNIS: "테니스",
  FUTSAL: "풋살",
  BASEBALL: "야구",
  VOLLEYBALL: "배구",
  BOWLING: "볼링",
  CYCLING: "자전거",
  SWIMMING: "수영",
  CLIMBING: "클라이밍",
  RUNNING: "러닝",
  HIKING: "등산",
  FITNESS: "헬스",
  OTHER: "기타",
};

export const LEVELS: { code: Level; label: string }[] = [
  { code: "ENTRY", label: "입문" },
  { code: "BEGINNER", label: "초급" },
  { code: "INTERMEDIATE", label: "중급" },
  { code: "ADVANCED", label: "고급" },
];

// 활동 지역은 3개까지 (PRD BR-17). 서버도 넘으면 거절한다.
export const MAX_REGIONS = 3;

// 가짜 서버(EXPO_PUBLIC_API_URL 없음)에서만 쓰는 지역. 실제 목록은 서버(GET /v1/regions, 지역 3단계 API)가 준다.
// Region은 시·군·구 행정 코드 5자리다 (예: 광주 북구 12300). 2026년 광주·전남 통합으로 광주의 시·도 코드는 12다.
export const MOCK_SIDOS: { code: string; name: string }[] = [
  { code: "12", name: "전남광주통합특별시" },
];

export const REGIONS: { code: Region; label: string }[] = [
  { code: "12210", label: "광주 동구" },
  { code: "12240", label: "광주 서구" },
  { code: "12270", label: "광주 남구" },
  { code: "12300", label: "광주 북구" },
  { code: "12330", label: "광주 광산구" },
];

export const MOCK_DONGS: { code: string; name: string }[] = [
  { code: "1221052500", name: "충장동" },
  { code: "1221054500", name: "동명동" },
  { code: "1221056000", name: "계림1동" },
  { code: "1224057500", name: "양동" },
  { code: "1224059000", name: "양3동" },
  { code: "1224065000", name: "농성1동" },
  { code: "1227051000", name: "양림동" },
  { code: "1227052000", name: "방림1동" },
  { code: "1227053000", name: "방림2동" },
  { code: "1230051000", name: "중흥1동" },
  { code: "1230055500", name: "중앙동" },
  { code: "1230057000", name: "임동" },
  { code: "1233051500", name: "송정1동" },
  { code: "1233052500", name: "송정2동" },
  { code: "1233054000", name: "도산동" },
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
