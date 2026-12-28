import * as Location from "expo-location";
import { Platform } from "react-native";

export type Coordinates = { latitude: number; longitude: number };

/** 웹에는 주소를 좌표로 바꾸는 기능이 없어 좌표 없이 저장한다 */
export const canFindPlace = Platform.OS !== "web";

// 위도 1도는 약 111km다
const meters = (a: Coordinates, b: Coordinates) =>
  111_000 *
  Math.hypot(
    a.latitude - b.latitude,
    (a.longitude - b.longitude) * Math.cos((a.latitude * Math.PI) / 180),
  );

async function geocode(address: string): Promise<Coordinates | null> {
  const [first] = await Location.geocodeAsync(address);
  return first
    ? { latitude: first.latitude, longitude: first.longitude }
    : null;
}

/**
 * 모임 장소의 좌표. QR 출석의 300m 판정에 쓰므로, 지역 이름만 맞고 장소를 못 찾은 결과는 버린다.
 * 못 찾았으면 던지는 오류의 message를 사용자에게 보여준다.
 */
export async function findPlace(
  region: string,
  place: string,
): Promise<Coordinates> {
  if (Platform.OS === "android") {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) throw new Error("장소를 찾으려면 위치 권한을 허용해 주세요.");
  }
  let spot: Coordinates | null = null;
  try {
    const center = await geocode(region);
    spot = await geocode(`${region} ${place}`);
    if (
      spot &&
      center &&
      (meters(spot, center) < 30 || meters(spot, center) > 50_000)
    )
      spot = null;
  } catch {
    throw new Error("장소를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  if (!spot)
    throw new Error(
      "지도에서 장소를 찾지 못했어요. 시설 이름이나 도로명 주소로 적어 주세요.",
    );
  return spot;
}
