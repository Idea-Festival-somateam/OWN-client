import { StyleSheet, Text } from "react-native";
import { LEVELS, SPORT_LABELS } from "@/constants/options";
import type { Level, Sport } from "@/types/user";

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
const s = StyleSheet.create({
  note: { fontSize: 12, lineHeight: 18, color: "#697282" },
});
