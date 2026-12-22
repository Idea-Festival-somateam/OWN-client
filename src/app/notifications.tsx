import React, { useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { useNotificationStore } from "../store/notificationStore";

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

  const notifications = useNotificationStore((state) => state.notifications);

  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);

  // 알림 페이지를 벗어나면 모두 읽음 처리
  useFocusEffect(
    useCallback(() => {
      return () => {
        markAllAsRead();
      };
    }, [markAllAsRead]),
  );

  // 뒤로가기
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
          <View key={notification.id} style={styles.notificationItem}>
            <View style={styles.notificationContent}>
              <View style={styles.titleRow}>
                {!notification.isRead && <View style={styles.unreadDot} />}

                <Text style={styles.notificationTitle}>
                  {notification.title}
                </Text>
              </View>

              <Text style={styles.notificationDescription}>
                {notification.description}
              </Text>

              <Text style={styles.notificationTime}>{notification.time}</Text>
            </View>
          </View>
        ))}

        {notifications.length === 0 && (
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
