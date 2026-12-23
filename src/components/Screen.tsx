import { router } from "expo-router";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

type Props = {
  children: ReactNode;
  footer?: ReactNode;
  back?: boolean;
  step?: string;
  top?: ReactNode;
  title?: string;
  /** 제목 오른쪽에 놓는 버튼 */
  action?: ReactNode;
  description?: string;
};

export function Screen({
  children,
  footer,
  back,
  step,
  top,
  title,
  action,
  description,
}: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {back && (
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="뒤로"
              hitSlop={12}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/")
              }
            >
              <Text style={styles.back}>‹</Text>
            </Pressable>
            {step && <Text style={styles.step}>{step}</Text>}
          </View>
        )}
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {top}
          {title && (
            <View style={styles.titleRow}>
              <Text style={styles.title}>{title}</Text>
              {action}
            </View>
          )}
          {description && <Text style={styles.description}>{description}</Text>}
          <View style={styles.body}>{children}</View>
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    height: 48,
  },
  back: { fontSize: 34, lineHeight: 38, color: colors.text },
  step: { fontSize: 13, color: colors.subText },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
    flexGrow: 1,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { flexShrink: 1, fontSize: 22, fontWeight: "800", color: colors.text },
  description: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: colors.subText,
  },
  body: { marginTop: 32, gap: 24, flexGrow: 1 },
  footer: { paddingHorizontal: 20, paddingBottom: 12, gap: 4 },
});
