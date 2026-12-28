// GPS로 얻은 주소를 서버 지역 목록("서울 종로구", "경기 수원시 장안구", "세종")과 맞춘다.

// 광주와 전남은 주소가 통합 특별시 이름으로 올 수도 있다.
const MERGED = "전남광주통합특별시";

const PROVINCES: Record<string, string[]> = {
  서울: ["서울특별시", "서울시"],
  부산: ["부산광역시", "부산시"],
  대구: ["대구광역시", "대구시"],
  인천: ["인천광역시", "인천시"],
  광주: ["광주광역시", MERGED],
  대전: ["대전광역시", "대전시"],
  울산: ["울산광역시", "울산시"],
  세종: ["세종특별자치시", "세종시"],
  경기: ["경기도"],
  강원: ["강원특별자치도", "강원도"],
  충북: ["충청북도"],
  충남: ["충청남도"],
  전북: ["전북특별자치도", "전라북도"],
  전남: ["전라남도", MERGED],
  경북: ["경상북도"],
  경남: ["경상남도"],
  제주: ["제주특별자치도", "제주도"],
};

export function matchRegion<T extends { label: string }>(
  regions: T[],
  addressParts: (string | null | undefined)[],
): T | undefined {
  const words = new Set(addressParts.join(" ").split(/[\s,]+/));

  return regions.find(({ label }) => {
    const [province, ...districts] = label.split(" ");
    const names = [province, ...(PROVINCES[province] ?? [])];
    // "경기 광주시"의 광주처럼 섞이지 않게 낱말 전체가 같아야 한다
    return (
      names.some((name) => words.has(name)) &&
      districts.every((name) => words.has(name))
    );
  });
}
