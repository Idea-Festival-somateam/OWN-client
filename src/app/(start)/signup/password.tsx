import { Redirect, router } from "expo-router";
import { useState } from "react";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { useSignupDraft } from "@/stores/signup";
import { isPassword } from "@/utils/validation";

export default function PasswordStep() {
  const { email, update } = useSignupDraft();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const valid = isPassword(password) && password === confirm;

  if (!email) return <Redirect href="/signup" />;

  return (
    <Screen
      back
      step="2 / 5"
      title="비밀번호를 설정해 주세요"
      description="OWN을 안전하게 이용하기 위한 비밀번호예요."
      footer={
        <Button
          label="다음"
          disabled={!valid}
          onPress={() => {
            update({ password });
            router.push("/signup/nickname");
          }}
        />
      }
    >
      <TextField
        label="비밀번호"
        secureTextEntry
        textContentType="newPassword"
        maxLength={16}
        value={password}
        onChangeText={setPassword}
        hint="영문·숫자·특수문자를 모두 포함한 8~16자"
        error={
          password && !isPassword(password) ? "영문·숫자·특수문자를 모두 넣어 8~16자" : undefined
        }
      />
      <TextField
        label="비밀번호 확인"
        secureTextEntry
        textContentType="newPassword"
        maxLength={16}
        value={confirm}
        onChangeText={setConfirm}
        error={confirm && confirm !== password ? "비밀번호가 서로 달라요." : undefined}
      />
    </Screen>
  );
}
