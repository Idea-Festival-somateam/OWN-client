import { logout } from "@/api/auth";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { Alert, ActivityIndicator, Text } from "react-native";

import { toApiError } from "@/api/client";
import { getMyProfile } from "@/api/profile";
import { Button } from "@/components/Button";
import { ProfileView } from "@/components/ProfileView";
import { Screen } from "@/components/Screen";
import { useSession } from "@/stores/session";

export default function MyProfileScreen() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });

  const exit = useMutation({
    mutationFn: async () => {
      try {
        await logout();
      } catch (e) {
        Alert.alert("기기에서 로그아웃합니다", toApiError(e).message);
      } finally {
        await useSession.getState().signOut();
        if (router.canDismiss()) router.dismissAll();
        router.replace("/");
      }
    },
  });
  if (!isLoggedIn) {
    return (
      <Redirect
        href={{ pathname: "/login-required", params: { returnTo: "/profile" } }}
      />
    );
  }

  return (
    <Screen
      back
      title="마이페이지"
      footer={
        me.data && (
          <Button
            label="프로필 수정"
            onPress={() => router.push("/profile/edit")}
          />
        )
      }
    >
      {me.isPending && <ActivityIndicator />}
      {me.isError && (
        <>
          <Text>{toApiError(me.error).message}</Text>
          <Button label="다시 시도" onPress={() => me.refetch()} />
        </>
      )}
      {me.data && <ProfileView user={me.data} />}
      <Button
        variant="text"
        label="내 모임"
        onPress={() => router.push("/meetings/manage")}
      />
      <Button
        variant="text"
        label="로그아웃"
        loading={exit.isPending}
        onPress={() => {
          if (!exit.isPending) exit.mutate();
        }}
      />
    </Screen>
  );
}
