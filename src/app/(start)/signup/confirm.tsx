import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { getTerms, signup } from "@/api/auth";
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
  const terms = useQuery({ queryKey: ["terms"], queryFn: getTerms });
  const list = terms.data ?? [];

  if (!done && (!nickname || !password)) return <Redirect href="/signup" />;

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    const { reset } = useSignupDraft.getState();
    try {
      // 가입 버튼을 누르면 필수 약관에 동의한 것으로 보낸다. 선택 약관은 동의하지 않은 것으로 보낸다.
      // 가입하면 바로 로그인된다.
      const result = await signup({
        nickname,
        password,
        agreements: list.map((t) => ({
          termsCode: t.termsCode,
          version: t.version,
          agreed: t.required,
        })),
      });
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

  const required = list.filter((t) => t.required);

  return (
    <Screen
      back
      step="3 / 3"
      title="비밀번호를 확인할게요"
      description="앞에서 입력한 비밀번호를 한 번 더 입력해 주세요."
      footer={
        <>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              가입을 완료하면 아래 약관에 동의한 것으로 봐요.
            </Text>
            <View style={styles.links}>
              {required.map((t) => (
                <Pressable
                  key={t.termsCode}
                  accessibilityRole="link"
                  disabled={!t.url}
                  onPress={() => openBrowserAsync(t.url)}
                >
                  <Text style={styles.link}>{t.title}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          {terms.isError && (
            <Button
              variant="text"
              label="약관을 못 불러왔어요. 다시 시도"
              onPress={() => terms.refetch()}
            />
          )}
          <Button
            label="가입 완료"
            onPress={submit}
            disabled={confirm !== password || list.length === 0}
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
  notice: { gap: 6, alignItems: "center" },
  noticeText: { fontSize: 12, color: colors.subText },
  links: {
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  link: {
    fontSize: 12,
    color: colors.subText,
    textDecorationLine: "underline",
  },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
