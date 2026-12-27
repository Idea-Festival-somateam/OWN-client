import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/BottomSheet";
import { SelectBox } from "@/components/SelectBox";
import { colors } from "@/constants/theme";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const MAX_DAYS = 30;

export const formatDate = (value: Date) =>
  `${value.getFullYear()}년 ${value.getMonth() + 1}월 ${value.getDate()}일 (${WEEKDAYS[value.getDay()]})`;

type Props = {
  value: Date | null;
  onChange: (date: Date) => void;
};

// 오늘부터 30일 안에서 고르는 달력
export function DateField({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date());

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const last = new Date(today);
  last.setDate(last.getDate() + MAX_DAYS);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const blanks = new Date(year, monthIndex, 1).getDay();
  const length = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length }, (_, i) => new Date(year, monthIndex, i + 1)),
  ];

  const canPrev = new Date(year, monthIndex, 1) > today;
  const canNext = new Date(year, monthIndex + 1, 1) <= last;

  const arrow = (step: -1 | 1, enabled: boolean) => (
    <Pressable
      onPress={() => setMonth(new Date(year, monthIndex + step, 1))}
      disabled={!enabled}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={step < 0 ? "이전 달" : "다음 달"}
    >
      <Ionicons
        name={step < 0 ? "chevron-back" : "chevron-forward"}
        size={22}
        color={enabled ? colors.text : colors.disabled}
      />
    </Pressable>
  );

  return (
    <>
      <SelectBox
        icon="calendar-outline"
        value={value ? formatDate(value) : ""}
        placeholder="달력에서 날짜 고르기"
        onPress={() => {
          setMonth(value && value >= today ? value : today);
          setOpen(true);
        }}
      />

      <BottomSheet
        visible={open}
        title="운동 날짜"
        onClose={() => setOpen(false)}
      >
        <View style={styles.monthRow}>
          {arrow(-1, canPrev)}
          <Text style={styles.month}>
            {year}년 {monthIndex + 1}월
          </Text>
          {arrow(1, canNext)}
        </View>

        <View style={styles.grid}>
          {WEEKDAYS.map((day) => (
            <View key={day} style={styles.cell}>
              <Text style={styles.weekday}>{day}</Text>
            </View>
          ))}
          {cells.map((date, index) => {
            if (!date) return <View key={index} style={styles.cell} />;
            const disabled = date < today || date > last;
            const selected = value?.toDateString() === date.toDateString();
            const isToday = date.getTime() === today.getTime();
            return (
              <Pressable
                key={index}
                style={styles.cell}
                disabled={disabled}
                onPress={() => {
                  onChange(date);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={formatDate(date)}
                accessibilityState={{ disabled, selected }}
              >
                <View
                  style={[
                    styles.day,
                    isToday && styles.today,
                    selected && styles.selected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      disabled && styles.disabledText,
                      selected && styles.selectedText,
                    ]}
                  >
                    {date.getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.guide}>
          오늘부터 {MAX_DAYS}일 안에서 고를 수 있어요.
        </Text>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    marginBottom: 12,
  },
  month: { fontSize: 16, fontWeight: "700", color: colors.text },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    width: `${100 / 7}%`,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  weekday: { fontSize: 12, color: colors.subText },
  day: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  today: { borderWidth: 1, borderColor: colors.accent },
  selected: { backgroundColor: colors.accent },
  dayText: { fontSize: 15, color: colors.text },
  disabledText: { color: colors.disabled },
  selectedText: { fontWeight: "700", color: colors.white },
  guide: {
    marginTop: 10,
    textAlign: "center",
    fontSize: 12,
    color: colors.subText,
  },
});
