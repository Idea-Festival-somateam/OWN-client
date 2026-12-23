import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { getFollows, type FollowType } from "@/api/follows";
import { getMyProfile } from "@/api/profile";
import { Button } from "@/components/Button";
import { ListStatus } from "@/components/ListStatus";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";

const TEXT: Record<FollowType, { title: string; empty: string }> = {
  followers: { title: "팔로워", empty: "아직 팔로워가 없어요." },
  followings: { title: "팔로잉", empty: "아직 팔로우한 메이트가 없어요." },
};

/** 마이페이지의 팔로워·팔로잉 숫자를 누르면 나오는 목록 */
export default function FollowsScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const type: FollowType =
    params.type === "followings" ? "followings" : "followers";
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });
  const myId = me.data?.userId;
  const list = useInfiniteQuery({
    queryKey: ["follows", myId, type],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => getFollows(myId!, type, pageParam),
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : null),
    enabled: isLoggedIn && myId !== undefined,
  });

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{ pathname: "/login-required", params: { returnTo: "/profile" } }}
      />
    );
  }

  const users = list.data?.pages.flatMap((page) => page.content) ?? [];
  const error = me.data ? list.error : me.error;

  return (
    <Screen back title={TEXT[type].title}>
      {users.length === 0 && (
        <ListStatus
          loading={!error && list.isPending}
          error={error}
          emptyText={TEXT[type].empty}
          onRetry={me.data ? list.refetch : me.refetch}
        />
      )}
      {users.length > 0 && (
        <View style={styles.list}>
          {users.map((user) => (
            <Pressable
              key={user.userId}
              accessibilityRole="button"
              accessibilityLabel={`${user.nickname} 프로필`}
              style={styles.card}
              onPress={() => router.push(`/users/${user.userId}`)}
            >
              {user.profileImageUrl ? (
                <Image
                  source={{ uri: user.profileImageUrl }}
                  style={styles.avatar}
                />
              ) : (
                <View style={[styles.avatar, styles.initialBox]}>
                  <Text style={styles.initial}>{[...user.nickname][0]}</Text>
                </View>
              )}
              <Text style={styles.name} numberOfLines={1}>
                {user.nickname}
              </Text>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          ))}
          {list.hasNextPage && (
            <Button
              variant="text"
              label={list.isFetchNextPageError ? "다시 시도" : "더 보기"}
              loading={list.isFetchingNextPage}
              onPress={() => list.fetchNextPage()}
            />
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  card: {
    minHeight: 76,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  avatar: { width: 45, height: 45, borderRadius: 23 },
  initialBox: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft,
  },
  initial: { fontSize: 16, fontWeight: "800", color: colors.accent },
  name: { flex: 1, fontSize: 14, fontWeight: "700", color: colors.text },
  arrow: { fontSize: 20, color: colors.subText },
});
