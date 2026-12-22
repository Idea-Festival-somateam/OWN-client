import { Redirect, router } from "expo-router";
import { useState } from "react";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { useSignupDraft } from "@/stores/signup";
import { isPassword } from "@/utils/validation";

export default function PasswordStep() {
  const { nickname, update } = useSignupDraft();
  const [password, setPassword] = useState("");

  if (!nickname) return <Redirect href="/signup" />;

  return (
    <Screen
      back
      step="2 / 4"
      title="비밀번호를 설정해 주세요"
      description="OWN을 안전하게 이용하기 위한 비밀번호예요."
      footer={
        <Button
          label="다음"
          disabled={!isPassword(password)}
          onPress={() => {
            update({ password });
            router.push("/signup/confirm" as any);
          }}
        />
      }
    >
      <TextField
        label="비밀번호"
        hideLabel
        secureTextEntry
        textContentType="newPassword"
        maxLength={16}
        value={password}
        onChangeText={setPassword}
        hint="영문·숫자·특수문자를 모두 포함한 8~16자"
        error={
          password && !isPassword(password)
            ? "영문·숫자·특수문자를 모두 넣어 8~16자"
            : undefined
        }
      />
    </Screen>
  );
}
