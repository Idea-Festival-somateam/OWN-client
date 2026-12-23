import { router } from "expo-router";

/** 온보딩을 끝내고 홈으로 간다. 뒤로 가도 온보딩이 다시 나오지 않는다 */
export function finishOnboarding() {
  if (router.canDismiss()) router.dismissAll();
  router.replace("/home");
}
