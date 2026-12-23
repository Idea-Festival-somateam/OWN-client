import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";

const AVATAR_COLORS = ["#FFE0D3", "#E3EFFD", "#F0E8FC", "#FFEDE5", "#E8EAFD"];

type Person = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
};

/** 사진, 이름, 설명이 있는 사람 한 줄. 오른쪽에 배지나 버튼을 놓는다 */
export function PersonRow({
  person,
  description,
  descriptionLines,
  onPress,
  children,
}: {
  person: Person;
  description?: string;
  descriptionLines?: number;
  /** 없으면 눌리지 않는다 */
  onPress?: () => void;
  children?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          description ? `${person.nickname}, ${description}` : person.nickname
        }
        style={styles.person}
        disabled={!onPress}
        onPress={onPress}
      >
        {person.profileImageUrl ? (
          <Image
            source={{ uri: person.profileImageUrl }}
            style={styles.avatar}
          />
        ) : (
          <View
            style={[
              styles.avatar,
              {
                backgroundColor:
                  AVATAR_COLORS[person.userId % AVATAR_COLORS.length],
              },
            ]}
          >
            <Text style={styles.initial}>{[...person.nickname][0]}</Text>
          </View>
        )}
        <View style={styles.texts}>
          <Text style={styles.name} numberOfLines={1}>
            {person.nickname}
          </Text>
          {description && (
            <Text style={styles.description} numberOfLines={descriptionLines}>
              {description}
            </Text>
          )}
        </View>
      </Pressable>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  person: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { fontSize: 14, fontWeight: "800", color: colors.text },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: "700", color: colors.text },
  description: { fontSize: 11, color: colors.subText },
});
