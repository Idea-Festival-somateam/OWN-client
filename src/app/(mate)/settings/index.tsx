import { Redirect, router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { logout } from "@/api/auth";
import { SettingsScreen, settingsColors } from "@/components/SettingsLayout";
import { useSession } from "@/stores/session";
import { askConfirm } from "@/utils/dialog";

export default function Settings() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const [leaving, setLeaving] = useState(false);

  if (!isLoggedIn && !leaving) {
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: "/settings" },
        }}
      />
    );
  }

  const signOut = async () => {
    if (leaving) return;
    if (
      !(await askConfirm("로그아웃", "이 기기에서 로그아웃할까요?", "로그아웃"))
    )
      return;
    setLeaving(true);
    // 서버에 알리지 못해도(네트워크 오류 등) 이 기기에서는 로그아웃한다.
    await logout().catch(() => {});
    await useSession.getState().signOut();
    if (router.canDismiss()) router.dismissAll();
    router.replace("/");
  };

  return (
    <SettingsScreen title="설정" gap={42}>
      <View>
        <Text style={styles.heading}>계정</Text>
        <Item title="비밀번호 변경" href="/settings/password" />
        <Item title="알림 설정" href="/settings/notifications" />
        <Item title="차단한 사용자" href="/settings/blocked-users" />
      </View>
      <View style={styles.divided}>
        <Text style={styles.heading}>서비스</Text>
        <Item title="개인정보 공개 설정" href="/settings/privacy" />
        <Item title="AI 사용 안내" href="/ai-guide" />
        <Item title="로그아웃" onPress={signOut} disabled={leaving} />
      </View>
      <Pressable
        accessibilityRole="button"
        hitSlop={12}
        style={styles.withdraw}
        onPress={() => router.push("/settings/withdraw")}
      >
        <Text style={styles.withdrawLabel}>회원 탈퇴</Text>
      </Pressable>
    </SettingsScreen>
  );
}

function Item({
  title,
  href,
  onPress,
  disabled,
}: {
  title: string;
  href?: Href;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      onPress={onPress ?? (() => href && router.push(href))}
    >
      <Text style={styles.itemLabel}>{title}</Text>
      <Svg width={17.4} height={17.4} viewBox="0 0 17.4046 17.4046" fill="none">
        <Path
          d="M6.52675 13.0531L10.8779 8.70193L6.52675 4.35079"
          stroke="#A0A6AD"
          strokeWidth={1.30534}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  divided: {
    marginTop: 20,
    paddingTop: 23,
    borderTopWidth: 1,
    borderTopColor: settingsColors.line,
  },
  heading: {
    fontSize: 15.5,
    lineHeight: 23,
    fontWeight: "700",
    color: settingsColors.text,
  },
  item: {
    height: 62.3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: settingsColors.line,
  },
  pressed: { opacity: 0.6 },
  itemLabel: { fontSize: 13.7, fontWeight: "500", color: settingsColors.text },
  withdraw: { alignSelf: "flex-start", marginTop: 40 },
  withdrawLabel: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
    color: "#C45C5C",
  },
});
