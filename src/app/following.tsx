import { usePosts } from "@/api/usePosts";
import React from "react";
import {
  ScrollView,
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Following() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { feed, filteredMeetings } = usePosts("", "전체", {}, true);
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>‹</Text>
        </Pressable>

        <Text style={styles.title}>팔로잉 메이트의 모임</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {filteredMeetings.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => router.push(`/meetings/${m.id}` as any)}
          >
            <View style={styles.card}>
              <View style={styles.profile}>
                <Text style={styles.emoji}>{m.author.charAt(0)}</Text>
              </View>

              <View style={styles.info}>
                <Text style={styles.name}>{m.author} 님이 만든 모임</Text>
                <Text style={styles.description}>
                  {m.title} · {m.remaining}
                </Text>
              </View>
            </View>
          </Pressable>
        ))}
        {feed.isFetching && <Text>불러오는 중이에요.</Text>}
        {feed.isError && (
          <Text onPress={() => feed.refetch()}>조회 실패 · 다시 시도</Text>
        )}
        {feed.hasNextPage && (
          <Text disabled={feed.isFetching} onPress={() => feed.fetchNextPage()}>
            더 보기
          </Text>
        )}
        {feed.isSuccess && !filteredMeetings.length && (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>새로운 모임을 기다리고 있어요.</Text>
          </View>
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
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 12,
    color: "#969DA8",
  },
});
