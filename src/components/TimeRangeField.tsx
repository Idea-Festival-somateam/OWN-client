import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { SelectBox } from "@/components/SelectBox";
import { ITEM_HEIGHT, WheelPicker } from "@/components/WheelPicker";
import { colors } from "@/constants/theme";
import { formatClock } from "@/utils/time";

// 분은 5분 단위로 돌린다. 시간은 자정부터의 분으로 다룬다.
const MINUTE_STEP = 5;
// 오전/오후와 12시간제로 나눠 돌린다. 0은 12시다.
const PERIODS = [0, 1];
const HOURS = Array.from({ length: 12 }, (_, i) => i);
const HALF_DAY = 12 * 60;
const periodName = (period: number) => (period === 0 ? "오전" : "오후");
const hourName = (hour: number) => String(hour || 12);
const MINUTES = Array.from(
  { length: 60 / MINUTE_STEP },
  (_, i) => i * MINUTE_STEP,
);
const LAST = 24 * 60 - MINUTE_STEP;

export const formatTime = (value: Date) =>
  formatClock(value.getHours(), value.getMinutes());

const minutesOf = (value: Date) => value.getHours() * 60 + value.getMinutes();

const toDate = (minutes: number) => {
  const date = new Date();
  date.setHours(0, minutes, 0, 0);
  return date;
};

const durationText = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours}시간`, rest && `${rest}분`]
    .filter(Boolean)
    .join(" ");
};

type Props = {
  date: Date | null;
  start: Date | null;
  end: Date | null;
  onChange: (start: Date | null, end: Date | null) => void;
};

export function TimeRangeField({ date, start, end, onChange }: Props) {
  const [target, setTarget] = useState<"start" | "end" | null>(null);
  // 확인을 누르기 전까지 다이얼이 가리키는 값
  const [draft, setDraft] = useState(0);

  const now = new Date();
  const isToday = date?.toDateString() === now.toDateString();
  const from = start ? minutesOf(start) : 0;

  const open = (next: "start" | "end", startMinutes = from) => {
    const saved = next === "start" ? start : end;
    const fallback =
      next === "end"
        ? startMinutes + 2 * 60
        : isToday
          ? (now.getHours() + 1) * 60
          : 19 * 60;
    const minutes =
      saved && (next === "start" || minutesOf(saved) > startMinutes)
        ? minutesOf(saved)
        : fallback;
    setDraft(Math.min(LAST, Math.floor(minutes / MINUTE_STEP) * MINUTE_STEP));
    setTarget(next);
  };

  // 지금 고른 값이 안 되는 이유. 비어 있으면 확인할 수 있다.
  const problem =
    target === "end"
      ? draft <= from
        ? "시작 시간보다 늦게 골라 주세요."
        : ""
      : isToday && draft <= minutesOf(now)
        ? "지금보다 늦은 시간을 골라 주세요."
        : draft >= LAST
          ? "종료 시간을 고를 수 있게 더 이른 시간을 골라 주세요."
          : "";

  const confirm = () => {
    const value = toDate(draft);
    if (target === "end") {
      onChange(start, value);
      setTarget(null);
      return;
    }
    const keepEnd = end && minutesOf(end) > draft ? end : null;
    onChange(value, keepEnd);
    // 종료 시간이 비어 있으면 이어서 고르게 한다
    if (keepEnd) setTarget(null);
    else open("end", draft);
  };

  return (
    <>
      <View style={styles.fields}>
        <SelectBox
          icon="time-outline"
          value={start ? `${formatTime(start)} 시작` : ""}
          placeholder="시작 시간"
          onPress={() => open("start")}
        />
        <SelectBox
          icon="time-outline"
          value={end ? `${formatTime(end)} 종료` : ""}
          placeholder="종료 시간"
          disabled={!start}
          onPress={() => open("end")}
        />
      </View>

      <BottomSheet
        visible={target !== null}
        title={target === "end" ? "종료 시간" : "시작 시간"}
        onClose={() => setTarget(null)}
      >
        <View style={styles.dial}>
          {/* 가운데 선택 줄 */}
          <View style={styles.band} pointerEvents="none" />
          <WheelPicker
            key={`${target}-period`}
            unit="오전 오후"
            values={PERIODS}
            value={Math.floor(draft / HALF_DAY)}
            format={periodName}
            onChange={(period) =>
              setDraft((d) => period * HALF_DAY + (d % HALF_DAY))
            }
          />
          <WheelPicker
            key={`${target}-hour`}
            unit="시"
            values={HOURS}
            value={Math.floor(draft / 60) % 12}
            format={hourName}
            onChange={(hour) =>
              setDraft(
                (d) =>
                  Math.floor(d / HALF_DAY) * HALF_DAY + hour * 60 + (d % 60),
              )
            }
          />
          <Text style={styles.colon}>:</Text>
          <WheelPicker
            key={`${target}-minute`}
            unit="분"
            values={MINUTES}
            value={draft % 60}
            onChange={(minute) =>
              setDraft((d) => Math.floor(d / 60) * 60 + minute)
            }
          />
        </View>

        <Text style={[styles.hint, !!problem && styles.problem]}>
          {problem ||
            (target === "end"
              ? `${durationText(draft - from)} 운동`
              : "위아래로 돌려서 골라 주세요.")}
        </Text>

        <Button label="확인" onPress={confirm} disabled={!!problem} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 8 },
  dial: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  band: {
    position: "absolute",
    left: 0,
    right: 0,
    top: ITEM_HEIGHT * 2,
    height: ITEM_HEIGHT,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  colon: { fontSize: 24, fontWeight: "700", color: colors.text },
  hint: {
    marginVertical: 12,
    textAlign: "center",
    fontSize: 13,
    color: colors.subText,
  },
  problem: { color: colors.danger },
});
