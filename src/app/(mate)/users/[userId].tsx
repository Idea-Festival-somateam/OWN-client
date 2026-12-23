import { PostInfo } from "@/components/PostOptions";
import { useQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { getRooms } from "@/api/chat";
import type { FollowType } from "@/api/follows";
import { toApiError } from "@/api/client";
import { getMyProfile, getUser } from "@/api/profile";
import { MoreButton, MoreSheet } from "@/components/MoreSheet";
import { Button } from "@/components/Button";
import { ListStatus } from "@/components/ListStatus";
import { PostThumbnail } from "@/components/PostThumbnail";
import { PairButton } from "@/components/PairButton";
import { ProfileView } from "@/components/ProfileView";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useFollow } from "@/hooks/useFollow";
import { useHostedPosts } from "@/hooks/usePosts";
import { useSession } from "@/stores/session";
import {
  closedLabel,
  formatStart,
  membersLabel,
  sportLabel,
} from "@/utils/post";

export default function MateProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const id = Number(userId);
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });
  const user = useQuery({
    queryKey: ["user", id],
    queryFn: () => getUser(id),
    enabled: Number.isInteger(id),
  });
  const [notice, setNotice] = useState("");
  const follow = useFollow(id);
  const hosted = useHostedPosts(id);
  const [opening, setOpening] = useState(false);
  const [moreVisible, setMoreVisible] = useState(false);

  if (me.data?.userId === id) return <Redirect href="/profile" />;

  /** 로그인이 필요한 버튼. 로그인하면 이 프로필로 돌아온다 */
  const guarded = (task: () => void) => () => {
    setNotice("");
    if (isLoggedIn) return task();
    router.push({
      pathname: "/login-required",
      params: { returnTo: `/users/${id}` },
    });
  };

  const isFollowing = !!user.data?.isFollowing;
  const toggleFollow = guarded(() =>
    follow.mutate(!isFollowing, {
      onError: (e) => setNotice(toApiError(e).message),
    }),
  );

  // 이미 열린 1:1 방이 있으면 요청 대신 그 방으로 간다. 나가서 닫힌 방이면 다시 요청한다.
  const contact = guarded(async () => {
    setOpening(true);
    try {
      const room = (await getRooms()).find(
        (r) => r.partnerId === id && r.sendBlocked !== "DIRECT_CLOSED",
      );
      if (room) router.push(`/chats/${room.roomId}`);
      else
        router.push({
          pathname: "/message-requests/new",
          params: { userId: String(id) },
        });
    } catch (e) {
      setNotice(toApiError(e).message);
    } finally {
      setOpening(false);
    }
  });

  const openFollows = (type: FollowType) =>
    guarded(() =>
      router.push({
        pathname: "/profile/follows",
        params: { type, userId: String(id) },
      }),
    );

  const invalid = !Number.isInteger(id);

  return (
    <Screen
      back
      title="메이트 프로필"
      action={
        isLoggedIn &&
        user.data && <MoreButton onPress={() => setMoreVisible(true)} />
      }
    >
      {/* 피그마의 프로필 ⋯에는 연결이 없어서 모임 상세와 같은 시트로 차단만 연다 */}
      {user.data && (
        <MoreSheet
          visible={moreVisible}
          onClose={() => setMoreVisible(false)}
          target={{ userId: id, nickname: user.data.nickname }}
        />
      )}
      {user.isLoading && <ActivityIndicator />}
      {invalid && <Text>찾을 수 없는 사용자예요.</Text>}
      {user.isError && (
        <>
          <Text>{toApiError(user.error).message}</Text>
          <Button label="다시 시도" onPress={() => user.refetch()} />
        </>
      )}
      {user.data && (
        <ProfileView
          user={user.data}
          stats={[
            {
              label: "모임",
              value: hosted.data?.pages[0]?.totalElements ?? 0,
            },
            {
              label: "팔로워",
              value: user.data.followerCount ?? 0,
              onPress: openFollows("followers"),
            },
            {
              label: "팔로잉",
              value: user.data.followingCount ?? 0,
              onPress: openFollows("followings"),
            },
          ]}
          actions={
            <View style={styles.actions}>
              <View style={styles.buttons}>
                <PairButton
                  dark={!isFollowing}
                  label={isFollowing ? "✓ 팔로잉" : "+ 팔로우"}
                  loading={follow.isPending}
                  onPress={toggleFollow}
                />
                <PairButton
                  label="메시지 요청"
                  loading={opening}
                  onPress={contact}
                />
              </View>
              {!!notice && <Text style={styles.notice}>{notice}</Text>}
            </View>
          }
        />
      )}
      {user.data && <HostedPosts userId={id} />}
    </Screen>
  );
}

/** 이 사람이 만든 모임. 누르면 모임 상세로 간다 */
function HostedPosts({ userId }: { userId: number }) {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const hosted = useHostedPosts(userId);

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>만든 모임</Text>
      {hosted.posts.length === 0 && (
        <ListStatus
          loading={hosted.isPending}
          error={hosted.error}
          emptyText="아직 만든 모임이 없어요."
          onRetry={hosted.refetch}
        />
      )}
      {hosted.posts.map((post) => {
        const closed = closedLabel(post.status);
        return (
          <Pressable
            key={post.postId}
            style={styles.card}
            onPress={() =>
              router.push(
                `${isLoggedIn ? "" : "/unUser"}/meetings/${post.postId}` as const,
              )
            }
          >
            <PostThumbnail post={post} style={styles.thumb} />
            <View style={styles.info}>
              <PostInfo post={post} />
              <Text style={styles.title} numberOfLines={1}>
                {post.title}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {formatStart(post.startAt)} ·{" "}
                {sportLabel(post.sport, post.sportOther)}
              </Text>
              <Text style={styles.meta}>
                {closed ?? "모집 중"} · {membersLabel(post)}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {hosted.hasNextPage && (
        <Button
          variant="text"
          label="더 보기"
          loading={hosted.isFetchingNextPage}
          onPress={() => hosted.fetchNextPage()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 8 },
  buttons: { flexDirection: "row", gap: 10 },
  notice: { fontSize: 13, color: colors.danger },
  section: { gap: 10, marginTop: 24 },
  heading: { fontSize: 15, fontWeight: "700", color: colors.text },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  thumb: { width: 56, height: 56, borderRadius: 12 },
  info: { flex: 1, gap: 3 },
  title: { fontSize: 15, fontWeight: "700", color: colors.text },
  meta: { fontSize: 13, color: colors.subText },
});
