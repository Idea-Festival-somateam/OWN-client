import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

/**
 * 아래에서 올라오는 시트. 내용이 여러 단계면 Modal 하나에서 내용만 바꾼다.
 * Modal을 따로 두면 iOS에서 앞의 것이 닫히는 동안 다음 것이 뜨지 않는다.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel="닫기"
          onPress={onClose}
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}

export function SheetTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function SheetBody({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

/** 시트 아래쪽의 닫기·취소 */
export function SheetText({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      style={styles.text}
      onPress={onPress}
    >
      <Text style={styles.textLabel}>{label}</Text>
    </Pressable>
  );
}

/** 이름 › 모양의 메뉴 한 줄. value는 화살표 앞의 강조 글자다 */
export function MenuRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" style={styles.row} onPress={onPress}>
      <Text style={styles.rowText}>{label}</Text>
      {value && <Text style={styles.rowValue}>{value}</Text>}
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    gap: 12,
  },
  title: { fontSize: 19, fontWeight: "800", color: colors.text },
  body: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.subText,
    marginBottom: 8,
  },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowText: { flex: 1, fontSize: 15, color: colors.text },
  rowValue: { fontSize: 12, fontWeight: "700", color: colors.accent },
  chevron: { fontSize: 20, color: colors.subText },
  text: { alignItems: "center", paddingVertical: 12 },
  textLabel: { fontSize: 14, color: colors.subText },
});
