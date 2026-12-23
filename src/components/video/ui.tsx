import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Modal,
  ScrollView,
} from "react-native";
import { colors } from "@/constants/theme";
import { Button } from "@/components/Button";
import type { ReactNode } from "react";
export function Option({
  label,
  detail,
  selected,
  onPress,
}: {
  label: string;
  detail: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.card, s.row, selected && s.selected]}
    >
      <Text style={s.bold}>{selected ? "◉" : "○"}</Text>
      <View style={s.fill}>
        <Text style={s.bold}>{label}</Text>
        <Text style={s.note}>{detail}</Text>
      </View>
    </Pressable>
  );
}
export function Sheet({
  title,
  children,
  confirm,
  cancel,
  action,
}: {
  title: string;
  children: ReactNode;
  confirm: () => void;
  cancel: () => void;
  action: string;
}) {
  return (
    <Modal transparent animationType="fade" onRequestClose={cancel}>
      <View style={s.scrim}>
        <View style={s.sheet}>
          <Text style={s.heading}>{title}</Text>
          <ScrollView contentContainerStyle={{ gap: 12 }}>
            {children}
          </ScrollView>
          <Button label={action} onPress={confirm} />
          <Button variant="text" label="취소" onPress={cancel} />
        </View>
      </View>
    </Modal>
  );
}
export const s = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1, paddingHorizontal: 22, paddingBottom: 24, gap: 16 },
  back: { width: 44, height: 44, justifyContent: "center" },
  title: { fontSize: 23, fontWeight: "700", color: colors.text },
  heading: { fontSize: 19, fontWeight: "700" },
  bold: { fontWeight: "700", fontSize: 14, color: colors.text },
  note: { fontSize: 13, lineHeight: 20, color: "#657080" },
  group: { gap: 9 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 15,
    padding: 14,
    gap: 6,
  },
  selected: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.text,
  },
  peach: { backgroundColor: "#FFF0E9" },
  pill: {
    borderRadius: 20,
    backgroundColor: colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  dark: { backgroundColor: colors.text },
  white: { color: colors.white },
  footer: { marginTop: "auto", gap: 10 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 18 },
  error: { color: colors.danger },
  bar: { flex: 1, height: 8, backgroundColor: colors.line, borderRadius: 5 },
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: "#10121466" },
  sheet: {
    maxHeight: "92%",
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 36,
    gap: 14,
  },
});
