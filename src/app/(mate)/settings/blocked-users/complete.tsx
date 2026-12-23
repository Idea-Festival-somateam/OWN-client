import { router } from "expo-router";

import { Button } from "@/components/Button";
import { MateMessage } from "@/components/MateMessage";
import { Screen } from "@/components/Screen";

export default function UnblockCompleteScreen() {
  return (
    <Screen
      footer={
        <Button
          label="차단 목록으로"
          onPress={() => router.dismissTo("/settings/blocked-users")}
        />
      }
    >
      <MateMessage
        caption="계정 관리"
        title="차단을 해제했어요"
        description={
          "변경한 설정은 차단 사용자 목록에서\n다시 확인할 수 있어요."
        }
      />
    </Screen>
  );
}
