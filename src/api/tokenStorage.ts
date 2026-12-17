import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "own.refreshToken";
// SecureStore는 웹을 지원하지 않는다. 웹은 개발 중 확인용이라 메모리에만 둔다.
let memory: string | null = null;
const isWeb = Platform.OS === "web";

export const tokenStorage = {
  get: async () => (isWeb ? memory : SecureStore.getItemAsync(KEY)),
  set: async (value: string) => {
    if (isWeb) memory = value;
    else await SecureStore.setItemAsync(KEY, value);
  },
  clear: async () => {
    if (isWeb) memory = null;
    else await SecureStore.deleteItemAsync(KEY);
  },
};
