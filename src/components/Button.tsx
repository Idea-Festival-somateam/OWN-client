import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/constants/theme";

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "text";
  bold?: boolean;
};

export function Button({
  label,
  onPress,
  disabled,
  loading,
  variant = "primary",
  bold,
}: Props) {
  const primary = variant === "primary";
  const blocked = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        primary && styles.primary,
        primary && disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.white : colors.text} />
      ) : (
        <Text
          style={
            primary
              ? styles.primaryLabel
              : [styles.textLabel, bold && styles.bold]
          }
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { minHeight: 52, backgroundColor: colors.text },
  disabled: { backgroundColor: colors.disabled },
  pressed: { opacity: 0.75 },
  primaryLabel: { color: colors.white, fontSize: 16, fontWeight: "700" },
  textLabel: { color: colors.subText, fontSize: 14 },
  bold: { fontWeight: "700", color: colors.text },
});
