import { Redirect, router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { GENDERS } from "@/constants/options";
import { colors } from "@/constants/theme";
import { useSignupDraft } from "@/stores/signup";
import type { Gender } from "@/types/user";
import { formatBirthDate, getAge } from "@/utils/validation";

export default function InfoStep() {
  const nickname = useSignupDraft((s) => s.nickname);
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const age = getAge(birthDate);

  if (!nickname) return <Redirect href="/signup" />;

  let error: string | undefined;
  if (birthDate.length === 10 && age === null) error = "날짜를 다시 확인해 주세요.";
  else if (age !== null && age < 14) error = "만 14세 이상만 가입할 수 있어요.";

  return (
    <Screen
      back
      step="4 / 5"
      title="조금만 더 알려주세요"
      description="모임 참가 조건을 확인할 때 사용해요. 성별과 나이대 공개는 나중에 끌 수 있어요."
      footer={
        <Button
          label="다음"
          disabled={age === null || age < 14 || !gender}
          onPress={() =>
            router.push({ pathname: "/signup/terms", params: { birthDate, gender: gender! } })
          }
        />
      }
    >
      <TextField
        label="생년월일"
        placeholder="2008-03-15"
        keyboardType="number-pad"
        value={birthDate}
        onChangeText={(v) => setBirthDate(formatBirthDate(v))}
        error={error}
        hint="숫자 8자리로 입력해 주세요."
      />
      <View style={styles.group}>
        <Text style={styles.label}>성별</Text>
        <View style={styles.row}>
          {GENDERS.map((g) => (
            <Chip
              key={g.code}
              label={g.label}
              selected={gender === g.code}
              onPress={() => setGender(g.code)}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  label: { fontSize: 13, color: colors.subText },
  row: { flexDirection: "row", gap: 8 },
});
