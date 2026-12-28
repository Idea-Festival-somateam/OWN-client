import { Linking } from "react-native";

import { showAlert } from "@/utils/dialog";

/** 주소를 Google 지도에서 연다 */
export async function openGoogleMaps(address: string) {
  try {
    await Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    );
  } catch {
    showAlert("오류", "Google 지도를 열 수 없습니다.");
  }
}
