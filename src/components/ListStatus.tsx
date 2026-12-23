import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { toApiError } from "@/api/client";
import { colors } from "@/constants/theme";

/** 목록 자리에 보여주는 불러오는 중·오류·빈 목록 안내 */
export function ListStatus({
  loading,
  error,
  emptyText,
  onRetry,
}: {
  loading: boolean;
  error: unknown;
  emptyText: string;
  onRetry: () => void;
}) {
  if (loading) {
    return (
      <View style={styles.box}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <Text style={styles.text}>
        {error ? toApiError(error).message : emptyText}
      </Text>
      {!!error && (
        <Pressable onPress={onRetry} hitSlop={10} accessibilityRole="button">
          <Text style={styles.retry}>다시 시도</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 110,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  text: { fontSize: 13, color: colors.subText, textAlign: "center" },
  retry: { fontSize: 13, fontWeight: "700", color: colors.text },
});
