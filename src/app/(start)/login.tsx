import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { login } from "@/api/auth";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import { goAfterLogin } from "@/utils/returnTo";

export default function Login() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const signIn = useSession((s) => s.signIn);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const canSubmit = !!email.trim() && !!password;

  const submit = async () => {
    if (!canSubmit || loading) return;
    setLoading(true);
    setError("");
    try {
      const result = await login(email.trim().toLowerCase(), password);
      await signIn(result);
      // 관심 종목·활동 지역을 아직 안 정했으면 설정 화면으로 보낸다.
      if (result.user.onboardingCompleted) {
        goAfterLogin(returnTo);
      } else {
        if (router.canDismiss()) router.dismissAll();
        router.replace("/onboarding/sports");
      }
    } catch (e) {
      setError(toApiError(e).message);
      setLoading(false);
    }
  };

  return (
    <Screen
      back
      top={<Text style={styles.brand}>OWN</Text>}
      title="다시 만나서 반가워요!"
      description="닉네임과 비밀번호로 로그인해 주세요."
      footer={
        <>
          <Button
            label="로그인"
            onPress={submit}
            disabled={!canSubmit}
            loading={loading}
          />

          <Button
            variant="text"
            bold
            label="아직 회원이 아니신가요?  회원가입"
            onPress={() => router.push("/signup")}
          />
        </>
      }
    >
      <TextField
        label="닉네임"
        placeholder="닉네임을 입력해 주세요"
        keyboardType="email-address"
        textContentType="emailAddress"
        value={email}
        onChangeText={setEmail}
      />
      <TextField
        label="비밀번호"
        placeholder="비밀번호를 입력해 주세요"
        secureTextEntry
        textContentType="password"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
      />
      {!!error && (
        <View style={styles.errorBox} accessibilityRole="alert">
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: {
    marginBottom: 24,
    fontSize: 40,
    fontWeight: "800",
    color: colors.text,
  },
  errorBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.accentSoft,
  },
  errorText: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
