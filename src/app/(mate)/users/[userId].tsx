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

import { openDirectRoom } from "@/api/chat";
import { toApiError } from "@/api/client";
import { getMyProfile, getUser } from "@/api/profile";
import { MoreButton, MoreSheet } from "@/components/MoreSheet";
import { Button } from "@/components/Button";
import { ListStatus } from "@/components/ListStatus";
import { PostThumbnail } from "@/components/PostThumbnail";
import { ProfileView } from "@/components/ProfileView";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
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
  const me = useQuery({ queryKey: ["me"], queryFn: getMyProfile, enabled: isLoggedIn });
  const user = useQuery({
    queryKey: ["user", id],
    queryFn: () => getUser(id),
    enabled: Number.isInteger(id),
  });
  const [notice, setNotice] = useState("");
  const [moreVisible, setMoreVisible] = useState(false);

  if (me.data?.userId === id) return <Redirect href="/profile" />;

  const contact = async () => {
    if (!isLoggedIn) {
      router.push({ pathname: "/login-required", params: { returnTo: `/users/${id}` } });
      return;
    }
    setNotice("");
    try {
      router.push(`/chats/${await openDirectRoom(id)}`);
    } catch (e) {
      setNotice(toApiError(e).message);
    }
  };

  const invalid = !Number.isInteger(id);

  return (
    <Screen
      back
      title="메이트 프로필"
      action={
        isLoggedIn &&
        user.data && <MoreButton onPress={() => setMoreVisible(true)} />
      }
      footer={
        user.data && (
          <>
            {!!notice && <Text>{notice}</Text>}
            <Button label="1:1 문의" onPress={contact} />
          </>
        )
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
      {user.data && <ProfileView user={user.data} />}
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
