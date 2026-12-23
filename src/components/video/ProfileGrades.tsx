import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { colors } from "@/constants/theme";
import { LEVELS, SPORT_LABELS } from "@/constants/options";
import type { UserPublic, Level, Sport } from "@/types/user";

const extra: Partial<Record<Sport, string>> = {
  FUTSAL: "풋살",
  BASEBALL: "야구",
  VOLLEYBALL: "배구",
  BOWLING: "볼링",
  SWIMMING: "수영",
  CLIMBING: "클라이밍",
  CYCLING: "자전거",
};
export function sportName(sport: Sport) {
  return SPORT_LABELS[sport] ?? extra[sport] ?? sport;
}
export function levelName(level: Level) {
  return LEVELS.find((l) => l.code === level)?.label ?? level;
}
export function Disclaimer() {
  return (
    <Text style={s.note}>
      AI 분석은 정확하지 않을 수 있어요. 참고만 해 주세요.
    </Text>
  );
}
export function ProfileGrades({
  records,
  mine = false,
}: {
  records: UserPublic["sportRecords"];
  mine?: boolean;
}) {
  const grades = records?.filter((r) => r.videoGrade) ?? [];
  if (!mine && !grades.length) return null;
  return (
    <View style={s.group}>
      <Pressable
        disabled={!mine}
        onPress={() => router.push("/video-grade")}
        style={s.row}
      >
        <Text style={s.bold}>AI 영상 등급</Text>
        {mine && (
          <Text style={s.note}>
            {grades.length ? "결과 보기" : "영상 분석하기"}　›
          </Text>
        )}
      </Pressable>
      {grades.map(
        ({ sport, videoGrade: g }) =>
          g && (
            <View style={s.card} key={sport}>
              <Text style={s.bold}>
                {sportName(sport)} · {levelName(g.level)}
              </Text>
              <Text style={s.note}>
                {g.motions
                  .map((m) => m.name + " " + levelName(m.level))
                  .join(" · ")}
              </Text>
            </View>
          ),
      )}
      <Disclaimer />
    </View>
  );
}
const s = StyleSheet.create({
  group: { gap: 8 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 44,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 14,
    gap: 6,
  },
  bold: { fontSize: 15, fontWeight: "700" },
  note: { fontSize: 12, lineHeight: 18, color: "#697282" },
});
