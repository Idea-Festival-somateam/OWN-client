import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { getRooms } from "@/api/chat";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import BottomNavigation from "@/components/navigation/BottomNavigation";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import type { RoomType } from "@/types/chat";
import { formatTime } from "@/utils/chatTime";

// 클럽 채팅방은 아직 목록에 탭이 없다. 클럽 상세에서 들어간다.
type ListTab = Exclude<RoomType, "CLUB">;

const TABS: { type: ListTab; label: string }[] = [
  { type: "GROUP", label: "모임 채팅" },
  { type: "DIRECT", label: "1:1 채팅" },
];

const SUMMARY: Record<
  ListTab,
  { title: string; description: string; unit: string }
> = {
  GROUP: {
    title: "참여 중인 모임 채팅",
    description: "참가가 확정된 모임에서 대화해요.",
    unit: "모임",
  },
  DIRECT: {
    title: "1:1 채팅",
    description: "메이트와 따로 이야기를 나눠요.",
    unit: "1:1",
  },
};

// 사진이 없는 채팅방은 방 번호에 따라 돌아가며 색을 입힌다.
const AVATAR_COLORS = [
  { bg: "#E6F0FF", fg: "#3B6FD4" },
  { bg: "#FFE8DE", fg: "#F37448" },
  { bg: "#ECEEFF", fg: "#5B5F8F" },
  { bg: "#E4F6EC", fg: "#2E8B57" },
];

export default function ChatListScreen() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const [tab, setTab] = useState<ListTab>("GROUP");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const rooms = useQuery({
    queryKey: ["rooms"],
    queryFn: getRooms,
    enabled: isLoggedIn,
    refetchInterval: 5000,
  });

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{ pathname: "/login-required", params: { returnTo: "/chats" } }}
      />
    );
  }

  const ofTab = rooms.data?.filter((r) => r.type === tab) ?? [];
  const list = unreadOnly ? ofTab.filter((r) => r.unreadCount > 0) : ofTab;
  const summary = SUMMARY[tab];

  return (
    <Screen
      title="채팅"
      description="함께 운동하는 메이트와 이야기를 나눠요."
      footer={<BottomNavigation activeTab="chat" />}
    >
      <View style={styles.tabs}>
        {TABS.map(({ type, label }) => (
          <Pressable
            key={type}
            accessibilityRole="button"
            accessibilityState={{ selected: tab === type }}
            onPress={() => setTab(type)}
            style={[styles.tab, tab === type && styles.tabOn]}
          >
            <Text style={[styles.tabLabel, tab === type && styles.tabLabelOn]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryBadge}>
          <Text style={styles.summaryBadgeText}>
            {summary.unit} {ofTab.length}
          </Text>
        </View>
        <View style={styles.summaryText}>
          <Text style={styles.summaryTitle}>{summary.title}</Text>
          <Text style={styles.summaryDescription}>{summary.description}</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>최근 대화</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="보기 방식 바꾸기"
          onPress={() => setUnreadOnly((v) => !v)}
          hitSlop={8}
        >
          <Text style={styles.filter}>{unreadOnly ? "안 읽음" : "전체"} ▾</Text>
        </Pressable>
      </View>

      <View>
        {rooms.isPending && <ActivityIndicator />}
        {rooms.isError && (
          <>
            <Text>{toApiError(rooms.error).message}</Text>
            <Button label="다시 시도" onPress={() => rooms.refetch()} />
          </>
        )}
        {rooms.data && list.length === 0 && (
          <Text style={styles.sub}>
            {unreadOnly ? "안 읽은 대화가 없어요." : "아직 대화가 없어요."}
          </Text>
        )}
        {list.map((r) => {
          const palette = AVATAR_COLORS[r.roomId % AVATAR_COLORS.length];
          return (
            <Pressable
              key={r.roomId}
              accessibilityRole="button"
              accessibilityLabel={`${r.title} 채팅방`}
              onPress={() => router.push(`/chats/${r.roomId}`)}
              style={styles.item}
            >
              <View style={[styles.avatar, { backgroundColor: palette.bg }]}>
                <Text style={[styles.initial, { color: palette.fg }]}>
                  {[...r.title][0]}
                </Text>
              </View>
              <View style={styles.body}>
                <View style={styles.line1}>
                  <Text style={styles.name} numberOfLines={1}>
                    {r.title}
                  </Text>
                  <Text style={styles.time}>
                    {r.lastMessageAt && formatTime(r.lastMessageAt)}
                  </Text>
                </View>
                <View style={styles.line2}>
                  <Text style={styles.last} numberOfLines={1}>
                    {r.lastMessage || "첫 메시지를 보내 보세요."}
                  </Text>
                  {r.unreadCount > 0 && (
                    <Text style={styles.badge}>{r.unreadCount}</Text>
                  )}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 999,
    padding: 4,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 999,
  },
  tabOn: { backgroundColor: colors.text },
  tabLabel: { fontSize: 14, color: colors.subText },
  tabLabelOn: { color: colors.white, fontWeight: "700" },

  summary: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  summaryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.text,
  },
  summaryBadgeText: { fontSize: 12, fontWeight: "700", color: colors.white },
  summaryText: { flex: 1, gap: 8 },
  summaryTitle: { fontSize: 14, fontWeight: "800", color: colors.text },
  summaryDescription: { fontSize: 12, color: colors.subText },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  filter: { fontSize: 12, color: colors.subText },

  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { fontSize: 20, fontWeight: "800" },
  body: {
    flex: 1,
    gap: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  line1: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  name: { flex: 1, fontSize: 15, fontWeight: "800", color: colors.text },
  time: { fontSize: 11, color: colors.subText },
  line2: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  last: { flex: 1, fontSize: 13, color: colors.subText },
  sub: { fontSize: 13, color: colors.subText },
  badge: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 11,
    overflow: "hidden",
    textAlign: "center",
    fontSize: 12,
    fontWeight: "700",
    color: colors.white,
    backgroundColor: colors.accent,
  },
});
