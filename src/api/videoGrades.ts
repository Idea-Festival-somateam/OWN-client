import { api, ApiError } from "@/api/client";
import type { Level, Sport } from "@/types/user";

export type Motion = { code: string; name: string; angle: string };
export type FrameLimits = {
  minCount: number;
  maxCount: number;
  maxLongSide: number;
  maxBytes: number;
};
export type Catalog = {
  maxDurationSeconds: number;
  frame: FrameLimits;
  sports: { sport: Sport; motions: Motion[] }[];
};
export type Result = {
  scores: Record<"ready" | "motion" | "balance" | "finish", number>;
  average: number;
  level: Level;
  confidence: "LOW" | "MEDIUM" | "HIGH";
  strengths: string[];
  improvements: string[];
};
export const failures = {
  NO_PERSON:
    "사람이 잘 보이지 않아요. 머리부터 발끝까지 나오게 다시 찍어 주세요.",
  NOT_EXERCISE:
    "운동하는 모습을 찾지 못했어요. 동작이 보이게 다시 찍어 주세요.",
  TOO_DARK: "너무 어두워요. 밝은 곳에서 다시 찍어 주세요.",
  AI_ERROR: "지금은 분석할 수 없어요. 잠시 후 다시 시도해 주세요.",
};
type Saved = {
  analysisId: number;
  motion: string;
  motionName: string;
  result: Result;
  finishedAt: string;
};
export type Grades = {
  consented: boolean;
  sports: { sport: Sport; level: Level; average: number; motions: Saved[] }[];
};
export type Analysis = Omit<Saved, "result" | "finishedAt"> & {
  sport: Sport;
  status: "ANALYZING" | "DONE" | "FAILED";
  result: Result | null;
  failureReason: keyof typeof failures | null;
  finishedAt: string | null;
};

const analyses = "/v1/ai/video-analyses";
const grades = "/v1/me/video-grades";
export async function getCatalog() {
  return (await api.get<Catalog>("/v1/ai/video-motions")).data;
}
export async function getGrades() {
  return (await api.get<Grades>(grades)).data;
}
export async function getAnalysis(id: number) {
  return (await api.get<Analysis>(analyses + "/" + id)).data;
}
export async function deleteGrade(motion: string) {
  await api.delete(grades + "/" + encodeURIComponent(motion));
}

export type Photo = {
  uri: string;
  width: number;
  height: number;
  size: number;
};
export async function analyze(
  sport: Sport,
  motion: string,
  consent: boolean,
  photos: Photo[],
  limits: FrameLimits,
) {
  if (photos.length < limits.minCount || photos.length > limits.maxCount)
    throw new ApiError(
      "INVALID_FRAME_COUNT",
      "사진을 충분히 추출하지 못했어요. 다시 찍어 주세요.",
    );
  const form = new FormData();
  form.append("sport", sport);
  form.append("motion", motion);
  if (consent) form.append("consent", "true");
  photos.forEach(({ uri, size, width, height }, index) => {
    if (
      !/^file:\/\/.*\.jpe?g$/i.test(uri) ||
      !(
        size > 0 &&
        size <= limits.maxBytes &&
        width > 0 &&
        height > 0 &&
        Math.max(width, height) <= limits.maxLongSide
      )
    )
      throw new ApiError(
        "INVALID_FRAME",
        "사진 크기나 형식을 확인할 수 없어요.",
      );
    form.append("frames", {
      uri,
      type: "image/jpeg",
      name: "frame-" + index + ".jpg",
    } as unknown as Blob);
  });
  return (
    await api.post<{ analysisId: number }>(analyses, form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60000,
    })
  ).data;
}
