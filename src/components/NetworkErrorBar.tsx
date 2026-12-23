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
 * 목록을 서버에서 받지 못했을 때 화면 아래에 띄우는 연결 오류 안내(피그마 G-10).
 * 다시 시도하는 동안에는 버튼을 막아 같은 요청이 겹치지 않게 한다.
 */
export function NetworkErrorBar({
  onRetry,
  retrying,
  style,
}: {
  onRetry: () => void;
  retrying: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.bar, style]} accessibilityRole="alert">
      <Text style={styles.text}>네트워크 연결을 확인해 주세요.</Text>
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

/** 하단 바 위에 띄울 때 바의 높이와 간격. 그 위에 놓이는 버튼이 이만큼 올라간다 */
export const NETWORK_ERROR_BAR_SPACE = 56;

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 24,
    right: 24,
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
