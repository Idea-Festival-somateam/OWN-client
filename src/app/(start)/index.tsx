import { Image } from "expo-image";
import { Redirect, router, useRootNavigationState } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";

export default function Welcome() {
  const key = useRootNavigationState()?.key;

  // 앱을 켤 때 이미 로그인돼 있으면 홈으로.
  // 이 화면에 있는 동안의 로그인은 각 화면이 이동을 맡는다.
  const [startedLoggedIn] = useState(() => useSession.getState().isLoggedIn);

  if (startedLoggedIn && key) {
    return <Redirect href="/meetings/create/sport" />;
  }

  return (
    <Screen
      footer={
        <>
          <Button
            variant="text"
            label="로그인 없이 둘러보기 ›"
            onPress={() => router.push("/unUser/home" as any)}
          />

          <Button label="로그인" onPress={() => router.push("/login")} />

          <Button
            variant="text"
            bold
            label="처음이라면 회원가입"
            onPress={() => router.push("/signup")}
          />
        </>
      }
    >
      <View>
        <Text style={styles.logo}>
          own<Text style={styles.dot}> •</Text>
        </Text>

        <Text style={styles.headline}>{"오늘 운동,\n누구랑 할까요?"}</Text>

        <Text style={styles.sub}>
          가까운 동네에서 함께할 운동 메이트를 찾아요.
        </Text>
      </View>

      <View style={styles.art}>
        <Image
          source={require("../../../assets/images/welcome.png")}
          style={styles.image}
          contentFit="contain"
          accessibilityLabel="운동하는 캐릭터들"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: {
    fontSize: 36,
    fontWeight: "900",
    color: colors.text,
  },
  dot: {
    color: colors.accent,
  },
  headline: {
    marginTop: 24,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "800",
    color: colors.text,
  },
  sub: {
    marginTop: 12,
    fontSize: 14,
    color: colors.subText,
  },
  art: {
    flexGrow: 1,
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    aspectRatio: 1448 / 1086,
  },
});
