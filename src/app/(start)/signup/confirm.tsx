import { Redirect, router } from "expo-router";
import { useState } from "react";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { useSignupDraft } from "@/stores/signup";

export default function PasswordConfirmStep() {
  const password = useSignupDraft((s) => s.password);
  const [confirm, setConfirm] = useState("");

  if (!password) return <Redirect href="/signup" />;

  return (
    <Screen
      back
      step="3 / 4"
      title="비밀번호를 확인할게요"
      description="앞에서 입력한 비밀번호를 다시 입력해 주세요."
      footer={
        <Button
          label="다음"
          disabled={confirm !== password}
          onPress={() => router.push("/signup/terms")}
        />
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
