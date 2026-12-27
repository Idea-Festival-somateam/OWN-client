import { formatClock } from "@/utils/time";

/** 오늘이면 '오후 7:24', 아니면 '11월 25일' */
export function formatTime(iso: string) {
  const date = new Date(iso);
  if (date.toDateString() !== new Date().toDateString()) return formatDate(iso);
  return formatClock(date.getHours(), date.getMinutes());
}

export function formatDate(iso: string) {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}
