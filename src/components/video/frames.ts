import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { VideoPlayer, VideoThumbnail } from "expo-video";
import { ApiError } from "@/api/client";
import {
  analyze,
  type Catalog,
  type FrameLimits,
  type Photo,
} from "@/api/videoGrades";
import type { Sport } from "@/types/user";
import { frameTimes } from "@/utils/videoFrames";

function remove(file: File) {
  try {
    if (file.exists) file.delete();
  } catch {
    console.warn("임시 분석 사진 삭제 실패");
  }
}
async function jpeg(
  thumb: VideoThumbnail,
  limits: FrameLimits,
): Promise<Photo> {
  const context = ImageManipulator.manipulate(thumb);
  try {
    const side = limits.maxLongSide;
    if (Math.max(thumb.width, thumb.height) > side)
      context.resize(
        thumb.width >= thumb.height ? { width: side } : { height: side },
      );
    const image = await context.renderAsync();
    try {
      for (const compress of [0.85, 0.6, 0.35]) {
        const { uri, width, height } = await image.saveAsync({
          format: SaveFormat.JPEG,
          compress,
        });
        const file = new File(uri);
        const size = file.size;
        if (size > 0 && size <= limits.maxBytes)
          return { uri, width, height, size };
        remove(file);
      }
      throw new ApiError(
        "FRAME_SIZE",
        "사진 용량을 줄이지 못했어요. 다른 영상을 골라 주세요.",
      );
    } finally {
      image.release();
    }
  } finally {
    context.release();
    thumb.release();
  }
}

// 플레이어에서 읽은 이미지만 인코딩한다. 원본 경로는 네트워크 계층에 전달하지 않는다.
export async function uploadFrames(
  player: VideoPlayer,
  config: Catalog,
  sport: Sport,
  motion: string,
  consent: boolean,
  signal: AbortSignal,
  camera = false,
) {
  const times = frameTimes(player.duration, config, camera);
  const side = config.frame.maxLongSide;
  const photos: Photo[] = [];
  try {
    for (const time of times) {
      if (signal.aborted) throw new Error("cancelled");
      const [thumb] = await player.generateThumbnailsAsync(time, {
        maxWidth: side,
        maxHeight: side,
      });
      if (thumb) photos.push(await jpeg(thumb, config.frame));
    }
    if (signal.aborted) throw new Error("cancelled");
    return await analyze(sport, motion, consent, photos, config.frame);
  } finally {
    for (const photo of photos) remove(new File(photo.uri));
  }
}
