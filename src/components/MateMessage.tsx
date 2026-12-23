import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { settingsColors } from "@/components/SettingsLayout";

type Props = {
  title: string;
  description: string;
  /** 화면 맨 위에 나오는 작은 제목. 완료 화면에서 쓴다. */
  caption?: string;
  size?: "large" | "small";
};

/** 오렌지 메이트 그림과 안내 문구. 완료 화면과 빈 목록에서 쓴다. */
export function MateMessage({
  title,
  description,
  caption,
  size = "large",
}: Props) {
  const large = size === "large";
  const circle = large ? 163 : 128;
  return (
    <View style={styles.wrap}>
      {!!caption && <Text style={styles.caption}>{caption}</Text>}
      <View
        style={[
          styles.circle,
          { width: circle, height: circle, borderRadius: circle / 2 },
          { marginBottom: large ? 37 : 60 },
        ]}
      >
        <Image
          source={require("../../assets/images/meeting-character.png")}
          style={[
            styles.mate,
            large ? { width: 192, height: 190 } : { width: 161, height: 162 },
          ]}
          contentFit="contain"
        />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center" },
  caption: {
    marginTop: 47,
    marginBottom: 68,
    fontSize: 11,
    lineHeight: 16,
    color: settingsColors.subText,
  },
  circle: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: settingsColors.soft,
  },
  // 그림은 원보다 커서 바깥으로 조금 나온다.
  mate: { flexShrink: 0 },
  title: {
    fontSize: 18.5,
    lineHeight: 27,
    fontWeight: "700",
    color: settingsColors.text,
    textAlign: "center",
  },
  description: {
    marginTop: 24,
    fontSize: 12,
    lineHeight: 14,
    color: settingsColors.subText,
    textAlign: "center",
  },
});
