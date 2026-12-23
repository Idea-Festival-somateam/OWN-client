import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { getBlockedUsers } from "@/api/settings";
import { Button } from "@/components/Button";
import { ListStatus } from "@/components/ListStatus";
import { MateMessage } from "@/components/MateMessage";
import {
  SettingsButton,
  SettingsScreen,
  settingsColors,
} from "@/components/SettingsLayout";
import { colors } from "@/constants/theme";

export default function BlockedUsersScreen() {
  const query = useInfiniteQuery({
    queryKey: ["blocks"],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => getBlockedUsers(pageParam),
    getNextPageParam: (page) => page.nextCursor,
  });
  const users = query.data?.pages.flatMap((page) => page.content) ?? [];
  const empty = query.isSuccess && users.length === 0;

  return (
    <SettingsScreen
      gap={empty ? 93 : 45}
      title="차단한 사용자"
      description={
        empty
          ? "차단한 계정을 관리해요."
          : "내가 차단한 계정을 확인할 수 있어요."
      }
      footer={
        <SettingsButton
          label="설정으로 돌아가기"
          onPress={() => router.dismissTo("/settings")}
        />
      }
    >
      {empty && (
        <MateMessage
          size="small"
          title="차단한 사용자가 없어요"
          description={"필요할 때 언제든 사용자 프로필에서\n차단할 수 있어요."}
        />
      )}
      {!query.data && (
        <ListStatus
          loading={query.isPending}
          error={query.error}
          emptyText=""
          onRetry={query.refetch}
        />
      )}
      {users.length > 0 && (
        <>
          <View>
            <Text style={styles.heading}>차단 목록</Text>
            {users.map(({ userId, nickname }) => (
              <View key={userId} style={styles.card}>
                <View style={styles.avatar}>
                  <Text style={styles.initial}>{[...nickname][0]}</Text>
                </View>
                <View style={styles.info}>
                  <Text style={styles.name} numberOfLines={1}>
                    {nickname}
                  </Text>
                  <Text style={styles.sub}>차단된 사용자</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${nickname} 차단 해제`}
                  hitSlop={16}
                  onPress={() =>
                    router.push({
                      pathname: "/settings/blocked-users/[userId]",
                      params: { userId: String(userId), nickname },
                    })
                  }
                >
                  <Text style={styles.unblock}>해제</Text>
                </Pressable>
              </View>
            ))}
            {query.hasNextPage && (
              <Button
                variant="text"
                label="더 보기"
                loading={query.isFetchingNextPage}
                onPress={() => query.fetchNextPage()}
              />
            )}
          </View>
          <Text style={styles.guide}>
            차단하면 해당 사용자의 게시물과 채팅 이용이{"\n"}제한될 수 있어요.
            세부 범위는 운영 정책에 따릅니다.
          </Text>
          <View style={styles.notice}>
            <Text style={styles.sub}>차단 해제 시 관련 제한이 변경됩니다.</Text>
          </View>
        </>
      )}
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginBottom: 34,
    fontSize: 14.7,
    lineHeight: 21,
    fontWeight: "700",
    color: settingsColors.text,
  },
  card: {
    height: 91,
    marginBottom: 12,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  avatar: {
    width: 45,
    height: 45,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: settingsColors.soft,
  },
  initial: { fontSize: 14.7, fontWeight: "700", color: settingsColors.text },
  info: { flex: 1, gap: 7 },
  name: {
    fontSize: 13.7,
    lineHeight: 20,
    fontWeight: "700",
    color: settingsColors.text,
  },
  sub: { fontSize: 11, lineHeight: 16, color: settingsColors.subText },
  unblock: { fontSize: 12, fontWeight: "700", color: settingsColors.text },
  guide: {
    marginTop: 28,
    fontSize: 11,
    lineHeight: 14,
    color: settingsColors.subText,
  },
  notice: {
    height: 80,
    marginTop: 77,
    paddingTop: 22,
    alignItems: "center",
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
});
