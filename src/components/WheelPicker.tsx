import { useRef } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { colors } from "@/constants/theme";

export const ITEM_HEIGHT = 48;
const VISIBLE = 5;

// 웹의 ScrollView는 snapToInterval을 지원하지 않아 CSS 스냅을 쓴다
const webSnap =
  Platform.OS === "web"
    ? ({ scrollSnapType: "y mandatory" } as unknown as ViewStyle)
    : undefined;
const webSnapItem =
  Platform.OS === "web"
    ? ({ scrollSnapAlign: "center" } as unknown as TextStyle)
    : undefined;

type Props = {
  values: number[];
  value: number;
  onChange: (value: number) => void;
  unit: string;
  format?: (value: number) => string;
};

// 위아래로 돌려 가운데 줄의 값을 고른다. 아래로 갈수록 큰 값이다.
export function WheelPicker({
  values: items,
  value,
  onChange,
  unit,
  format = (n) => String(n).padStart(2, "0"),
}: Props) {
  const scroll = useRef<ScrollViewInstance>(null);
  const current = useRef(value);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT);
    const next = items[Math.max(0, Math.min(items.length - 1, index))];
    if (next === current.current) return;
    current.current = next;
    onChange(next);
  };

  // 처음 열 때 지금 값을 가운데에 둔다. 내용 크기가 늦게 정해지는 기기가 있어 두 번 맞춘다.
  const position = () =>
    scroll.current?.scrollTo({
      y: items.indexOf(current.current) * ITEM_HEIGHT,
      animated: false,
    });

  return (
    <ScrollView
      ref={scroll}
      style={[styles.wheel, webSnap]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_HEIGHT}
      decelerationRate="fast"
      nestedScrollEnabled
      scrollEventThrottle={16}
      onScroll={onScroll}
      onLayout={position}
      onContentSizeChange={position}
      accessibilityLabel={`${unit} 고르기`}
    >
      {items.map((item, index) => (
        <Pressable
          key={item}
          onPress={() =>
            scroll.current?.scrollTo({ y: index * ITEM_HEIGHT, animated: true })
          }
          accessibilityRole="button"
          accessibilityLabel={`${format(item)} ${unit}`}
          accessibilityState={{ selected: item === value }}
        >
          <View style={[styles.item, webSnapItem]}>
            <Text style={[styles.text, item === value && styles.selected]}>
              {format(item)}
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wheel: { width: 96, height: ITEM_HEIGHT * VISIBLE, flexGrow: 0 },
  content: { paddingVertical: ITEM_HEIGHT * Math.floor(VISIBLE / 2) },
  item: { height: ITEM_HEIGHT, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 20, color: colors.disabled },
  selected: { fontSize: 28, fontWeight: "700", color: colors.text },
});
