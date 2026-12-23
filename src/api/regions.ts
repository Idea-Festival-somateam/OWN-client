import { api, USE_MOCK } from "@/api/client";
import { MOCK_DONGS, MOCK_SIDOS, REGIONS } from "@/constants/options";

export type RegionItem = { code: string; label: string };

/** 지역 3단계(시·도 → 시·군·구 → 읍·면·동)의 한 항목. 시·군·구 code가 Region 값이다. */
export type RegionLevelItem = { code: string; name: string };

// 지역 목록은 앱에 고정하지 않고 서버(GET /v1/regions)가 주는 대로 쓴다.
// 이름에 시·도가 붙어 있다 (예: 서울 강남구, 광주 북구). 가짜 서버에서는 options.ts의 광주 5개 구를 쓴다.
export async function getRegions(): Promise<RegionItem[]> {
  if (USE_MOCK) return REGIONS;
  const { data } =
    await api.get<{ code: string; name: string }[]>("/v1/regions");
  return data.map((r) => ({ code: r.code, label: r.name }));
}

const toItems = (data: RegionLevelItem[]) =>
  data.map(({ code, name }) => ({ code, name }));

/** GET /v1/regions/sido: 시·도 16개 */
export async function getSidos(): Promise<RegionLevelItem[]> {
  if (USE_MOCK) return MOCK_SIDOS;
  const { data } = await api.get<RegionLevelItem[]>("/v1/regions/sido");
  return toItems(data);
}

/** GET /v1/regions/sigungu: 그 시·도의 시·군·구. 이름에 시·도가 붙지 않는다 (예: 강남구) */
export async function getSigungus(
  sidoCode: string,
): Promise<RegionLevelItem[]> {
  if (USE_MOCK) {
    return REGIONS.filter((r) => r.code.startsWith(sidoCode)).map((r) => ({
      code: r.code,
      name: r.label.replace(/^광주 /, ""),
    }));
  }
  const { data } = await api.get<RegionLevelItem[]>("/v1/regions/sigungu", {
    params: { parentCode: sidoCode },
  });
  return toItems(data);
}

/** GET /v1/regions/dong: 그 시·군·구의 읍·면·동. 고르는 용도이고 서버에는 시·군·구 코드로 저장한다 */
export async function getDongs(
  sigunguCode: string,
): Promise<RegionLevelItem[]> {
  if (USE_MOCK) return MOCK_DONGS.filter((d) => d.code.startsWith(sigunguCode));
  const { data } = await api.get<RegionLevelItem[]>("/v1/regions/dong", {
    params: { parentCode: sigunguCode },
  });
  return toItems(data);
}
