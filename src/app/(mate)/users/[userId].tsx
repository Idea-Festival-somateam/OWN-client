import { useQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Text } from "react-native";

import { openDirectRoom } from "@/api/chat";
import { toApiError } from "@/api/client";
import { getMyProfile, getUser } from "@/api/profile";
import { Button } from "@/components/Button";
import { ProfileView } from "@/components/ProfileView";
import { Screen } from "@/components/Screen";
import { useSession } from "@/stores/session";

export default function MateProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const id = Number(userId);
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const me = useQuery({ queryKey: ["me"], queryFn: getMyProfile, enabled: isLoggedIn });
  const user = useQuery({
    queryKey: ["user", id],
    queryFn: () => getUser(id),
    enabled: Number.isInteger(id),
  });
  const [notice, setNotice] = useState("");

  if (me.data?.userId === id) return <Redirect href="/profile" />;

  const contact = async () => {
    if (!isLoggedIn) {
      router.push({ pathname: "/login-required", params: { returnTo: `/users/${id}` } });
      return;
    }
    setNotice("");
    try {
      router.push(`/chats/${await openDirectRoom(id)}`);
    } catch (e) {
      setNotice(toApiError(e).message);
    }
  };

  const invalid = !Number.isInteger(id);

  return (
    <Screen
      back
      title="메이트 프로필"
      footer={
        user.data && (
          <>
            {!!notice && <Text>{notice}</Text>}
            <Button label="1:1 문의" onPress={contact} />
          </>
        )
      }
    >
      {user.isLoading && <ActivityIndicator />}
      {invalid && <Text>찾을 수 없는 사용자예요.</Text>}
      {user.isError && (
        <>
          <Text>{toApiError(user.error).message}</Text>
          <Button label="다시 시도" onPress={() => user.refetch()} />
        </>
      )}
      {user.data && <ProfileView user={user.data} />}
    </Screen>
  );
}
