import { router } from "expo-router";

import { Button } from "@/components/Button";
import { MateMessage } from "@/components/MateMessage";
import { Screen } from "@/components/Screen";

export default function WithdrawCompleteScreen() {
  return (
    <Screen
      footer={
        <Button label="시작 화면으로" onPress={() => router.replace("/")} />
      }
    >
      <MateMessage
        caption="계정 처리 완료"
        title="그동안 함께해 줘서 고마워요"
        description={"계정 탈퇴가 완료되었어요.\n언젠가 운동장에서 또 만나요!"}
      />
    </Screen>
  );
}
