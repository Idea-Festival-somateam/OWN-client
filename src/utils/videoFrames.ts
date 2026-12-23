import { ApiError } from "@/api/client";
import type { Catalog } from "@/api/videoGrades";

// 마지막 프레임 이후의 시간을 요청하지 않도록 끝에서 1ms 앞까지만 사용한다.
export function frameTimes(seconds: number, config: Catalog) {
  const { minCount, maxCount } = config.frame;
  if (
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    seconds > Math.min(15, config.maxDurationSeconds)
  )
    throw new ApiError(
      "INVALID_DURATION",
      `${Math.min(15, config.maxDurationSeconds)}초 이하의 영상을 골라 주세요.`,
    );
  const count = Math.min(maxCount, Math.floor(seconds * 1000));
  if (count < minCount || count < 2)
    throw new ApiError("TOO_SHORT", "영상이 너무 짧아요. 다시 찍어 주세요.");
  return Array.from(
    { length: count },
    (_, i) => (i * (seconds - 0.001)) / (count - 1),
  );
}
