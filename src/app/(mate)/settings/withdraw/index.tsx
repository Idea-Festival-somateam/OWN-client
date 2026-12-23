import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";

export default function WithdrawScreen() {
  return (
    <Screen
      back
      title="회원 탈퇴"
      description="떠나기 전에 확인해 주세요."
      footer={
        <>
          <Button
            label="탈퇴 절차 계속하기"
            onPress={() => router.push("/settings/withdraw/verify")}
          />
          <Button
            variant="text"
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
      <View style={styles.checks}>
        <Text style={styles.heading}>탈퇴 전 확인 사항</Text>
        <Text style={styles.text}>
          • 참가 중인 모임의 상태를 확인해 주세요.{"\n"}• 진행 중인 모집글이
          있다면 정리해 주세요.{"\n"}• 필요한 대화 내용은 미리 확인해 주세요.
        </Text>
      </View>
      <Text style={styles.sub}>
        다음 단계에서 본인 확인이 필요할 수 있어요.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  warning: {
    padding: 18,
    paddingBottom: 28,
    gap: 20,
    borderRadius: 15,
    backgroundColor: colors.accentSoft,
  },
  question: { fontSize: 18, fontWeight: "800", color: colors.text },
  checks: { gap: 16 },
  heading: { fontSize: 15, fontWeight: "800", color: colors.text },
  text: { fontSize: 13, lineHeight: 20, color: colors.text },
  sub: { fontSize: 12, color: colors.subText },
});
