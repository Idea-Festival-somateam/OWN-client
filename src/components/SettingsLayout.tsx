import { router } from "expo-router";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { colors } from "@/constants/theme";

// 피그마 설정 화면(F · 내 활동·설정)에만 쓰는 색
export const settingsColors = {
  text: "#141619",
  subText: "#7A828B",
  line: "#E8EBEE",
  soft: "#FFF1ED",
} as const;

type ScreenProps = {
  children: ReactNode;
  /** 없으면 뒤로 버튼도 나오지 않는다(완료 화면) */
  title?: string;
  description?: string;
  /** 제목(설명)과 내용 사이 간격. 화면마다 다르다. */
  gap?: number;
  footer?: ReactNode;
};

/** 설정 화면들의 공통 틀 */
export function SettingsScreen({
  children,
  title,
  description,
  gap = 0,
  footer,
}: ScreenProps) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {title && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="뒤로"
                hitSlop={14}
                style={styles.back}
                onPress={() =>
                  router.canGoBack()
                    ? router.back()
                    : router.replace("/settings")
                }
              >
                <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M15 18L9 12L15 6"
                    stroke={settingsColors.text}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </Pressable>
              <Text style={styles.title}>{title}</Text>
            </>
          )}
          {description && <Text style={styles.description}>{description}</Text>}
          <View style={[styles.flex, { marginTop: gap }]}>{children}</View>
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export function SettingsButton({
  label,
  onPress,
  disabled,
  loading,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      {loading ? (
        <ActivityIndicator color={colors.white} />
      ) : (
        <Text style={styles.buttonLabel}>{label}</Text>
      )}
    </Pressable>
  );
}

/** 검은 버튼 아래에 놓는 글자 버튼 */
export function SettingsLink({ label, onPress, disabled }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={{ top: 6, bottom: 14 }}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.linkLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingBottom: 24 },
  back: { alignSelf: "flex-start", marginTop: 17, marginLeft: -2 },
  title: {
    marginTop: 7,
    fontSize: 21,
    lineHeight: 31,
    fontWeight: "700",
    color: settingsColors.text,
  },
  description: {
    marginTop: 9,
    fontSize: 11,
    lineHeight: 16,
    color: settingsColors.subText,
  },
  footer: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16 },
  button: {
    minHeight: 42,
    marginBottom: 18,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.text,
  },
  disabled: { backgroundColor: colors.disabled },
  pressed: { opacity: 0.75 },
  buttonLabel: { fontSize: 13, fontWeight: "500", color: colors.white },
  link: { marginTop: -12, paddingVertical: 4, alignItems: "center" },
  linkLabel: { fontSize: 11, lineHeight: 16, color: settingsColors.subText },
});
