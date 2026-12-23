import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";

import RepresentCommon from "../../image/representCommon.svg";

/** 그림과 다음에 할 일이 있는 빈 목록 안내 */
export function EmptyBox({
  title,
  body,
  link,
  onPress,
}: {
  title: string;
  body: string;
  link?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.box}>
      <RepresentCommon width={110} height={64} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {link && (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress}>
          <Text style={styles.link}>{link} ›</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    gap: 10,
    padding: 28,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  title: { fontSize: 16, fontWeight: "800", color: colors.text },
  body: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.subText,
    textAlign: "center",
  },
  link: { fontSize: 13, fontWeight: "700", color: colors.text },
});
