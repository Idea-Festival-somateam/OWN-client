import React, { useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { toApiError } from "@/api/client";
import { timeAgo } from "@/utils/chatTime";
import {
  getNotifications,
  markNotificationRead,
  notificationHref,
  type AppNotification,
} from "@/api/notifications";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
  red: "#FF3B4E",
};

export default function Notifications() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const cache = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: ["notifications"],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => getNotifications(pageParam),
    getNextPageParam: (p) => p.nextCursor,
  });
  const notifications = query.data?.pages.flatMap((p) => p.content) ?? [];
  const mark = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: async () => {
      await Promise.all(
        ["notifications", "unread"].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });

  // 이동할 화면을 찾는 중인 알림. 연달아 눌러 화면이 두 번 열리지 않게 한다.
  const [opening, setOpening] = useState<number | null>(null);
  const openingRef = useRef(false);
  const handlePress = async (notification: AppNotification) => {
    if (openingRef.current) return;
    openingRef.current = true;
    // 읽음 처리가 실패해도 화면은 연다.
    if (!notification.read) mark.mutate(notification.notificationId);
    setOpening(notification.notificationId);
    try {
      const href = await notificationHref(notification);
      if (href) router.push(href);
    } finally {
      openingRef.current = false;
      setOpening(null);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home" as any);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      {/* 상단 영역 */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        {/* 뒤로가기 버튼 */}
        <Pressable style={styles.backButton} onPress={handleBack} hitSlop={12}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path
              d="M15 18L9 12L15 6"
              stroke={COLORS.black}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </Pressable>

        <Text style={styles.headerTitle}>알림</Text>

        <Text style={styles.headerDescription}>
          모임 소식과 메이트의 소식을 확인해요.
        </Text>
      </View>

      {/* 알림 목록 */}
      <ScrollView
        style={styles.list}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      >
        {notifications.map((notification) => (
          <Pressable
            disabled={opening !== null}
            onPress={() => handlePress(notification)}
            key={notification.notificationId}
            style={styles.notificationItem}
            accessibilityRole="button"
          >
            <View style={styles.notificationContent}>
              <View style={styles.titleRow}>
                {!notification.read && <View style={styles.unreadDot} />}

                <Text style={styles.notificationTitle}>
                  {notification.title}
                </Text>
              </View>

              <Text style={styles.notificationDescription}>
                {notification.aiGenerated ? "AI 작성 · " : ""}{notification.body}
              </Text>

              {notification.type === "VIDEO_ANALYSIS_FINISHED" && (
                <Text style={styles.notificationDescription}>
                  AI 분석은 정확하지 않을 수 있어요. 참고만 해 주세요.
                </Text>
              )}
              <Text style={styles.notificationTime}>
                {timeAgo(notification.createdAt)}
              </Text>
            </View>
          </Pressable>
        ))}
        {query.isFetching && <Text>불러오는 중이에요.</Text>}
        {query.error && (
          <Text onPress={() => query.refetch()}>
            {toApiError(query.error).message} 다시 시도
          </Text>
        )}
        {mark.error && <Text>{toApiError(mark.error).message}</Text>}
        {query.hasNextPage && (
          <Text
            disabled={query.isFetching}
            onPress={() => query.fetchNextPage()}
          >
            더 보기
          </Text>
        )}

        {query.isSuccess && notifications.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>아직 도착한 알림이 없어요.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.white,
  },

  header: {
    paddingHorizontal: 30,
    paddingBottom: 20,
  },

  backButton: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    marginLeft: -3,
  },

  headerTitle: {
    fontSize: 27,
    fontWeight: "800",
    color: COLORS.black,
    letterSpacing: -0.7,
  },

  headerDescription: {
    fontSize: 14,
    color: COLORS.subText,
    marginTop: 9,
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: 30,
    paddingTop: 45,
    paddingBottom: 40,
  },

  notificationItem: {
    minHeight: 141,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 19,
  },

  notificationContent: {
    flex: 1,
    paddingRight: 15,
  },

  notificationDescription: {
    fontSize: 13,
    color: COLORS.subText,
    marginTop: 13,
    lineHeight: 19,
  },

  notificationTime: {
    fontSize: 12,
    color: COLORS.subText,
    marginTop: 16,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.red,
    flexShrink: 0,
  },

  notificationTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.black,
    flex: 1,
  },

  emptyContainer: {
    alignItems: "center",
    paddingTop: 100,
  },

  emptyText: {
    fontSize: 13,
    color: COLORS.subText,
  },
});
