import { useQuery } from "@tanstack/react-query";

import { getRegions } from "@/api/regions";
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
