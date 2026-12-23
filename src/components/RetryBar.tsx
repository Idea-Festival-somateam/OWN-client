import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors } from "@/constants/theme";

/**
 * 실패한 동작을 바로 다시 해 볼 수 있게 화면 아래에 띄우는 안내 줄 (피그마 G-08·G-09).
 * 다시 하는 동안에는 버튼을 막아 같은 요청이 겹치지 않게 한다.
 */
export function RetryBar({
  message,
  onRetry,
  retrying,
  style,
}: {
  message: string;
  onRetry: () => void;
  retrying: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.bar, style]} accessibilityRole="alert">
      <Text style={styles.text}>{message}</Text>
      <Pressable
        onPress={onRetry}
        disabled={retrying}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityState={{ disabled: retrying, busy: retrying }}
      >
        {retrying ? (
          <ActivityIndicator color={colors.white} size="small" />
        ) : (
          <Text style={styles.retry}>재시도</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "#16181D",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  text: { flex: 1, fontSize: 13, color: colors.white },
  retry: { fontSize: 13, fontWeight: "700", color: colors.white },
});
