import { useEffect, useRef } from "react";
import {
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker } from "react-native-maps";

import { colors } from "@/constants/theme";
import { usePostSpots } from "@/hooks/usePostSpots";
import type { PostSummary } from "@/types/meeting";
import { sportLabel } from "@/utils/post";

export type MeetingMapProps = {
  posts: PostSummary[];
  selectedId?: number;
  onSelect: (post: PostSummary) => void;
};

const KOREA = {
  latitude: 36.3,
  longitude: 127.8,
  latitudeDelta: 6,
  longitudeDelta: 5,
};

export function MeetingMap({ posts, selectedId, onSelect }: MeetingMapProps) {
  const map = useRef<MapView>(null);
  const { data, isFetching, refetch } = usePostSpots(posts);
  const spots = data?.spots;

  useEffect(() => {
    if (!spots?.length) return;
    if (spots.length === 1) {
      map.current?.animateToRegion({
        latitude: spots[0].latitude,
        longitude: spots[0].longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });
      return;
    }
    map.current?.fitToCoordinates(spots, {
      edgePadding: { top: 90, right: 60, bottom: 220, left: 60 },
      animated: true,
    });
  }, [spots]);

  const blocked = !!data && !data.granted && !data.spots.length;

  // 설정에서 권한을 켜고 돌아오면 다시 찾는다
  useEffect(() => {
    if (!blocked) return;
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void refetch();
    });
    return () => listener.remove();
  }, [blocked, refetch]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={KOREA}
        showsUserLocation={!!data?.granted}
      >
        {spots?.map(({ post, latitude, longitude }) => (
          <Marker
            key={post.postId}
            coordinate={{ latitude, longitude }}
            title={post.title}
            description={sportLabel(post.sport, post.sportOther)}
            pinColor={post.postId === selectedId ? colors.text : colors.accent}
            onPress={() => onSelect(post)}
          />
        ))}
      </MapView>

      {(isFetching || blocked) && (
        <Pressable
          style={styles.notice}
          disabled={!blocked}
          onPress={() => void Linking.openSettings()}
        >
          <Text style={styles.noticeText}>
            {isFetching
              ? "모임 위치를 찾는 중이에요."
              : "위치 권한을 허용하면 모임을 지도에 표시해요. 설정 열기"}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    position: "absolute",
    top: 16,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
  },
  noticeText: { fontSize: 12, color: colors.text },
});
