import { router } from "expo-router";
import { useState } from "react";

import { isNicknameAvailable } from "@/api/auth";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { useSignupDraft } from "@/stores/signup";
import { isNickname } from "@/utils/validation";

export default function NicknameStep() {
  const update = useSignupDraft((s) => s.update);
  const [nickname, setNickname] = useState(
    () => useSignupDraft.getState().nickname,
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const next = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const value = nickname.trim();
      if (await isNicknameAvailable(value)) {
        update({ nickname: value });
        router.push("/signup/password");
      } else {
        setError("이미 쓰고 있는 닉네임이에요.");
      }
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      back
      step="1 / 4"
      title="닉네임을 알려주세요"
      description="모임에서 사용할 이름이에요."
      footer={
        <Button
          label="다음"
          disabled={!isNickname(nickname)}
          loading={loading}
          onPress={next}
        />
      }
    >
      <TextField
        label="닉네임"
        hideLabel
        placeholder="닉네임"
        style={{ fontSize: 24 }}
        maxLength={12}
        value={nickname}
        onChangeText={(value) => {
          setNickname(value);
          setError("");
        }}
        error={error}
        hint="2~12자 이내로 입력해 주세요."
      />
    </Screen>
  );
}
