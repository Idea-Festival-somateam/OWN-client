import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";

// 비회원이 참가·추천·채팅을 누르면 다른 화면에서 이렇게 연다.
// router.push({ pathname: "/login-required", params: { returnTo: "/posts/42" } })
export default function LoginRequired() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();

  return (
    <Screen
      back
      footer={
        <>
          <Button
            label="로그인하기"
            onPress={() =>
              router.push({ pathname: "/login", params: { returnTo } })
            }
          />
          <Button
            variant="text"
            label="모임 둘러보기"
            onPress={() => router.replace("/unUser/explore")}
          />
        </>
      }
    >
      <View style={styles.center}>
        <Image
          source={require("../../../assets/images/login-required.png")}
          style={styles.art}
          contentFit="contain"
          accessibilityLabel="농구공을 든 OWN 캐릭터"
        />
        <Text style={styles.title}>로그인하고 함께 운동해요!</Text>
        <Text style={styles.sub}>
          {
            "모임 상세는 로그인 전에도 볼 수 있어요.\n참가 신청은 로그인 후 진행할 수 있습니다."
          }
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  art: { width: 220, height: 220 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  sub: {
    textAlign: "center",
    fontSize: 13,
    lineHeight: 20,
    color: colors.subText,
  },
});
