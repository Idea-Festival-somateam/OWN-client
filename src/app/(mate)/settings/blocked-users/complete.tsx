import { router } from "expo-router";

import { MateMessage } from "@/components/MateMessage";
import { SettingsButton, SettingsScreen } from "@/components/SettingsLayout";

export default function UnblockCompleteScreen() {
  return (
    <SettingsScreen
      footer={
        <SettingsButton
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
    </SettingsScreen>
  );
}
