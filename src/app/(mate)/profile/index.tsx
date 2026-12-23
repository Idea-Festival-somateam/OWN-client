import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { toApiError } from "@/api/client";
import type { FollowType } from "@/api/follows";
import { getMyParticipations, getMyPosts } from "@/api/meetings";
import { getMyProfile } from "@/api/profile";
import { Button } from "@/components/Button";
import BottomNavigation from "@/components/navigation/BottomNavigation";
import { ProfileView } from "@/components/ProfileView";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";

const openFollows = (type: FollowType) =>
  router.push({ pathname: "/profile/follows", params: { type } });

// 지금까지 함께한 모임 수: 참가해서 끝난 모임 + 내가 만들어서 끝난 모임.
// 서버가 전체 개수(totalElements)를 주므로 목록은 한 개만 받는다.
const getMeetingCount = async () => {
  const [joined, hosted] = await Promise.all([
    getMyParticipations({ scope: "PAST", size: 1 }),
    getMyPosts({ status: "ENDED", size: 1 }),
  ]);
  return joined.totalElements + hosted.totalElements;
};

export default function MyProfileScreen() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const signOut = useSession((s) => s.signOut);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });

  const meetingCount = useQuery({
    queryKey: ["me", "meetingCount"],
    queryFn: getMeetingCount,
    enabled: isLoggedIn,
  });

  // 로그인 정보는 있는데 서버가 계정을 모르면(가짜 서버를 새로고침한 경우 등)
  // 저장된 로그인 정보를 지워서 로그인 화면으로 보낸다.
  const sessionExpired =
    me.isError && toApiError(me.error).message.includes("로그인");
  useEffect(() => {
    if (sessionExpired) void signOut();
  }, [sessionExpired, signOut]);

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{ pathname: "/login-required", params: { returnTo: "/profile" } }}
      />
    );
  }

  return (
    <Screen
      title="마이페이지"
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="설정"
          hitSlop={12}
          onPress={() => router.push("/settings")}
        >
          <Text style={styles.more}>⋯</Text>
        </Pressable>
      }
      footer={<BottomNavigation activeTab="my" />}
    >
      {me.isPending && <ActivityIndicator />}
      {me.isError && (
        <>
          <Text>{toApiError(me.error).message}</Text>
          <Button label="다시 시도" onPress={() => me.refetch()} />
        </>
      )}
      {me.data && (
        <ProfileView
          user={me.data}
          stats={[
            { label: "모임", value: meetingCount.data ?? 0 },
            {
              label: "팔로워",
              value: me.data.followerCount ?? 0,
              onPress: () => openFollows("followers"),
            },
            {
              label: "팔로잉",
              value: me.data.followingCount ?? 0,
              onPress: () => openFollows("followings"),
            },
          ]}
          actions={
            <View style={styles.buttons}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/profile/edit")}
                style={[styles.button, styles.primary]}
              >
                <Text style={styles.primaryLabel}>프로필 수정</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/meetings/manage")}
                style={[styles.button, styles.secondary]}
              >
                <Text style={styles.secondaryLabel}>내 모임</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  more: { fontSize: 24, lineHeight: 28, color: colors.text },
  buttons: { flexDirection: "row", gap: 10 },
  button: {
    flex: 1,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: colors.text },
  secondary: { backgroundColor: colors.surface },
  primaryLabel: { fontSize: 15, fontWeight: "700", color: colors.white },
  secondaryLabel: { fontSize: 15, fontWeight: "700", color: colors.text },
});
