import { Alert, Platform } from "react-native";

// 웹에서는 React Native의 Alert가 아무 일도 하지 않아서 브라우저 창을 쓴다.
const isWeb = Platform.OS === "web";

/** onClose는 확인을 누른 뒤에 부른다. */
export function showAlert(
  title: string,
  message: string,
  onClose?: () => void,
) {
  if (isWeb) {
    window.alert(`${title}\n${message}`);
    onClose?.();
  } else if (onClose) {
    Alert.alert(title, message, [{ text: "확인", onPress: onClose }], {
      cancelable: false,
    });
  } else Alert.alert(title, message);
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

/** 둘 중 하나를 꼭 골라야 할 때 쓴다. yesLabel을 고르면 true. */
export function askChoice(
  title: string,
  message: string,
  yesLabel: string,
  noLabel: string,
) {
  // 브라우저 창은 단추 이름을 바꿀 수 없어서 무엇을 고르는지 글로 알려 준다
  if (isWeb)
    return Promise.resolve(
      window.confirm(
        `${title}\n${message}\n\n확인: ${yesLabel} / 취소: ${noLabel}`,
      ),
    );
  return new Promise<boolean>((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: noLabel, onPress: () => resolve(false) },
        { text: yesLabel, onPress: () => resolve(true) },
      ],
      { cancelable: false },
    ),
  );
}
