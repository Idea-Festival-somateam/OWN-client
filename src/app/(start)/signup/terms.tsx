import { useQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { getTerms, signup } from "@/api/auth";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import { useSignupDraft } from "@/stores/signup";
import type { Gender } from "@/types/user";

export default function TermsStep() {
  const { birthDate, gender } = useLocalSearchParams<{ birthDate: string; gender: Gender }>();
  const [agreed, setAgreed] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const nickname = useSignupDraft((s) => s.nickname);
  const terms = useQuery({ queryKey: ["terms"], queryFn: getTerms });
  const list = terms.data ?? [];
  const ok = list.length > 0 && list.every((t) => !t.required || agreed.includes(t.termsCode));

  if (!done && (!nickname || !birthDate || !gender)) return <Redirect href="/signup" />;

  const toggle = (code: string) =>
    setAgreed((list) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]));

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    const { email, verificationToken, password, reset } = useSignupDraft.getState();
    try {
      // 가입하면 바로 로그인된다.
      const result = await signup({
        verificationToken,
        email,
        password,
        nickname,
        birthDate,
        gender,
        agreements: list.map((t) => ({
          termsCode: t.termsCode,
          version: t.version,
          agreed: agreed.includes(t.termsCode),
        })),
      });
      setDone(true);
      await useSession.getState().signIn(result);
      router.dismissAll();
      router.replace("/onboarding/sports");
      reset();
    } catch (e) {
      const apiError = toApiError(e);
      setError(apiError.message);
      setLoading(false);
      // 이메일 인증(30분)이 지났으면 처음부터 다시 한다.
      if (apiError.code === "EMAIL_NOT_VERIFIED") router.dismissTo("/signup");
    }
  };

  return (
    <Screen
      back
      step="5 / 5"
      title="약관에 동의해 주세요"
      footer={<Button label="가입 완료" onPress={submit} disabled={!ok} loading={loading} />}
    >
      <View>
        {list.map((t) => {
          const checked = agreed.includes(t.termsCode);
          return (
            <View key={t.termsCode} style={styles.row}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                onPress={() => toggle(t.termsCode)}
                style={styles.agree}
              >
                <Text style={[styles.check, checked && styles.checked]}>✓</Text>
                <Text style={styles.label}>
                  ({t.required ? "필수" : "선택"}) {t.title}
                </Text>
              </Pressable>
              {!!t.url && (
                <Pressable accessibilityRole="link" onPress={() => openBrowserAsync(t.url)}>
                  <Text style={styles.view}>보기</Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
      {terms.isError && (
        <Button
          variant="text"
          label="약관을 못 불러왔어요. 다시 시도"
          onPress={() => terms.refetch()}
        />
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  agree: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  view: { fontSize: 13, color: colors.subText },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  check: { fontSize: 18, fontWeight: "900", color: colors.disabled },
  checked: { color: colors.accent },
  label: { fontSize: 15, color: colors.text },
  error: { color: colors.danger, fontSize: 13 },
});
