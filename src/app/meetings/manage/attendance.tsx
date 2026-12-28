import { useQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { saveAttendance } from "@/api/attendance";
import { toApiError } from "@/api/client";
import { getMyProfile } from "@/api/profile";
import { useClock } from "@/api/useClock";
import {
  BottomSheet,
  MenuRow,
  SheetBody,
  SheetTitle,
} from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { InfoBox } from "@/components/InfoBox";
import { ListStatus } from "@/components/ListStatus";
import { openView } from "@/components/MatchReviews";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useAttendance, useAttendanceAction } from "@/hooks/useAttendance";
import { useSession } from "@/stores/session";
import type { AttendanceStatus } from "@/types/attendance";
import {
  ATTENDANCE_LABELS,
  attendanceNotice,
  participantLabel,
  type Picks,
  recordsToSave,
} from "@/utils/attendance";
import { formatDay, formatDeadline } from "@/utils/post";

const STATUS_TEXT = Object.fromEntries(
  ATTENDANCE_LABELS.map(({ code, label }) => [code, label]),
) as Record<AttendanceStatus, string>;

/**
 * 모임의 출석 기록 (피그마 기록 13~16). 출석은 QR로 하고, 여기서는 결과를 보고 잘못된 것만 고친다.
 * 방장(클럽 모임은 클럽장, 참가하지 않으면 대리인)이 고치고, 다른 참가자와 멤버는 보기만 한다.
 */
export default function AttendanceScreen() {
  const params = useLocalSearchParams<{ postId?: string }>();
  const postId = Number(params.postId);
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const now = useClock();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });
  const { attendance, post, roles } = useAttendance(postId);
  const [picks, setPicks] = useState<Picks>({});
  const [savedOpen, setSavedOpen] = useState(false);
  const save = useAttendanceAction(
    postId,
    (records: { userId: number; status: AttendanceStatus }[]) =>
      saveAttendance(postId, records),
  );

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: `/meetings/manage/attendance?postId=${postId}` },
        }}
      />
    );
  }

  const data = attendance.data;
  const meeting = post.data;
  if (!data || !meeting) {
    return (
      <Screen back title="출석 기록">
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

  const deadline = formatDeadline(data.recordDeadlineAt);
  const ended = Date.parse(meeting.endAt) <= now;
  const open = now < Date.parse(data.recordDeadlineAt);
  const editable = data.canRecord && ended && open;
  const notice = attendanceNotice(data, ended, now, deadline);
  const records = recordsToSave(data.participants, picks);
  const changed = data.participants.some(
    ({ userId, status }) => picks[userId] && picks[userId] !== status,
  );

  // 출석한 사람만 평가할 수 있다.
  const canReview =
    !!meeting.club &&
    data.participants.some(
      ({ userId, status }) =>
        userId === me.data?.userId &&
        (status === "PRESENT" || status === "LATE"),
    );

  const submit = () => {
    if (!records) return;
    save.mutate(records, {
      onSuccess: () => {
        setPicks({});
        setSavedOpen(true);
      },
    });
  };

  return (
    <Screen
      back
      title="출석 기록"
      description={`${meeting.title} · ${formatDay(meeting.startAt)}`}
      footer={
        editable && (
          <>
            {save.isError && (
              <Text style={styles.error}>{toApiError(save.error).message}</Text>
            )}
            <Button
              label="저장하기"
              disabled={!records || !changed}
              loading={save.isPending}
              onPress={submit}
            />
          </>
        )
      }
    >
      <InfoBox title={notice.title} body={notice.body} accent={editable} />
      {data.canSetDeputy && open && (
        <MenuRow
          label="출석 기록 대리인"
          value={data.deputy?.nickname ?? "정하기"}
          onPress={() =>
            router.push({
              pathname: "/meetings/manage/deputy",
              params: { postId: String(postId) },
            })
          }
        />
      )}
      <View>
        {data.participants.map((p) => {
          const label = participantLabel(p.userId, me.data?.userId, roles);
          if (!editable)
            return (
              <PersonRow
                key={p.userId}
                person={p}
                description={label || undefined}
              >
                {p.status && (
                  <Text style={styles.badge}>{STATUS_TEXT[p.status]}</Text>
                )}
              </PersonRow>
            );
          const current = picks[p.userId] ?? p.status;
          return (
            <View key={p.userId} style={styles.person}>
              <View style={styles.nameLine}>
                <Text style={styles.name} numberOfLines={1}>
                  {p.nickname}
                </Text>
                <Text style={styles.role}>{label}</Text>
              </View>
              <View style={styles.choices} accessibilityRole="radiogroup">
                {ATTENDANCE_LABELS.map(({ code, label: text }) => {
                  const on = current === code;
                  return (
                    <Pressable
                      key={code}
                      accessibilityRole="radio"
                      accessibilityLabel={`${p.nickname} ${text}`}
                      accessibilityState={{ checked: on }}
                      disabled={save.isPending}
                      onPress={() =>
                        setPicks((old) => ({ ...old, [p.userId]: code }))
                      }
                      style={[
                        styles.choice,
                        code === "EXCUSED" && styles.wide,
                        on && styles.choiceOn,
                      ]}
                    >
                      <Text
                        style={[styles.choiceText, on && styles.choiceTextOn]}
                      >
                        {text}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>

      <BottomSheet visible={savedOpen} onClose={() => setSavedOpen(false)}>
        <SheetTitle>출석을 저장했어요</SheetTitle>
        <SheetBody>
          {!!meeting.club && "출석한 사람끼리 평가할 수 있게 열렸어요.\n"}
          {deadline}까지는 출석을 고칠 수 있어요.
        </SheetBody>
        <InfoBox
          title="노쇼나 연락 후 불참으로 고치면"
          body="그 사람이 남긴 평가와 받은 평가가 빠져요."
        />
        {canReview && (
          <Button
            label="평가하러 가기"
            onPress={() => {
              setSavedOpen(false);
              openView(postId, "list");
            }}
          />
        )}
        <Button
          label="확인"
          variant={canReview ? "text" : "primary"}
          onPress={() => setSavedOpen(false)}
        />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { textAlign: "center", fontSize: 13, color: colors.danger },
  person: {
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  nameLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  role: { fontSize: 11, color: colors.subText },
  choices: { flexDirection: "row", gap: 8 },
  choice: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  wide: { flex: 1.7 },
  choiceOn: { backgroundColor: colors.text },
  choiceText: { fontSize: 12, color: colors.subText },
  choiceTextOn: { fontWeight: "700", color: colors.white },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    overflow: "hidden",
    fontSize: 11,
    color: colors.subText,
    backgroundColor: colors.surface,
  },
});
