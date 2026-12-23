import type { ReactNode } from "react";
import {
  Linking,
  Pressable,
  Text,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { useMyLocation } from "@/hooks/useMyLocation";

type Props = {
  icon: ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

/** 현재 동네 이름. 누르면 위치를 다시 확인하고, 권한이 막혀 있으면 휴대폰 설정을 연다. */
export function MyLocation({ icon, style, textStyle }: Props) {
  const { data, isFetching, refetch } = useMyLocation();

  const label = isFetching
    ? "위치 확인 중"
    : data?.status === "ok"
      ? data.label
      : data?.status === "denied"
        ? "위치 권한을 허용해 주세요"
        : "현재 위치를 확인할 수 없어요";

  const refresh = async () => {
    const { data: next } = await refetch();
    if (next?.status === "denied" && !next.canAskAgain) {
      await Linking.openSettings();
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`현재 위치: ${label}`}
      disabled={isFetching}
      hitSlop={8}
      style={style}
      onPress={refresh}
    >
      {icon}
      <Text style={textStyle} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
