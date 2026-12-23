/** 오늘이면 '오후 7:24', 아니면 '11월 25일' */
export function formatTime(iso: string) {
  const date = new Date(iso);
  if (date.toDateString() !== new Date().toDateString()) return formatDate(iso);
  const hour = date.getHours();
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${minute}`;
}

export function formatDate(iso: string) {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}
