import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { toApiError } from "@/api/client";
import { ACCOUNT_API_READY, changePassword } from "@/api/settings";
import {
  SettingsButton,
  SettingsScreen,
  settingsColors,
} from "@/components/SettingsLayout";
import { TextField } from "@/components/TextField";
import { colors } from "@/constants/theme";
import { showAlert } from "@/utils/dialog";
import { isPassword } from "@/utils/validation";

export default function ChangePasswordScreen() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const same = !!next && next === current;
  const valid = !!current && isPassword(next) && !same && confirm === next;

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      await changePassword(current, next);
      showAlert("비밀번호 변경", "비밀번호를 바꿨어요.");
      router.back();
    } catch (e) {
      setError(toApiError(e).message);
      setLoading(false);
    }
  };

  const field = {
    secureTextEntry: true,
    maxLength: 16,
    style: styles.input,
    editable: ACCOUNT_API_READY && !loading,
  };

  return (
    <SettingsScreen
      gap={46}
      title="비밀번호 변경"
      description="현재 비밀번호를 확인한 뒤 새 비밀번호로 바꿔요."
      footer={
        <>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <SettingsButton
            label="비밀번호 변경하기"
            disabled={!ACCOUNT_API_READY || !valid}
            loading={loading}
            onPress={submit}
          />
        </>
      }
    >
      <View style={styles.fields}>
        {!ACCOUNT_API_READY && (
          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>아직 준비 중이에요</Text>
            <Text style={styles.noticeText}>
              비밀번호 변경은 서버 기능이 준비되면 쓸 수 있어요.
            </Text>
          </View>
        )}
        <TextField
          {...field}
          label="현재 비밀번호"
          textContentType="password"
          value={current}
          onChangeText={setCurrent}
        />
        <TextField
          {...field}
          label="새 비밀번호"
          textContentType="newPassword"
          value={next}
          onChangeText={setNext}
          hint="영문·숫자·특수문자를 모두 포함한 8~16자"
          error={
            same
              ? "현재 비밀번호와 다르게 입력해 주세요."
              : next && !isPassword(next)
                ? "영문·숫자·특수문자를 모두 넣어 8~16자"
                : undefined
          }
        />
        <TextField
          {...field}
          label="새 비밀번호 확인"
          textContentType="newPassword"
          value={confirm}
          onChangeText={setConfirm}
          error={
            confirm && confirm !== next ? "비밀번호가 서로 달라요." : undefined
          }
        />
      </View>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 28 },
  input: { fontSize: 13.7 },
  notice: {
    padding: 15,
    gap: 10,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  noticeTitle: { fontSize: 13, fontWeight: "700", color: settingsColors.text },
  noticeText: { fontSize: 12, lineHeight: 17, color: settingsColors.subText },
  error: {
    marginBottom: 8,
    fontSize: 12,
    color: colors.danger,
    textAlign: "center",
  },
});
