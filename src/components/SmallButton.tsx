import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/constants/theme";

/** 목록 한 줄 안에 놓는 작은 버튼 */
export function SmallButton({
  label,
  onPress,
  accessibilityLabel = label,
  dark,
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  dark?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const off = disabled && !loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      hitSlop={6}
      style={[styles.base, dark && styles.dark, off && styles.off]}
      onPress={onPress}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={dark ? colors.white : colors.text}
        />
      ) : (
        <Text
          style={[styles.text, dark && styles.darkText, off && styles.offText]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: 47,
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  dark: { backgroundColor: colors.text },
  off: { backgroundColor: colors.line },
  text: { fontSize: 12, fontWeight: "700", color: colors.text },
  darkText: { color: colors.white },
  offText: { color: colors.placeholder },
});
