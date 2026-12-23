import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import {
  SettingsButton,
  SettingsLink,
  SettingsScreen,
  settingsColors,
} from "@/components/SettingsLayout";

export default function WithdrawScreen() {
  return (
    <SettingsScreen
      gap={52}
      title="회원 탈퇴"
      description="떠나기 전에 확인해 주세요."
      footer={
        <>
          <SettingsButton
            label="탈퇴 절차 계속하기"
            onPress={() => router.push("/settings/withdraw/verify")}
          />
          <SettingsLink
            label="계정 유지하기"
            onPress={() => router.dismissTo("/settings")}
          />
        </>
      }
    >
      <View style={styles.warning}>
        <Text style={styles.question}>회원 탈퇴를 진행할까요?</Text>
        <Text style={styles.text}>
          탈퇴 시 계정 접근이 종료되며,{"\n"}모임·채팅·신고 기록의 처리 방식은
          {"\n"}개인정보 처리방침과 운영 정책을 따라요.
        </Text>
      </View>
      <View>
        <Text style={styles.heading}>탈퇴 전 확인 사항</Text>
        <Text style={styles.text}>
          • 참가 중인 모임의 상태를 확인해 주세요.{"\n"}• 진행 중인 모집글이
          있다면 정리해 주세요.{"\n"}• 필요한 대화 내용은 미리 확인해 주세요.
        </Text>
      </View>
      <Text style={styles.sub}>
        다음 단계에서 본인 확인이 필요할 수 있어요.
      </Text>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  warning: {
    height: 174,
    marginBottom: 46,
    paddingTop: 19,
    paddingHorizontal: 16,
    gap: 29,
    borderRadius: 15,
    backgroundColor: settingsColors.soft,
  },
  question: {
    fontSize: 17.4,
    lineHeight: 25,
    fontWeight: "700",
    color: settingsColors.text,
  },
  heading: {
    marginBottom: 25,
    fontSize: 14.7,
    lineHeight: 21,
    fontWeight: "700",
    color: settingsColors.text,
  },
  text: { fontSize: 12, lineHeight: 14, color: settingsColors.text },
  sub: { marginTop: 100, fontSize: 11, color: settingsColors.subText },
});
