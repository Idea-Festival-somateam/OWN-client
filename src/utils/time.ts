// 앱의 모든 시각은 '오후 7:05' 형식으로 보여 준다.
export const formatClock = (hour: number, minute: number) =>
  `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(minute).padStart(2, "0")}`;
