export const isEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// BR-14: 8~16자, 영문·숫자·특수문자 모두 포함, 한글과 공백 불가
export const isPassword = (value: string) =>
  /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9])[\x21-\x7E]{8,16}$/.test(value);

// 2~12자, 한글·영문·숫자·밑줄(_)만
export const isNickname = (value: string) =>
  /^[가-힣A-Za-z0-9_]{2,12}$/.test(value);

export const formatBirthDate = (value: string) => {
  const d = value.replace(/\D/g, "").slice(0, 8);
  return [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)]
    .filter(Boolean)
    .join("-");
};

/** 입력이 실제 날짜가 아니면 null. 기준일은 한국 시간이다. 서버도 다시 검증한다. */
export const getAge = (birthDate: string, now = new Date()) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;

  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  if (date.getTime() > kst.getTime() || y < 1900) return null;
  const beforeBirthday =
    kst.getUTCMonth() < m - 1 ||
    (kst.getUTCMonth() === m - 1 && kst.getUTCDate() < d);
  return kst.getUTCFullYear() - y - (beforeBirthday ? 1 : 0);
};
