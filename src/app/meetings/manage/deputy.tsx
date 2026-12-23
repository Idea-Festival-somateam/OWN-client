import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { setAttendanceDeputy } from "@/api/attendance";
import { toApiError } from "@/api/client";
import { useClock } from "@/api/useClock";
import { Button } from "@/components/Button";
import { InfoBox } from "@/components/InfoBox";
import { ListStatus } from "@/components/ListStatus";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useAttendance, useAttendanceAction } from "@/hooks/useAttendance";
import { useSession } from "@/stores/session";
import { participantLabel } from "@/utils/attendance";
import { formatDay, formatDeadline } from "@/utils/post";

/** 클럽장이 참가하지 않는 모임의 출석 기록 대리인 정하기 (피그마 기록 17) */
export default function DeputyScreen() {
  const params = useLocalSearchParams<{ postId?: string }>();
  const postId = Number(params.postId);
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const now = useClock();
  const { attendance, post, roles } = useAttendance(postId);
  const [picked, setPicked] = useState<number | null>(null);
  const action = useAttendanceAction(postId, (userId: number | null) =>
    setAttendanceDeputy(postId, userId),
  );
  const attendanceHref = {
    pathname: "/meetings/manage/attendance",
    params: { postId: String(postId) },
  } as const;

  // 로그인 안내와 권한 없음은 출석 화면이 맡는다.
  if (!isLoggedIn) return <Redirect href={attendanceHref} />;

  const data = attendance.data;
  const meeting = post.data;
  if (!data || !meeting) {
    return (
      <Screen back title="대리인 지정">
        <ListStatus
          loading={attendance.isLoading || post.isLoading}
          error={attendance.error ?? post.error}
          emptyText="모임을 찾을 수 없어요."
          onRetry={() => {
            if (!data) attendance.refetch();
            if (!meeting) post.refetch();
          }}
        />
      </Screen>
    );
  }
  if (!data.canSetDeputy || now >= Date.parse(data.recordDeadlineAt))
    return <Redirect href={attendanceHref} />;

  const deputyId = data.deputy?.userId ?? null;
  // 고른 사람이 그 사이에 빠졌으면 고르지 않은 것으로 본다.
  const wanted = picked ?? deputyId;
  const selected = data.participants.some(
    (p) => p.userId === wanted && p.deputyCandidate,
  )
    ? wanted
    : null;

  const submit = (userId: number | null) =>
    action.mutate(userId, {
      onSuccess: () => router.dismissTo(attendanceHref),
    });

  return (
    <Screen
      back
      title="대리인 지정"
      description="내가 가지 않는 경기는 대리인이 출석을 기록해요."
      footer={
        <>
          {action.isError && (
            <Text style={styles.error}>{toApiError(action.error).message}</Text>
          )}
          <Button
            label="대리인으로 지정하기"
            disabled={selected === null || selected === deputyId}
            loading={action.isPending && action.variables !== null}
            onPress={() => submit(selected)}
          />
          {deputyId !== null && (
            <Button
              variant="text"
              label="대리인 해제하기"
              disabled={action.isPending}
              onPress={() => submit(null)}
            />
          )}
        </>
      }
    >
      <InfoBox
        title={`${meeting.title} · ${formatDay(meeting.startAt)}`}
        body={`출석 기록 기한인 ${formatDeadline(data.recordDeadlineAt)}까지 정할 수 있어요.`}
      />
      <View style={styles.list}>
        <Text style={styles.heading}>참가자 중에서 고르기</Text>
        {data.participants.map((p) => {
          const on = p.userId === selected;
          const off = !p.deputyCandidate;
          return (
            <Pressable
              key={p.userId}
              accessibilityRole="radio"
              accessibilityLabel={p.nickname}
              accessibilityState={{ checked: on, disabled: off }}
              disabled={off || action.isPending}
              onPress={() => setPicked(p.userId)}
              style={[styles.card, on && styles.cardOn, off && styles.cardOff]}
            >
              <View style={styles.texts}>
                <Text style={styles.name} numberOfLines={1}>
                  {p.nickname}
                </Text>
                <Text style={styles.role}>
                  {off
                    ? "클럽 멤버만 고를 수 있어요"
                    : participantLabel(p.userId, undefined, roles)}
                </Text>
              </View>
              <View style={[styles.radio, on && styles.radioOn]}>
                {on && <View style={styles.dot} />}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { textAlign: "center", fontSize: 13, color: colors.danger },
  list: { gap: 10 },
  heading: { fontSize: 15, fontWeight: "700", color: colors.text },
  card: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
  },
  cardOn: { borderColor: colors.text, backgroundColor: colors.white },
  cardOff: { opacity: 0.45 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: "700", color: colors.text },
  role: { fontSize: 11, color: colors.subText },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.disabled,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { borderColor: colors.text, backgroundColor: colors.text },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.white },
});
