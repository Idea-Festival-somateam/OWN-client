import { useQuery } from "@tanstack/react-query";

import { getDongs, getRegions, getSidos, getSigungus } from "@/api/regions";
import type { Region } from "@/types/user";

/** 서버 지역 목록과, 코드로 이름을 찾는 함수. 목록을 받기 전에는 이름이 빈 문자열이다. */
export function useRegions() {
  const query = useQuery({
    queryKey: ["regions"],
    queryFn: getRegions,
    staleTime: 10 * 60 * 1000,
  });
  const regions = query.data ?? [];
  const labelOf = (code: Region) =>
    query.data ? (query.data.find((r) => r.code === code)?.label ?? code) : "";
  return { ...query, regions, labelOf };
}

/** 지역 3단계의 한 단계 목록. 시·군·구와 읍·면·동은 위 단계 code(parentCode)를 고른 뒤에 부른다. */
export function useRegionLevel(
  level: "sido" | "sigungu" | "dong",
  parentCode?: string,
) {
  return useQuery({
    queryKey: ["region-levels", level, parentCode ?? null],
    queryFn: () =>
      level === "sido"
        ? getSidos()
        : level === "sigungu"
          ? getSigungus(parentCode!)
          : getDongs(parentCode!),
    enabled: level === "sido" || Boolean(parentCode),
    staleTime: 60 * 60 * 1000,
  });
}
