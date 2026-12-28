import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Platform } from "react-native";

import { useMyLocation } from "@/hooks/useMyLocation";
import { useRegions } from "@/hooks/useRegions";
import type { PostSummary } from "@/types/meeting";

type Point = { latitude: number; longitude: number };
export type PostSpot = Point & { post: PostSummary };

// 같은 주소를 다시 찾지 않는다. 한꺼번에 많이 부르면 실패할 수 있어 하나씩 찾는다.
const found = new Map<string, Point | null>();

async function geocode(address: string): Promise<Point | null> {
  const saved = found.get(address);
  if (saved !== undefined) return saved;
  try {
    const [first] = await Location.geocodeAsync(address);
    const point = first
      ? { latitude: first.latitude, longitude: first.longitude }
      : null;
    found.set(address, point);
    return point;
  } catch {
    // 잠깐의 실패일 수 있어 저장하지 않는다
    return null;
  }
}

// 위도 1도는 약 111km다. 같은 이름의 먼 장소가 잡힌 것을 거르는 데 쓴다.
const isNear = (a: Point, b: Point) =>
  Math.abs(a.latitude - b.latitude) < 0.5 &&
  Math.abs(a.longitude - b.longitude) < 0.5;

/** 서버는 좌표를 주지 않는다. 지역과 장소 이름으로 좌표를 찾고, 못 찾으면 지역 가운데에 놓는다 */
export function usePostSpots(posts: PostSummary[]) {
  const { labelOf, isSuccess } = useRegions();
  // 권한을 나중에 허용하면 키가 바뀌어 다시 찾는다
  const denied = useMyLocation().data?.status === "denied";

  return useQuery({
    queryKey: [
      "spots",
      denied,
      posts.map((p) => [p.postId, p.region, p.place]),
    ],
    enabled: isSuccess,
    staleTime: Infinity,
    queryFn: async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      // 안드로이드는 위치 권한이 있어야 주소를 좌표로 바꿀 수 있다
      if (!granted && Platform.OS === "android") {
        return { granted, spots: [] as PostSpot[] };
      }

      const spots: PostSpot[] = [];
      for (const post of posts) {
        const region = labelOf(post.region);
        const center = await geocode(region);
        const place = await geocode(`${region} ${post.place}`);
        const point =
          place && (!center || isNear(place, center)) ? place : center;
        if (!point) continue;
        // 같은 자리에 겹친 핀은 조금씩 옮겨서 모두 누를 수 있게 한다
        const same = spots.filter((s) => isSame(s, point)).length;
        spots.push({
          post,
          latitude: point.latitude,
          longitude: point.longitude + same * 0.002,
        });
      }
      return { granted, spots };
    },
  });
}

const isSame = (a: Point, b: Point) =>
  Math.abs(a.latitude - b.latitude) < 0.0005 &&
  Math.abs(a.longitude - b.longitude) < 0.02;
