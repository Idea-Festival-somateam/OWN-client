import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import type { PostSummary } from "@/types/meeting";
import { colors } from "@/constants/theme";
import { formatStart } from "@/utils/post";

// react-native-maps는 웹을 지원하지 않는다. 웹은 개발 중 확인용이라 목록으로 대신한다.
export function MeetingMap({
  posts,
  onSelect,
}: {
  posts: PostSummary[];
  selectedId?: number;
  onSelect: (post: PostSummary) => void;
}) {
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Text style={styles.sub}>지도는 휴대폰 앱에서 볼 수 있어요.</Text>
      {posts.map((post) => (
        <Pressable
          key={post.postId}
          style={styles.row}
          onPress={() => onSelect(post)}
        >
          <Text style={styles.title}>{post.title}</Text>
          <Text style={styles.sub}>
            {formatStart(post.startAt)} · {post.place}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 18, gap: 10, paddingBottom: 240 },
  row: { padding: 16, gap: 4, borderRadius: 16, backgroundColor: colors.white },
  title: { fontSize: 15, fontWeight: "700", color: colors.text },
  sub: { fontSize: 12, color: colors.subText },
});
