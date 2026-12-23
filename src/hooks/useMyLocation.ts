import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Platform } from "react-native";

type MyLocation =
  { status: "ok"; label: string } | { status: "denied"; canAskAgain: boolean };

async function findMyLocation(): Promise<MyLocation> {
  // 웹은 좌표를 주소로 바꾸는 기능을 지원하지 않는다.
  if (Platform.OS === "web") throw new Error("unsupported");

  // 이미 허용했거나 거절했으면 다시 묻지 않고 바로 결과가 온다.
  const { granted, canAskAgain } =
    await Location.requestForegroundPermissionsAsync();
  if (!granted) return { status: "denied", canAskAgain };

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
  if (!label) throw new Error("no address");
  return { status: "ok", label };
}

/** 사용자의 현재 동네 이름. 화면에 보여주기만 하고 서버로 보내지 않는다. */
export function useMyLocation() {
  return useQuery({
    queryKey: ["my-location"],
    queryFn: findMyLocation,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}
