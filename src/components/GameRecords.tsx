import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { LEVELS } from "@/constants/options";
import { colors } from "@/constants/theme";
import type { Level, UserPublic } from "@/types/user";
import {
  attendanceText,
  comparisonText,
  mergeSports,
  performanceText,
} from "@/utils/gameRecord";
import { sportLabel } from "@/utils/post";

const levelLabel = (level: Level | null | undefined, empty: string) =>
  LEVELS.find((l) => l.code === level)?.label ?? empty;

/** 프로필의 운동별 기록과 출석률 (피그마 기록 24~27) */
export function GameRecords({ user }: { user: UserPublic }) {
  const [selected, setSelected] = useState<string | null>(null);
  const items = mergeSports(user.sports, user.sportRecords ?? []);
  const current = items.find((i) => i.key === selected) ?? items[0];

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>운동별 기록</Text>
      {!current && <Text style={styles.sub}>아직 고른 운동이 없어요.</Text>}
      {current && (
        <>
          <View style={styles.tabs}>
            {items.map(({ key, record }) => {
              const on = key === current.key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setSelected(key)}
                  style={[styles.tab, on && styles.tabOn]}
                >
                  <Text style={[styles.tabText, on && styles.tabTextOn]}>
                    {sportLabel(record.sport, record.sportOther)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.levels}>
            <LevelBox
              label="본인 수준"
              value={levelLabel(current.level, "정하지 않음")}
              empty={!current.level}
            />
            <LevelBox
              label="OWN 등급"
              value={levelLabel(current.record.ownLevel, "아직 없음")}
              empty={!current.record.ownLevel}
            />
          </View>
          <View>
            <Row
              icon="star"
              label="평균 활약도"
              value={performanceText(current.record)}
            />
            <Row
              icon="swap-vertical"
              label="수준 비교"
              value={comparisonText(current.record)}
            />
            <Row
              icon="trophy"
              label="MVP"
              value={`${current.record.mvpCount}회`}
            />
            {current.record.videoGrade && (
              <Row
                icon="videocam"
                label="AI 영상 등급"
                value={levelLabel(current.record.videoGrade.level, "아직 없음")}
              />
            )}
          </View>
          {!!current.record.videoGrade?.motions?.length && (
            <Text style={styles.sub}>
              {current.record.videoGrade.motions
                .map((m) => m.name + " " + levelLabel(m.level, "아직 없음"))
                .join(" · ")}
            </Text>
          )}
          {current.record.videoGrade && (
            <Text style={styles.sub}>
              AI 분석은 정확하지 않을 수 있어요. 참고만 해 주세요.
            </Text>
          )}
        </>
      )}
      {user.attendance && (
        <>
          <Text style={styles.heading}>출석률</Text>
          <View style={styles.box}>
            <Text
              style={[
                styles.attendance,
                user.attendance.rate === null && styles.empty,
              ]}
            >
              {attendanceText(user.attendance)}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

function LevelBox({
  label,
  value,
  empty,
}: {
  label: string;
  value: string;
  empty: boolean;
}) {
  return (
    <View style={[styles.box, styles.levelBox]}>
      <Text style={styles.levelLabel}>{label}</Text>
      <Text style={[styles.level, empty && styles.empty]}>{value}</Text>
    </View>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: "star" | "swap-vertical" | "trophy" | "videocam";
  label: string;
  value: string;
}) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={15} color={colors.subText} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  heading: { fontSize: 15, fontWeight: "700", color: colors.text },
  sub: { fontSize: 12, color: colors.subText },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tab: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
  },
  tabOn: { backgroundColor: colors.text },
  tabText: { fontSize: 13, color: colors.subText },
  tabTextOn: { color: colors.white, fontWeight: "700" },
  levels: { flexDirection: "row", gap: 10 },
  box: { borderRadius: 16, padding: 14, backgroundColor: colors.surface },
  levelBox: { flex: 1, gap: 4 },
  levelLabel: { fontSize: 11, color: colors.subText },
  level: { fontSize: 15, fontWeight: "800", color: colors.text },
  empty: { color: colors.subText },
  row: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowLabel: { flex: 1, fontSize: 13, color: colors.subText },
  rowValue: { fontSize: 13, fontWeight: "700", color: colors.text },
  attendance: { fontSize: 13, fontWeight: "700", color: colors.text },
});
