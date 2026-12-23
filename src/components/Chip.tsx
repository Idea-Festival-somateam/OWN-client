import { Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/constants/theme";

type Props = { label: string; selected: boolean; onPress: () => void };

export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.text },
  label: { fontSize: 14, color: colors.text },
  selectedLabel: { color: colors.white, fontWeight: "700" },
});
