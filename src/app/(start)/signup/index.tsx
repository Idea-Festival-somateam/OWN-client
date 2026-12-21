import { router } from "expo-router";
import { useEffect, useState } from "react";

import { sendEmailCode, verifyEmailCode } from "@/api/auth";
import { toApiError, USE_MOCK } from "@/api/client";
import { MOCK_CODE } from "@/api/mock";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { useSignupDraft } from "@/stores/signup";
import { isEmail } from "@/utils/validation";

export default function EmailStep() {
  const update = useSignupDraft((s) => s.update);
  const [email, setEmail] = useState(() => useSignupDraft.getState().email);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState<{ expiresAt: number; resendAt: number } | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!sent) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [sent]);

  // 남은 시간은 시각 차이로 계산해서 앱이 백그라운드에 있어도 맞는다.
  const secondsUntil = (time?: number) => (time ? Math.max(0, Math.ceil((time - now) / 1000)) : 0);
  const left = secondsUntil(sent?.expiresAt);
  const resendIn = secondsUntil(sent?.resendAt);
  const normalized = email.trim().toLowerCase();

  const run = async (task: () => Promise<void>) => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setLoading(false);
    }
  };

  const send = () =>
    run(async () => {
      const result = await sendEmailCode(normalized);
      setCode("");
      setSent({
        expiresAt: Date.parse(result.expiresAt),
        resendAt: Date.parse(result.resendAvailableAt),
      });
      setNow(Date.now());
    });

  const verify = () =>
    run(async () => {
      const verificationToken = await verifyEmailCode(normalized, code);
      update({ email: normalized, verificationToken });
      router.push("/signup/password");
    });

  return (
    <Screen
      back
      step="1 / 5"
      title="이메일을 알려주세요"
      description="로그인할 때 사용할 이메일이에요."
      footer={
        sent ? (
          <Button
            label="확인"
            onPress={verify}
            disabled={code.length !== 6 || left === 0}
            loading={loading}
          />
        ) : (
          <Button
            label="인증코드 받기"
            onPress={send}
            disabled={!isEmail(normalized)}
            loading={loading}
          />
        )
      }
    >
      <TextField
        label="이메일"
        placeholder="own@example.com"
        keyboardType="email-address"
        value={email}
        onChangeText={(value) => {
          // 이메일을 고치면 코드를 다시 받는다.
          setEmail(value);
          setSent(null);
          setError("");
        }}
        error={sent ? undefined : error}
      />
      {sent && (
        <>
          <TextField
            label="인증코드"
            placeholder="6자리 숫자"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            maxLength={6}
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
            error={error}
            hint={
              left === 0
                ? "코드가 만료됐어요. 새로 받아 주세요."
                : `남은 시간 ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` +
                  (USE_MOCK ? ` · 가짜 서버 코드 ${MOCK_CODE}` : "")
            }
          />
          <Button
            variant="text"
            label={resendIn > 0 ? `${resendIn}초 뒤 다시 보낼 수 있어요` : "인증코드 다시 받기"}
            onPress={send}
            disabled={resendIn > 0}
          />
        </>
      )}
    </Screen>
  );
}
