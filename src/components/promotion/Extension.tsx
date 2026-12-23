import DateTimePicker from "@react-native-community/datetimepicker";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View, StyleSheet } from "react-native";
import { Button } from "@/components/Button";
import { colors } from "@/constants/theme";
import { toApiError } from "@/api/client";
import { extendDeadline } from "@/api/promotion";
import { updateMeetingSchedule } from "@/api/meetings";
import type { PostDetail } from "@/types/meeting";
import { movedSchedule, validDeadline } from "@/utils/promotion";

export function stamp(value: string | number) {
  return new Date(value).toLocaleString("ko-KR", {
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
function DateField({
  label,
  time,
  change,
}: {
  label: string;
  time: number;
  change: (time: number) => void;
}) {
  const [mode, setMode] = useState<"date" | "time" | null>(null);
  const d = new Date(time);
  if (Platform.OS === "web") {
    const local = new Date(time - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    return (
      <View>
        <Text style={s.note}>{label}</Text>
        <input
          type="datetime-local"
          aria-label={label}
          value={local}
          onChange={(e) => {
            const next = Date.parse(e.target.value);
            if (Number.isFinite(next)) change(next);
          }}
        />
      </View>
    );
  }
  return (
    <View>
      <Text style={s.note}>{label}</Text>
      <View style={s.row}>
        <Pressable style={s.field} onPress={() => setMode("date")}>
          <Text>{d.toLocaleDateString("ko-KR")}</Text>
        </Pressable>
        <Pressable style={s.field} onPress={() => setMode("time")}>
          <Text>
            {d.toLocaleTimeString("ko-KR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        </Pressable>
      </View>
      {mode && (
        <DateTimePicker
          value={d}
          mode={mode}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          is24Hour
          onChange={(event, date) => {
            if (Platform.OS !== "ios") setMode(null);
            if (event.type !== "dismissed" && date) {
              date.setSeconds(0, 0);
              change(date.getTime());
            }
          }}
        />
      )}
      {mode && Platform.OS === "ios" && (
        <Button
          variant="text"
          label="선택 완료"
          onPress={() => setMode(null)}
        />
      )}
    </View>
  );
}
export function Extension({
  post,
  thenPromote,
  done,
}: {
  post: PostDetail;
  thenPromote: boolean;
  done: (updated: PostDetail) => void;
}) {
  const original = Date.parse(post.startAt);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const custom = post.deadlineCustom && Date.parse(post.deadlineAt) < original;
  const [move, setMove] = useState(!custom);
  const [deadline, setDeadline] = useState(original);
  const [start, setStart] = useState(original + 86400000);
  const [end, setEnd] = useState(Date.parse(post.endAt) + 86400000);
  const client = useQueryClient();
  const id = post.postId;
  const schedule = movedSchedule(post, start, end);
  const validation = !move
    ? validDeadline(post, deadline, now)
      ? ""
      : "현재 시각과 기존 마감 이후부터 모임 시작까지 선택해 주세요."
    : start <= original || start <= now || start > now + 30 * 86400000
      ? "기존 시작 시각 이후, 오늘부터 30일 이내로 선택해 주세요."
      : end <= start
        ? "종료 시각은 시작 이후여야 해요."
        : schedule.deadlineAt && Date.parse(schedule.deadlineAt) <= now
          ? "새 마감이 미래가 되도록 일정을 더 미뤄 주세요."
          : "";
  const save = useMutation({
    mutationFn: async (reopen: boolean | null) =>
      move
        ? (await updateMeetingSchedule(id, { ...schedule, reopen })).post
        : extendDeadline(id, new Date(deadline).toISOString()),
    onSuccess: (updated) => {
      void client.invalidateQueries({ queryKey: ["posts"] });
      void client.invalidateQueries({ queryKey: ["post", String(id)] });
      void client.invalidateQueries({ queryKey: ["promotion", id] });
      done(updated);
    },
  });
  const problem = save.error && toApiError(save.error);
  return (
    <>
      <View pointerEvents={save.isPending ? "none" : "auto"} style={s.group}>
        {custom ? (
          <View style={s.row}>
            {["마감만 미루기", "모임 날짜 미루기"].map((name, i) => (
              <Pressable
                key={name}
                style={[s.tab, move === !!i && s.active]}
                onPress={() => {
                  save.reset();
                  setMove(!!i);
                }}
              >
                <Text style={move === !!i ? s.white : undefined}>{name}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={s.info}>
            마감이 모임 시작과 같아 모임 날짜만 미룰 수 있어요.
          </Text>
        )}
        <Text>지금 마감　{stamp(post.deadlineAt)}</Text>
        <Text>모임 시작　{stamp(post.startAt)}</Text>
        {move ? (
          <>
            <DateField
              label="새 시작 일시"
              time={start}
              change={(next) => {
                save.reset();
                setEnd(end + next - start);
                setStart(next);
              }}
            />
            <DateField
              label="새 종료 일시"
              time={end}
              change={(next) => {
                save.reset();
                setEnd(next);
              }}
            />
            <Text style={s.info}>
              새 마감　{stamp(schedule.deadlineAt ?? start)}
              {"\n"}일정 변경 알림이 확정 참가자에게 전송돼요.
            </Text>
          </>
        ) : (
          <>
            <DateField
              label="새 마감 일시"
              time={deadline}
              change={(next) => {
                save.reset();
                setDeadline(next);
              }}
            />
            <Text style={s.info}>
              모임 시작 시각까지 미룰 수 있어요. 일정 변경 알림은 보내지 않아요.
            </Text>
          </>
        )}
      </View>
      <View style={s.footer}>
        {problem?.code === "REOPEN_DECISION_REQUIRED" ? (
          <>
            <Text>마감된 모집을 다시 열까요?</Text>
            <Button label="다시 모집하기" onPress={() => save.mutate(true)} />
            <Button
              variant="text"
              label="일정만 변경하기"
              onPress={() => save.mutate(false)}
            />
          </>
        ) : (
          <>
            {!!(validation || problem) && (
              <Text style={s.error}>{validation || problem?.message}</Text>
            )}
            <Button
              label={thenPromote ? "연장하고 홍보 대상 고르기" : "연장하기"}
              loading={save.isPending}
              disabled={!!validation}
              onPress={() => save.mutate(null)}
            />
          </>
        )}
      </View>
    </>
  );
}
const s = StyleSheet.create({
  group: { gap: 18 },
  row: { flexDirection: "row", gap: 8 },
  tab: {
    flex: 1,
    paddingVertical: 13,
    alignItems: "center",
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  active: { backgroundColor: colors.text },
  white: { color: colors.white },
  field: {
    flex: 1,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  note: { color: "#687282", fontSize: 13 },
  info: {
    padding: 14,
    backgroundColor: colors.surface,
    borderRadius: 14,
    lineHeight: 21,
    fontSize: 13,
  },
  footer: { marginTop: "auto", gap: 12 },
  error: { color: colors.danger },
});
