import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { toApiError } from "@/api/client";
import { getMyProfile } from "@/api/profile";
import { ACCOUNT_API_READY, withdraw } from "@/api/settings";
import {
  SettingsButton,
  SettingsLink,
  SettingsScreen,
  settingsColors,
} from "@/components/SettingsLayout";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";

export default function WithdrawVerifyScreen() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      await withdraw(password);
      // 계정이 사라졌으니 토큰을 지우고, 뒤로 가도 이전 화면이 나오지 않게 한다.
      await useSession.getState().signOut();
      if (router.canDismiss()) router.dismissAll();
      router.replace("/settings/withdraw/complete");
    } catch (e) {
      setError(toApiError(e).message);
      setLoading(false);
    }
  };

  return (
    <SettingsScreen
      gap={75}
      title="본인 확인"
      description="계정 탈퇴 요청 전에 비밀번호를 확인해요."
      footer={
        <>
          <SettingsButton
            label="탈퇴 요청하기"
            disabled={!ACCOUNT_API_READY || !password}
            loading={loading}
            onPress={submit}
          />
          <SettingsLink
            label="돌아가기"
            disabled={loading}
            onPress={() => router.dismissTo("/settings")}
          />
        </>
      }
    >
      <View style={styles.group}>
        <Text style={styles.label}>닉네임</Text>
        <View style={styles.field}>
          <Text style={styles.nickname}>
            {me.data?.nickname ??
              (me.isError ? toApiError(me.error).message : "불러오는 중...")}
          </Text>
        </View>
      </View>
      <View style={styles.group}>
        <Text style={styles.label}>비밀번호</Text>
        <TextInput
          accessibilityLabel="비밀번호"
          style={[styles.field, styles.input, !!error && styles.fieldError]}
          placeholder="비밀번호를 입력해 주세요"
          placeholderTextColor={settingsColors.subText}
          secureTextEntry
          textContentType="password"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={16}
          editable={ACCOUNT_API_READY && !loading}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError("");
          }}
        />
        {!!error && <Text style={styles.error}>{error}</Text>}
      </View>
      <View style={styles.warning}>
        <Text style={styles.warningText}>
          {ACCOUNT_API_READY
            ? "계정 삭제 후에는 기존 계정으로\n다시 로그인할 수 없어요."
            : "회원 탈퇴는 아직 준비 중이에요.\n서버 기능이 준비되면 요청할 수 있어요."}
        </Text>
      </View>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 44, gap: 13 },
  label: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "700",
    color: settingsColors.text,
  },
  field: {
    height: 48,
    paddingHorizontal: 14,
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
  },
  input: { fontSize: 12, color: settingsColors.text },
  fieldError: { borderColor: colors.danger },
  nickname: { fontSize: 13, color: settingsColors.text },
  error: { fontSize: 12, color: colors.danger },
  warning: {
    height: 93,
    marginTop: 16,
    paddingTop: 16,
    paddingHorizontal: 15,
    borderRadius: 14,
    backgroundColor: settingsColors.soft,
  },
  warningText: { fontSize: 12, lineHeight: 14, color: settingsColors.text },
});
