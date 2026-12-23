import { PostInfo } from "@/components/PostOptions";
import React from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  StatusBar,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ListStatus } from "@/components/ListStatus";
import { useInfiniteQuery } from "@tanstack/react-query";
import { getFollowingPosts } from "@/api/meetings";
import { useSession } from "@/stores/session";
import { formatStart, seatsLeft, sportIcon, sportLabel } from "@/utils/post";

export default function Following() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const signedIn = useSession((s) => s.isLoggedIn);
  const {
    data,
    isLoading,
    error,
    refetch,
    hasNextPage,
    isFetching,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ["posts", "following", "pages"],
    enabled: signedIn,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getFollowingPosts({ page: pageParam, size: 50 }),
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
  });
  useFocusEffect(
    React.useCallback(() => {
      if (signedIn) void refetch();
    }, [signedIn, refetch]),
  );
  const posts = [
    ...new Map(
      data?.pages.flatMap((p) =>
        p.content.map((post) => [post.postId, post] as const),
      ),
    ).values(),
  ];

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>‹</Text>
        </Pressable>

        <Text style={styles.title}>팔로잉 메이트의 모임</Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {posts.length === 0 && (
          <ListStatus
            loading={isLoading}
            error={error}
            emptyText="새로운 모임을 기다리고 있어요."
            onRetry={refetch}
          />
        )}

        {posts.map((post) => (
          <Pressable
            key={post.postId}
            style={styles.card}
            onPress={() => router.push(`/users/${post.author.userId}`)}
          >
            <View style={styles.profile}>
              <Text style={styles.emoji}>{sportIcon(post.sport)}</Text>
            </View>

            <View style={styles.info}>
              <PostInfo post={post} />
              <Text style={styles.name} numberOfLines={1}>
                {post.author.nickname} 님이 만든 모임
              </Text>
              <Text style={styles.description} numberOfLines={1}>
                {formatStart(post.startAt)}{" "}
                {sportLabel(post.sport, post.sportOther)} · {seatsLeft(post)}
                자리 남음
              </Text>
            </View>
          </Pressable>
        ))}
        {hasNextPage && (
          <Text disabled={isFetching} onPress={() => fetchNextPage()}>
            더 보기
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    paddingHorizontal: 25,
    paddingBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  back: {
    fontSize: 32,
    color: "#111111",
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111111",
  },
  content: {
    flex: 1,
    paddingHorizontal: 25,
  },
  list: {
    gap: 12,
    paddingBottom: 40,
  },
  card: {
    minHeight: 78,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 16,
    backgroundColor: "#FFF7F3",
  },
  profile: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFD0B8",
    justifyContent: "center",
    alignItems: "center",
  },
  emoji: {
    fontSize: 23,
  },
  info: {
    flex: 1,
    marginLeft: 13,
  },
  name: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111111",
  },
  description: {
    fontSize: 11,
    color: "#777777",
    marginTop: 7,
  },
});
