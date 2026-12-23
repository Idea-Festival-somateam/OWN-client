function withJosa(name: string, closed: string, open: string) {
  const code = (name.trim().at(-1)?.charCodeAt(0) ?? 0) - 0xac00;
  if (code < 0 || code > 11171) return `${name}${closed}(${open})`;
  return `${name}${code % 28 ? closed : open}`;
}

/** 이름 뒤에 '이' 또는 '가'를 붙인다. 한글로 끝나지 않으면 둘 다 적는다 */
export const withSubject = (name: string) => withJosa(name, "이", "가");
/** 이름 뒤에 '과' 또는 '와'를 붙인다 */
export const withCompanion = (name: string) => withJosa(name, "과", "와");
