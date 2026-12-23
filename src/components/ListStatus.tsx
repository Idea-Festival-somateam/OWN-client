import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { isNetworkError, toApiError } from "@/api/client";
import { colors } from "@/constants/theme";

/**
 * 목록 자리에 보여주는 불러오는 중·오류·빈 목록 안내.
 * networkErrorBar를 켜면 연결 오류는 화면 아래 NetworkErrorBar가 알리므로,
 * 여기서는 같은 문구를 다시 쓰지 않고 연결 끊김 그림만 보여준다.
 */
export function ListStatus({
  loading,
  error,
  emptyText,
  onRetry,
  networkErrorBar = false,
}: {
  loading: boolean;
  error: unknown;
  emptyText: string;
  onRetry: () => void;
  networkErrorBar?: boolean;
}) {
  if (loading) {
    return (
      <View style={styles.box}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }

  if (networkErrorBar && isNetworkError(error)) {
    return (
      <View style={styles.box} accessibilityLabel="네트워크 연결 끊김">
        <Ionicons name="cloud-offline-outline" size={40} color={colors.subText} />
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
