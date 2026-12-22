import { useSportOptions } from "@/api/usePosts";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { GENDERS, LEVELS, REGIONS } from "@/constants/options";
import { colors } from "@/constants/theme";
import type { UserPublic } from "@/types/user";

export function Avatar({ name, uri }: { name: string; uri: string | null }) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={styles.avatar}
        accessibilityLabel={`${name} 사진`}
      />
    );
  }
  return (
    <View style={[styles.avatar, styles.initialBox]}>
      <Text style={styles.initial}>{[...name][0]}</Text>
    </View>
  );
}

export function ProfileView({ user }: { user: UserPublic }) {
  const { options: SPORTS } = useSportOptions();
  const regions = user.regions.map(
    (code) => REGIONS.find((r) => r.code === code)?.label,
  );
  const about = [
    regions.length ? `광주 ${regions.join("·")}` : null,
    GENDERS.find((g) => g.code === user.gender)?.label,
    user.ageGroup === null ? null : `${user.ageGroup}대`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Avatar name={user.nickname} uri={user.profileImageUrl} />
        <View style={styles.info}>
          <Text style={styles.name}>{user.nickname}</Text>
          {!!about && <Text style={styles.sub}>{about}</Text>}
        </View>
      </View>
      {!!user.bio && <Text style={styles.bio}>{user.bio}</Text>}
      <View style={styles.section}>
        <Text style={styles.heading}>좋아하는 운동</Text>
        {user.sports.length === 0 && (
          <Text style={styles.sub}>아직 고른 운동이 없어요.</Text>
        )}
        <View style={styles.row}>
          {user.sports.map(({ sport, level, sportOther }) => (
            <View key={sport} style={styles.tag}>
              <Text style={styles.tagLabel}>
                {sportOther ||
                  SPORTS.find((s) => s.code === sport)?.label ||
                  sport}{" "}
                · {LEVELS.find((l) => l.code === level)?.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 20 },
  head: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  initialBox: {
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { fontSize: 28, fontWeight: "800", color: colors.accent },
  info: { flex: 1, gap: 4 },
  name: { fontSize: 20, fontWeight: "800", color: colors.text },
  sub: { fontSize: 13, color: colors.subText },
  bio: { fontSize: 15, lineHeight: 22, color: colors.text },
  section: { gap: 10 },
  heading: { fontSize: 15, fontWeight: "700", color: colors.text },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
  },
  tagLabel: { fontSize: 13, color: colors.text },
});
