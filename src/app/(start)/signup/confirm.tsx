import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { signup } from "@/api/auth";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import { useSignupDraft } from "@/stores/signup";

export default function PasswordConfirmStep() {
  const { nickname, password } = useSignupDraft();
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (!done && (!nickname || !password)) return <Redirect href="/signup" />;

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    const { reset } = useSignupDraft.getState();
    try {
      // 가입하면 바로 로그인된다.
      const result = await signup({ nickname, password });
      setDone(true);
      await useSession.getState().signIn(result);
      router.dismissAll();
      router.replace("/onboarding/sports");
      reset();
    } catch (e) {
      setError(toApiError(e).message);
      setLoading(false);
    }
  };

  return (
    <Screen
      back
      step="3 / 3"
      title="비밀번호를 확인할게요"
      description="앞에서 입력한 비밀번호를 한 번 더 입력해 주세요."
      footer={
        <>
          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            onPress={() => router.push("/ai-guide")}
          >
            <Text style={styles.ai}>
              참가자 댓글과 단체 채팅은 AI가 검사해요.{"\n"}
              <Text style={styles.aiLink}>AI 사용 안내 보기 ›</Text>
            </Text>
          </Pressable>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button
            label="가입 완료"
            onPress={submit}
            disabled={confirm !== password}
            loading={loading}
          />
        </>
      }
    >
      <TextField
        label="비밀번호 확인"
        hideLabel
        secureTextEntry
        textContentType="newPassword"
        maxLength={16}
        value={confirm}
        onChangeText={setConfirm}
        hint="앞에서 입력한 비밀번호를 입력해 주세요."
        error={
          confirm && confirm !== password
            ? "비밀번호가 서로 달라요."
            : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  ai: { fontSize: 11, lineHeight: 17, color: colors.subText },
  aiLink: { fontWeight: "700", color: colors.text },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
