import {
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import type { PostSummary } from "@/types/meeting";
import { sportIcon } from "@/utils/post";

/** 모집글 카드의 사진 칸. 사진이 없으면 종목 그림을 보여준다 */
export function PostThumbnail({
  post,
  style,
}: {
  post: Pick<PostSummary, "sport" | "thumbnailUrl">;
  style: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[style, styles.box]}>
      {post.thumbnailUrl ? (
        <Image
          source={{ uri: post.thumbnailUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <Text style={styles.icon}>{sportIcon(post.sport)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
  icon: { fontSize: 30 },
});
