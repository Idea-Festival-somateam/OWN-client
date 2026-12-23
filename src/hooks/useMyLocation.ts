import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

type MyLocation =
  | { status: "ok"; label: string }
  | { status: "denied"; canAskAgain: boolean }
  // 권한은 있지만 위치나 주소를 구하지 못했다.
  | { status: "unavailable" };

async function findMyLocation(): Promise<MyLocation> {
  // 이미 허용했거나 거절했으면 다시 묻지 않고 바로 결과가 온다.
  const { granted, canAskAgain } =
    await Location.requestForegroundPermissionsAsync();
  if (!granted) return { status: "denied", canAskAgain };

  // 웹은 좌표를 주소로 바꾸는 기능을 지원하지 않는다. 권한 거부만 구분해 알려준다.
  if (Platform.OS === "web") return { status: "unavailable" };

  // 실패해도 오류로 던지지 않는다. 던지면 이전 결과('거부')가 그대로 남는다.
  try {
    return await findAddress();
  } catch {
    return { status: "unavailable" };
  }
}

async function findAddress(): Promise<MyLocation> {
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 })) ??
    (await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }));
  const [address] = await Location.reverseGeocodeAsync(position.coords);
  // 기기마다 채워 주는 칸이 달라서, 있는 것만 겹치지 않게 큰 지역부터 잇는다.
  const names = [
    address?.region,
    address?.city,
    address?.subregion,
    address?.district,
  ].filter((name): name is string => !!name);
  const label = [...new Set(names)].slice(0, 3).join(" ");
  if (!label) return { status: "unavailable" };
  return { status: "ok", label };
}

/**
 * 사용자의 현재 동네 이름. 화면에 보여주기만 하고 서버로 보내지 않는다.
 * 권한이 막힌 채 휴대폰 설정에서 허용하고 돌아오면 위치를 다시 찾는다.
 */
export function useMyLocation() {
  const query = useQuery({
    queryKey: ["my-location"],
    queryFn: findMyLocation,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  const denied = query.data?.status === "denied";
  const { refetch } = query;
  useEffect(() => {
    if (!denied) return;
    const subscription = AppState.addEventListener("change", async (state) => {
      if (state !== "active") return;
      // 여기서는 묻지 않고 상태만 읽는다. 다시 물으면 Android에서 앱으로 돌아올 때마다 권한 창이 뜬다.
      const permission = await Location.getForegroundPermissionsAsync().catch(
        () => null,
      );
      // 여러 화면이 같이 써도 요청은 한 번만 가게 진행 중인 요청을 취소하지 않는다.
      if (permission?.granted) refetch({ cancelRefetch: false });
    });
    return () => subscription.remove();
  }, [denied, refetch]);

  return query;
}
