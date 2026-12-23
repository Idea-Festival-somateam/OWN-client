import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";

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
      <View style={styles.center}>
        <View
          style={[
            styles.circle,
            { width: circle, height: circle, borderRadius: circle / 2 },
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  caption: { fontSize: 12, color: colors.subText, textAlign: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  circle: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
    backgroundColor: colors.accentSoft,
  },
  // 그림은 원보다 커서 바깥으로 조금 나온다.
  mate: { flexShrink: 0 },
  title: {
    fontSize: 19,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
  },
  description: {
    marginTop: 18,
    fontSize: 13,
    lineHeight: 19,
    color: colors.subText,
    textAlign: "center",
  },
});
