import {
  launchImageLibraryAsync,
  UIImagePickerPreferredAssetRepresentationMode,
} from "expo-image-picker";

import { showAlert } from "@/utils/dialog";

const MAX_SIZE = 5 * 1024 * 1024;

export type Photo = { uri: string; type: "image/jpeg" | "image/png" };

/** 모집글 사진 한 장을 고른다. 고르지 않았거나 서버가 받지 않는 사진이면 null이다 */
export async function pickPhoto(): Promise<Photo | null> {
  try {
    const result = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.8,
      // 아이폰 사진(HEIC)을 서버가 받는 jpg로 바꿔서 받는다
      preferredAssetRepresentationMode:
        UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (result.canceled) return null;

    const { uri, mimeType, fileSize } = result.assets[0];
    const type =
      mimeType ??
      (uri.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg");

    if (type !== "image/jpeg" && type !== "image/png") {
      showAlert("사진 확인", "jpg, png 사진만 올릴 수 있어요.");
      return null;
    }
    if (fileSize && fileSize > MAX_SIZE) {
      showAlert("사진 확인", "5MB 이하 사진만 올릴 수 있어요.");
      return null;
    }
    return { uri, type };
  } catch {
    showAlert("사진을 불러오지 못했어요", "잠시 후 다시 시도해 주세요.");
    return null;
  }
}
