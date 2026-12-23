import { Alert, Platform } from "react-native";

// 웹에서는 React Native의 Alert가 아무 일도 하지 않아서 브라우저 창을 쓴다.
const isWeb = Platform.OS === "web";

export function showAlert(title: string, message: string) {
  if (isWeb) window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}

/** 확인을 누르면 true. 취소하거나 창을 닫으면 false. */
export function askConfirm(title: string, message: string, okLabel: string) {
  if (isWeb) return Promise.resolve(window.confirm(`${title}\n${message}`));
  return new Promise<boolean>((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: "취소", style: "cancel", onPress: () => resolve(false) },
        { text: okLabel, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
