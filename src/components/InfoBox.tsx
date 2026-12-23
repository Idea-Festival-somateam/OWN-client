import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";

/** 제목과 설명이 있는 안내 상자 */
export function InfoBox({
  title,
  body,
  accent,
}: {
  title: string;
  body: string;
  accent?: boolean;
}) {
  return (
    <View style={[styles.box, accent && styles.accent]}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  accent: { backgroundColor: colors.accentSoft },
  title: { fontSize: 14, fontWeight: "700", color: colors.text },
  body: { fontSize: 12, lineHeight: 18, color: colors.subText },
});
