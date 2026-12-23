import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { getFollows, type FollowType } from "@/api/follows";
import { getMyProfile, getUser } from "@/api/profile";
import { Button } from "@/components/Button";
import { ListStatus } from "@/components/ListStatus";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";

const TABS: { type: FollowType; label: string; empty: string }[] = [
  { type: "followers", label: "팔로워", empty: "아직 팔로워가 없어요." },
  {
    type: "followings",
    label: "팔로잉",
    empty: "아직 팔로우한 메이트가 없어요.",
  },
];

/** 프로필의 팔로워·팔로잉 숫자를 누르면 나오는 목록. userId가 없으면 내 목록이다 */
export default function FollowsScreen() {
  const params = useLocalSearchParams<{ type?: string; userId?: string }>();
  const tab = TABS.find((t) => t.type === params.type) ?? TABS[0];
  const otherId = Number(params.userId) || null;
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn && !otherId,
  });
  const other = useQuery({
    queryKey: ["user", otherId],
    queryFn: () => getUser(otherId!),
    enabled: isLoggedIn && !!otherId,
  });
  const owner = otherId ? other : me;
  const ownerId = owner.data?.userId;
  const list = useInfiniteQuery({
    queryKey: ["follows", ownerId, tab.type],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => getFollows(ownerId!, tab.type, pageParam),
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : null),
    enabled: isLoggedIn && ownerId !== undefined,
  });

  if (!isLoggedIn) {
    const returnTo = otherId ? `/users/${otherId}` : "/profile";
    return (
      <Redirect href={{ pathname: "/login-required", params: { returnTo } }} />
    );
  }

  const users = list.data?.pages.flatMap((page) => page.content) ?? [];
  const error = owner.data ? list.error : owner.error;
  const counts = {
    followers: owner.data?.followerCount,
    followings: owner.data?.followingCount,
  };

  return (
    <Screen
      back
      title="팔로우"
      description={
        otherId
          ? `${other.data?.nickname ?? "이 메이트"} 님과 연결된 운동 메이트`
          : "내가 연결된 운동 메이트"
      }
    >
      <View style={styles.tabs}>
        {TABS.map(({ type, label }) => {
          const on = type === tab.type;
          return (
            <Pressable
              key={type}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => router.setParams({ type })}
              style={[styles.tab, on && styles.tabOn]}
            >
              <Text style={[styles.tabText, on && styles.tabTextOn]}>
                {label} {counts[type] ?? ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {users.length === 0 && (
        <ListStatus
          loading={!error && list.isPending}
          error={error}
          emptyText={tab.empty}
          onRetry={owner.data ? list.refetch : owner.refetch}
        />
      )}
      {users.length > 0 && (
        <View>
          {users.map((user) => (
            <PersonRow
              key={user.userId}
              person={user}
              onPress={() => router.push(`/users/${user.userId}`)}
            />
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
  tabs: { flexDirection: "row", gap: 8 },
  tab: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  tabOn: { backgroundColor: colors.text },
  tabText: { fontSize: 14, fontWeight: "600", color: colors.text },
  tabTextOn: { color: colors.white },
});
