import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const ready = useSession((s) => s.ready);
  const restore = useSession((s) => s.restore);
  const isLoggedIn = useSession((s) => s.isLoggedIn);

  // 로그아웃하면 이전 사용자의 캐시를 지운다.
  // removeQueries로 지우면 보고 있는 화면이 다시 불러오지 않아 계속 로딩으로 남는다.
  useEffect(() => {
    if (!isLoggedIn) void queryClient.resetQueries();
  }, [isLoggedIn]);

  // 로그인 상태 복원
  useEffect(() => {
    restore();
  }, [restore]);

  // 세션 확인이 끝나면 시작 화면을 표시한다.
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      />
    </QueryClientProvider>
  );
}
