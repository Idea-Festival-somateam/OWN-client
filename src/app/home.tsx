import { router } from "expo-router";
import { Text } from "react-native";

import { logout } from "@/api/auth";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { useSession } from "@/stores/session";

// 임시 화면. 홈 담당자의 화면으로 교체한다.
export default function Home() {
  const { isLoggedIn, signOut } = useSession();

  const onLogout = async () => {
    // 서버 요청이 실패해도 기기의 토큰은 지운다.
    await logout().catch(() => {});
    await signOut();
    router.replace("/");
  };

  return (
    <Screen title="홈 (임시)">
      <Text>{isLoggedIn ? "로그인한 상태예요." : "둘러보는 중이에요."}</Text>
      <Button label="채팅" onPress={() => router.push("/chats")} />
      <Button label="내 프로필" onPress={() => router.push("/profile")} />
      <Button label="메이트 프로필 예시" onPress={() => router.push("/users/100")} />
      {isLoggedIn ? (
        <Button label="로그아웃" onPress={onLogout} />
      ) : (
        <Button label="로그인 유도 화면 보기" onPress={() => router.push("/login-required")} />
      )}
    </Screen>
  );
}
