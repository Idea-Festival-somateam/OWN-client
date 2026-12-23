import { Image } from "expo-image";
import { ProfileGrades } from "@/components/video/ProfileGrades";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { GENDERS, LEVELS, SPORT_LABELS } from "@/constants/options";
import { colors } from "@/constants/theme";
import { useRegions } from "@/hooks/useRegions";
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

/** onPress를 주면 숫자를 누를 수 있다 */
type Stat = { label: string; value: number; onPress?: () => void };

/**
 * stats를 주면 사진 옆에 숫자(모임·팔로워·팔로잉)가 나오는 '마이페이지' 모양이 된다.
 * actions는 소개 아래에 나오는 버튼 줄이다. 둘 다 없으면 다른 사람 프로필 모양이다.
 */
export function ProfileView({
  user,
  stats,
  actions,
}: {
  user: UserPublic;
  stats?: Stat[];
  actions?: ReactNode;
}) {
  // 지역 이름은 서버 목록(GET /v1/regions)에서 찾는다. 목록을 받기 전에는 비어 있다.
  const { labelOf } = useRegions();
  const regions = user.regions.map(labelOf).filter(Boolean);
  const about = [
    regions.length ? regions.join("·") : null,
    GENDERS.find((g) => g.code === user.gender)?.label,
    user.ageGroup === null ? null : `${user.ageGroup}대`,
  ]
    .filter(Boolean)
    .join(" · ");

  const sports = (
    <View style={styles.section}>
      <Text style={styles.heading}>좋아하는 운동</Text>
      {user.sports.length === 0 && (
        <Text style={styles.sub}>아직 고른 운동이 없어요.</Text>
      )}
      <View style={styles.row}>
        {user.sports.map(({ sport, level }) => (
          <View key={sport} style={styles.tag}>
            <Text style={styles.tagLabel}>
              {SPORT_LABELS[sport]} ·{" "}
              {LEVELS.find((l) => l.code === level)?.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  if (stats) {
    return (
      <View style={styles.wrap}>
        <View style={styles.head}>
          <Avatar name={user.nickname} uri={user.profileImageUrl} />
          <View style={styles.stats}>
            {stats.map((s) => (
              <Pressable
                key={s.label}
                accessibilityRole={s.onPress ? "button" : undefined}
                accessibilityLabel={`${s.label} ${s.value}`}
                disabled={!s.onPress}
                hitSlop={12}
                onPress={s.onPress}
                style={styles.stat}
              >
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.intro}>
          <Text style={styles.name}>{user.nickname}</Text>
          {!!user.bio && <Text style={styles.bio}>{user.bio}</Text>}
          {!!about && <Text style={styles.sub}>{about}</Text>}
        </View>
        {actions}
        <View style={styles.divider} />
        {sports}
        <ProfileGrades records={user.sportRecords} mine />
      </View>
    );
  }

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
      {sports}
      <ProfileGrades records={user.sportRecords} />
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
  stats: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  stat: { alignItems: "center", gap: 4 },
  statValue: { fontSize: 18, fontWeight: "800", color: colors.text },
  statLabel: { fontSize: 12, color: colors.subText },
  intro: { gap: 6 },
  name: { fontSize: 20, fontWeight: "800", color: colors.text },
  sub: { fontSize: 13, color: colors.subText },
  bio: { fontSize: 15, lineHeight: 22, color: colors.text },
  divider: { height: 1, backgroundColor: colors.line },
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
