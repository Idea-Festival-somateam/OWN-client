import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { ActivityIndicator, Text } from "react-native";

import { toApiError } from "@/api/client";
import { getMyProfile } from "@/api/profile";
import { Button } from "@/components/Button";
import BottomNavigation from "@/components/navigation/BottomNavigation";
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
        <>
          {me.data && (
            <>
              <Button
                label="프로필 수정"
                onPress={() => router.push("/profile/edit")}
              />
              <Button
                variant="text"
                label="내 모임 보기"
                onPress={() => router.push("/meetings/manage")}
              />
            </>
          )}
          <BottomNavigation activeTab="my" />
        </>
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
    </Screen>
  );
}
