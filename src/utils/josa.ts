/** 이름 뒤에 '이' 또는 '가'를 붙인다. 한글로 끝나지 않으면 둘 다 적는다 */
export function withSubject(name: string) {
  const code = (name.trim().at(-1)?.charCodeAt(0) ?? 0) - 0xac00;
  if (code < 0 || code > 11171) return `${name}이(가)`;
  return `${name}${code % 28 ? "이" : "가"}`;
}
