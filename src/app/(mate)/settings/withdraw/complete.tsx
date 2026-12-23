import { router } from "expo-router";

import { MateMessage } from "@/components/MateMessage";
import { SettingsButton, SettingsScreen } from "@/components/SettingsLayout";

export default function WithdrawCompleteScreen() {
  return (
    <SettingsScreen
      footer={
        <SettingsButton
          label="시작 화면으로"
          onPress={() => router.replace("/")}
        />
      }
    >
      <MateMessage
        caption="계정 처리 완료"
        title="그동안 함께해 줘서 고마워요"
        description={"계정 탈퇴가 완료되었어요.\n언젠가 운동장에서 또 만나요!"}
      />
    </SettingsScreen>
  );
}
