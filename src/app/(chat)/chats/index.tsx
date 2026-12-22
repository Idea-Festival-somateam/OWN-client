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

const TABS: { type: RoomType; label: string }[] = [
  { type: "GROUP", label: "모임 채팅" },
  { type: "DIRECT", label: "1:1 채팅" },
];

export default function ChatListScreen() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const [tab, setTab] = useState<RoomType>("GROUP");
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

  const list = rooms.data?.filter((r) => r.type === tab) ?? [];

  return (
    <Screen
      back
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
      <View>
        {rooms.isPending && <ActivityIndicator />}
        {rooms.isError && (
          <>
            <Text>{toApiError(rooms.error).message}</Text>
            <Button label="다시 시도" onPress={() => rooms.refetch()} />
          </>
        )}
        {rooms.data && list.length === 0 && (
          <Text style={styles.sub}>아직 대화가 없어요.</Text>
        )}
        {list.map((r) => (
          <Pressable
            key={r.roomId}
            accessibilityRole="button"
            accessibilityLabel={`${r.title} 채팅방`}
            onPress={() => router.push(`/chats/${r.roomId}`)}
            style={styles.item}
          >
            <View style={styles.avatar}>
              <Text style={styles.initial}>{[...r.title][0]}</Text>
            </View>
            <View style={styles.middle}>
              <Text style={styles.name} numberOfLines={1}>
                {r.title}
              </Text>
              <Text style={styles.sub} numberOfLines={1}>
                {r.lastMessage || "첫 메시지를 보내 보세요."}
              </Text>
            </View>
            <View style={styles.right}>
              <Text style={styles.sub}>
                {r.lastMessageAt && formatTime(r.lastMessageAt)}
              </Text>
              {r.unreadCount > 0 && (
                <Text style={styles.badge}>{r.unreadCount}</Text>
              )}
            </View>
          </Pressable>
        ))}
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
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { fontSize: 17, fontWeight: "800", color: colors.accent },
  middle: { flex: 1, gap: 4 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text },
  sub: { fontSize: 13, color: colors.subText },
  right: { alignItems: "flex-end", gap: 6 },
  badge: {
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: "hidden",
    textAlign: "center",
    fontSize: 12,
    color: colors.white,
    backgroundColor: colors.accent,
  },
});
