import { api, USE_MOCK } from "@/api/client";
import { REGIONS } from "@/constants/options";

export type RegionItem = { code: string; label: string };

// 지역 목록은 앱에 고정하지 않고 서버(GET /v1/regions)가 주는 대로 쓴다.
// 가짜 서버에서는 options.ts의 5개 구를 쓴다.
export async function getRegions(): Promise<RegionItem[]> {
  if (USE_MOCK) return REGIONS;
  const { data } =
    await api.get<{ code: string; name: string }[]>("/v1/regions");
  return data.map((r) => ({ code: r.code, label: r.name }));
}
