import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/constants/theme";

type Props = {
  icon: ComponentProps<typeof Ionicons>["name"];
  value: string;
  placeholder: string;
  onPress: () => void;
  disabled?: boolean;
};

// 눌러서 고르는 입력칸. 아이콘, 테두리, 화살표로 누를 수 있다는 것을 보여 준다.
export function SelectBox({
  icon,
  value,
  placeholder,
  onPress,
  disabled,
}: Props) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.box,
        !!value && styles.filled,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={value ? `${placeholder}, ${value}` : placeholder}
      accessibilityState={{ disabled }}
    >
      <Ionicons name={icon} size={20} color={colors.accent} />
      <Text style={[styles.text, !value && styles.placeholder]}>
        {value || placeholder}
      </Text>
      <Ionicons name="chevron-down" size={18} color={colors.subText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  filled: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.75 },
  text: { flex: 1, fontSize: 15, fontWeight: "600", color: colors.text },
  placeholder: { fontWeight: "400", color: colors.subText },
});
