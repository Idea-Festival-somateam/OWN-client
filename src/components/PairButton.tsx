import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/constants/theme";

/** 두 개를 나란히 놓는 버튼. 부모는 가로 줄이어야 한다 */
export function PairButton({
  label,
  onPress,
  dark,
  loading,
  disabled,
}: {
  label: string;
  onPress: () => void;
  dark?: boolean;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[styles.base, dark && styles.dark]}
    >
      {loading ? (
        <ActivityIndicator color={dark ? colors.white : colors.text} />
      ) : (
        <Text style={[styles.label, dark && styles.darkLabel]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  dark: { backgroundColor: colors.text },
  label: { fontSize: 15, fontWeight: "700", color: colors.text },
  darkLabel: { color: colors.white },
});
