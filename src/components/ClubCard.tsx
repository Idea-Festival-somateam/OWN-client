import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";
import type { ClubRole, ClubSummary } from "@/types/club";
import { sportLabel } from "@/utils/post";

// 사진이 없는 클럽은 이름 첫 글자를 이 색들 중 하나 위에 보여준다.
const TILE_COLORS = ["#E8F0FD", "#FFE9E1", "#E6F6F0", "#F0EAFB", "#FFF4D9"];

/** 사진이 없는 클럽의 바탕색 */
export const clubTileColor = (clubId: number) =>
  TILE_COLORS[clubId % TILE_COLORS.length];

export const ROLE_LABEL: Record<ClubRole, string> = {
  LEADER: "클럽장",
  STAFF: "운영진",
  MEMBER: "멤버",
};

export const joinTypeLabel = (club: Pick<ClubSummary, "joinType">) =>
  club.joinType === "INSTANT" ? "바로 가입" : "승인 후 가입";

/** '바로 가입' 클럽은 정원이 차면 가입할 수 없다. '승인 후 가입'은 신청은 받는다 */
export const isClubFull = (
  club: Pick<ClubSummary, "joinType" | "memberCount" | "capacity">,
) => club.joinType === "INSTANT" && club.memberCount >= club.capacity;

/** 클럽 사진 칸. 사진이 없으면 이름 첫 글자 */
export function ClubThumbnail({
  club,
  size = 64,
}: {
  club: Pick<ClubSummary, "clubId" | "name" | "imageUrl">;
  size?: number;
}) {
  const box = { width: size, height: size, borderRadius: size * 0.22 };
  return (
    <View
      style={[
        styles.tile,
        box,
        { backgroundColor: clubTileColor(club.clubId) },
      ]}
    >
      {club.imageUrl ? (
        <Image
          source={{ uri: club.imageUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <Text style={[styles.initial, { fontSize: size * 0.3 }]}>
          {club.name.trim().charAt(0)}
        </Text>
      )}
    </View>
  );
}

type Props = {
  club: ClubSummary;
  /** 지역 코드의 이름 (예: 광주 서구) */
  regionLabel: string;
  /** 오른쪽 배지. 없으면 정원 마감일 때만 붙는다 */
  badge?: { label: string; tone?: "plain" | "accent" | "dark" };
  /** 둘째 줄 아래 문구. 없으면 인원과 가입 방식 */
  detail?: string;
  onPress: () => void;
};

/** 클럽 목록의 한 줄 (피그마 클럽 02) */
export function ClubCard({ club, regionLabel, badge, detail, onPress }: Props) {
  // 목록에서는 "광주 서구" 대신 "서구"처럼 마지막 이름만 쓴다.
  const area = regionLabel.split(" ").at(-1) ?? "";
  const shown =
    badge ?? (isClubFull(club) ? { label: "정원 마감" } : undefined);

  return (
    <Pressable accessibilityRole="button" style={styles.card} onPress={onPress}>
      <ClubThumbnail club={club} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {club.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[sportLabel(club.sport, club.sportOther), area]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {detail ??
            `${club.memberCount}/${club.capacity}명 · ${joinTypeLabel(club)}`}
        </Text>
      </View>
      {shown && (
        <View
          style={[
            styles.badge,
            shown.tone === "accent" && styles.badgeAccent,
            shown.tone === "dark" && styles.badgeDark,
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              shown.tone === "accent" && styles.badgeAccentText,
              shown.tone === "dark" && styles.badgeDarkText,
            ]}
          >
            {shown.label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    gap: 14,
  },
  tile: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { fontWeight: "800", color: colors.text },
  info: { flex: 1, gap: 4 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text },
  meta: { fontSize: 12, color: colors.subText },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  badgeText: { fontSize: 11, fontWeight: "600", color: colors.subText },
  badgeAccent: { backgroundColor: colors.accentSoft },
  badgeAccentText: { color: colors.accent },
  badgeDark: { backgroundColor: colors.text },
  badgeDarkText: { color: colors.white },
});
