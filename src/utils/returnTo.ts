import { router, type Href } from "expo-router";

/** 로그인 뒤 보던 화면으로 돌아간다. 앱 안의 경로만 허용한다. */
export function goAfterLogin(returnTo?: string) {
  const safe = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//");
  if (router.canDismiss()) router.dismissAll();
  router.replace((safe ? returnTo : "/home") as Href);
}
