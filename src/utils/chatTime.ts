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

/** 방금 전, 40분 전, 2시간 전. 하루가 넘으면 날짜로 보여준다 */
export function timeAgo(iso: string, now = Date.now()) {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}시간 전`;
  return formatDate(iso);
}
