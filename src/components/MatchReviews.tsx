import { useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useNavigation } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  attended,
  attendanceLabels,
  saveReview,
  deleteComment,
  vote,
  type Player,
  type Review,
  type Target,
  type Results,
  type Result,
} from "@/api/reviews";
import { toApiError } from "@/api/client";
import { useClock } from "@/api/useClock";
import { Button } from "@/components/Button";
import { InfoBox } from "@/components/InfoBox";
import { LEVELS, SPORT_LABELS } from "@/constants/options";
import { colors } from "@/constants/theme";
import { useMyModeration } from "@/hooks/useMyModeration";
import type { Sport } from "@/types/user";
import {
  flaggedCommentText,
  remainingText,
  strikeNotice,
  timeoutLength,
} from "@/utils/moderation";
import { formatDeadline } from "@/utils/post";

export function openView(
  postId: number,
  view: "edit" | "results" | "vote" | "list",
  userId?: number,
) {
  router.push({
    pathname: "/meetings/reviews",
    params: { postId, view, ...(userId ? { userId } : {}) },
  });
}
export function back() {
  if (router.canGoBack()) router.back();
  else router.replace("/notifications");
}
export function useDeadline(date?: string | null) {
  const [now, setNow] = useState(Date.now);
  const end = Date.parse(date ?? "");
  const left = end - now;
  useEffect(() => {
    if (left > 0) {
      const timer = setTimeout(() => setNow(Date.now()), Math.min(left, 60000));
      return () => clearTimeout(timer);
    }
  }, [left]);
  const minutes = Math.ceil(left / 60000);
  const label = date
    ? new Date(end).toLocaleString("ko-KR", {
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }) + "까지"
    : "";
  return {
    active: left > 0,
    label:
      left > 0
        ? label +
          " · " +
          (minutes >= 60 ? Math.floor(minutes / 60) + "시간 " : "") +
          (minutes % 60) +
          "분 남음"
        : "평가가 마감됐어요",
  };
}

function Person({ player, detail }: { player: Player; detail: string }) {
  return (
    <View style={[s.row, s.fill]}>
      {player.profileImageUrl ? (
        <Image source={{ uri: player.profileImageUrl }} style={s.avatar} />
      ) : (
        <View style={s.avatar}>
          <Text style={s.bold}>{player.nickname.slice(0, 1)}</Text>
        </View>
      )}
      <View style={s.fill}>
        <Text style={s.bold}>{player.nickname}</Text>
        <Text style={s.note}>{detail}</Text>
      </View>
    </View>
  );
}
type Props = { id: number; editable: boolean; deadline: string };
type ListProps = Props & { targets: Target[]; selected: number | null };
function Notice({ title, text }: { title: string; text: string }) {
  return (
    <View style={[s.card, s.pink]}>
      <Text style={s.strong}>{title}</Text>
      <Text style={s.note}>{text}</Text>
    </View>
  );
}
export function ReviewList({
  id,
  targets,
  selected,
  editable,
  deadline,
}: ListProps) {
  return (
    <>
      <Notice
        title={editable ? deadline : "평가가 마감됐어요"}
        text={
          editable
            ? "누가 남겼는지는 보이지 않아요. 하고 싶은 만큼만 해도 돼요."
            : "내가 쓴 댓글은 언제든 지울 수 있어요."
        }
      />
      {editable ? (
        <Pressable style={s.line} onPress={() => openView(id, "vote")}>
          <Text style={s.fill}>MVP 투표</Text>
          <Text style={s.accent}>
            {targets.find((t) => t.userId === selected)?.nickname ??
              "아직 안 했어요"}
          </Text>
          <Text>›</Text>
        </Pressable>
      ) : (
        <Button
          label="경기 결과 보기"
          onPress={() => openView(id, "results")}
        />
      )}
      <View>
        <Text style={s.bold}>함께한 사람</Text>
        {!targets.length && (
          <Text style={s.subtitle}>평가할 사람이 없어요.</Text>
        )}
        {targets.map((t) => (
          <Pressable
            key={t.userId}
            style={s.line}
            onPress={() => openView(id, "edit", t.userId)}
          >
            <Person
              player={t}
              detail={
                attendanceLabels[t.attendance] +
                (!attended(t) ? " · 댓글만 남길 수 있어요" : "")
              }
            />
            {t.review ? (
              <Text style={s.badge}>평가 완료</Text>
            ) : editable && attended(t) ? (
              <Text style={[s.badge, s.dark, s.white]}>평가하기</Text>
            ) : null}
            <Text>›</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function useSave(id: number, action: () => Promise<unknown>) {
  const client = useQueryClient();
  const navigation = useNavigation();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await Promise.all(
        ["reviews", "results"].map((key) =>
          client.invalidateQueries({ queryKey: [key, id] }),
        ),
      );
      if (navigation.isFocused()) back();
    },
    onError: (error) => {
      const { code } = toApiError(error);
      // 걸린 횟수와 타임아웃을 새로 받은 뒤에 안내를 보여준다.
      if (code === "CONTENT_FLAGGED" || code === "USER_TIMED_OUT")
        return client.invalidateQueries({ queryKey: ["moderation"] });
      if (
        [
          "REVIEW_DEADLINE_PASSED",
          "NOT_ATTENDED",
          "REVIEW_TARGET_ABSENT",
          "BLOCKED_USER",
        ].includes(code)
      )
        void client.invalidateQueries({ queryKey: ["reviews", id] });
    },
  });
}

export function Vote({ id, editable, deadline, targets, selected }: ListProps) {
  const [choice, setChoice] = useState(selected);
  const candidates = targets.filter(attended);
  const save = useSave(id, () => vote(id, choice));
  return (
    <>
      <Notice
        title={editable ? deadline : "투표가 마감됐어요"}
        text="가장 많이 받은 사람이 MVP예요. 같으면 모두 MVP가 돼요."
      />
      <View style={s.group}>
        {!candidates.length && <Text>투표할 사람이 없어요.</Text>}
        {candidates.map((t) => {
          const checked = choice === t.userId;
          return (
            <Pressable
              key={t.userId}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              disabled={!editable || save.isPending}
              style={[s.row, s.card, checked && s.checked]}
              onPress={() => setChoice(checked ? null : t.userId)}
            >
              <Person player={t} detail={attendanceLabels[t.attendance]} />
              <View style={[s.radio, checked && s.dot]} />
            </Pressable>
          );
        })}
      </View>
      <View style={s.footer}>
        {save.error && (
          <Text style={s.error}>{toApiError(save.error).message}</Text>
        )}
        {editable && (
          <Button
            loading={save.isPending}
            disabled={
              choice === selected ||
              (choice !== null && !candidates.some((t) => t.userId === choice))
            }
            label={
              choice === null && selected !== null
                ? "투표 취소하기"
                : selected !== null
                  ? "투표 변경하기"
                  : "투표하기"
            }
            onPress={() => save.mutate()}
          />
        )}
      </View>
    </>
  );
}

function Options<T extends string | number>({
  options,
  value,
  change,
  disabled,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  change: (v: T | null) => void;
  disabled: boolean;
}) {
  return (
    <View style={s.row}>
      {options.map((o) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: o.value === value }}
          disabled={disabled}
          key={o.value}
          onPress={() => change(o.value === value ? null : o.value)}
          style={[s.option, value === o.value && s.dark]}
        >
          <Text style={[s.strong, value === o.value && s.white]}>
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
const comparisons = [
  { value: "LOWER", label: "낮음" },
  { value: "SAME", label: "맞음" },
  { value: "HIGHER", label: "높음" },
] as const;
const scores = [1, 2, 3, 4, 5].map((value) => ({
  value,
  label: String(value),
}));

/** 내 타임아웃. 이 경기의 클럽장이 풀어 줬으면 null */
function useCommentTimeout(clubId: number | null | undefined) {
  const { data, isError } = useMyModeration();
  const now = useClock();
  const timeout = data?.timeout;
  const active =
    !isError &&
    timeout &&
    Date.parse(timeout.until) > now &&
    !(clubId && timeout.releasedClubIds.includes(clubId));
  return {
    moderation: isError ? undefined : data,
    timeout: active ? timeout : null,
    now,
  };
}

export function ReviewEditor({
  id,
  clubId,
  target,
  sport,
  editable,
  deadline,
}: Props & {
  /** 이 경기의 클럽. 아직 모르면 undefined */
  clubId: number | null | undefined;
  target: Target;
  sport: string;
}) {
  const [draft, setDraft] = useState<Review>(
    target.review ?? {
      levelComparison: null,
      performance: null,
      comment: null,
    },
  );
  const [confirm, setConfirm] = useState(false);
  const save = useSave(id, () => saveReview(id, target, draft));
  const remove = useSave(id, () => deleteComment(id, target.userId));
  const locked = !editable || save.isPending || remove.isPending;
  const level = LEVELS.find((l) => l.code === target.ownLevel)?.label;
  const present = attended(target);
  const comment = draft.comment ?? "";
  const empty = !draft.performance && !draft.levelComparison && !comment.trim();
  const { moderation, timeout, now } = useCommentTimeout(clubId);
  // AI 검사에 걸린 댓글. 그대로 다시 보내면 또 걸리므로 고치기 전에는 막는다.
  const [flagged, setFlagged] = useState<{ comment: string; text: string }>();
  const stillFlagged = !!flagged && flagged.comment === comment.trim();
  const problem = save.error && toApiError(save.error);
  const rejected = problem?.code === "CONTENT_FLAGGED";
  const unchecked = problem?.code === "MODERATION_UNAVAILABLE";
  const submit = () =>
    save.mutate(undefined, {
      onError: (error) => {
        const e = toApiError(error);
        if (e.code === "CONTENT_FLAGGED")
          setFlagged({ comment: comment.trim(), text: flaggedCommentText(e) });
      },
    });
  const notice = () => {
    if (unchecked)
      return {
        title: "지금은 댓글을 저장할 수 없어요",
        body: "잠시 뒤 다시 시도해 주세요. 쓰던 글은 그대로 있어요.",
      };
    // 어느 클럽의 경기인지 모르면 풀렸는지도 모르니, 방금 받은 타임아웃만 알린다.
    if (timeout && (rejected || clubId !== undefined)) {
      // 저장된 댓글은 그대로 보내면 된다. 지우면 풀릴 때까지 다시 쓸 수 없다.
      const rest = `댓글을 ${target.review?.comment ? "고치지 않으면" : "빼면"} 나머지 평가는 저장할 수 있어요.`;
      return {
        title: rejected
          ? `댓글을 저장하지 않았어요 · ${timeoutLength(timeout.startedAt, timeout.until)} 타임아웃`
          : `지금은 댓글을 쓸 수 없어요 · ${remainingText(timeout.until, now)}`,
        body: `${formatDeadline(timeout.until)}에 풀려요.${present ? ` ${rest}` : ""}`,
      };
    }
    if (!rejected) return null;
    const strike = moderation && strikeNotice(moderation);
    return {
      title: `댓글을 저장하지 않았어요${moderation?.strikeCount === 1 ? " · 1번째 경고" : ""}`,
      body: strike?.body ?? "고친 뒤에 다시 저장해 주세요.",
    };
  };
  const info = editable ? notice() : null;
  return (
    <>
      <Text style={s.note}>{editable ? deadline : "평가가 마감됐어요"}</Text>
      <View style={s.row}>
        <Person
          player={target}
          detail={
            present && level
              ? (SPORT_LABELS[sport as Sport] ?? sport) + " OWN 등급 " + level
              : attendanceLabels[target.attendance]
          }
        />
      </View>
      {present ? (
        <>
          {level && (
            <View style={s.group}>
              <Text style={s.strong}>{level}과 비교하면 실제 실력은요?</Text>
              <Options
                disabled={locked}
                options={[...comparisons]}
                value={draft.levelComparison}
                change={(levelComparison) =>
                  setDraft({ ...draft, levelComparison })
                }
              />
            </View>
          )}
          <View style={s.group}>
            <View style={s.row}>
              <Text style={[s.strong, s.fill]}>활약도</Text>
              <Text style={s.note}>1점 아쉬워요 · 5점 최고예요</Text>
            </View>
            <Options
              disabled={locked}
              options={scores}
              value={draft.performance}
              change={(performance) => setDraft({ ...draft, performance })}
            />
          </View>
        </>
      ) : (
        <Notice
          title="오지 않은 사람에게는 댓글만 남길 수 있어요"
          text="활약 평가와 MVP 투표는 할 수 없어요."
        />
      )}
      <View style={s.group}>
        <View style={s.row}>
          <Text style={[s.fill, s.strong]}>댓글</Text>
          <Text style={s.note}>{comment.length}/100</Text>
          {!!target.review?.comment && (
            <Pressable
              disabled={save.isPending}
              hitSlop={10}
              onPress={() => setConfirm(true)}
            >
              <Text style={s.note}>지우기</Text>
            </Pressable>
          )}
        </View>
        <TextInput
          style={[s.card, s.input, stillFlagged && s.wrong]}
          accessibilityLabel="댓글"
          placeholder={editable ? "댓글을 남겨 주세요" : "남긴 댓글이 없어요"}
          multiline
          maxLength={100}
          editable={!locked}
          value={comment}
          onChangeText={(comment) => setDraft({ ...draft, comment })}
        />
        {stillFlagged ? (
          <Text style={[s.note, s.error]} accessibilityLiveRegion="polite">
            ! {flagged.text}
            {!timeout && " 고쳐 써 주세요."}
          </Text>
        ) : (
          <Text style={s.note}>
            댓글은 클럽 멤버와 받은 사람이 볼 수 있어요.
          </Text>
        )}
      </View>
      {info && <InfoBox title={info.title} body={info.body} accent />}
      <View style={s.footer}>
        {problem && !rejected && !unchecked && (
          <Text style={s.error}>{problem.message}</Text>
        )}
        {editable && (
          <Button
            label={
              empty && target.review
                ? "평가 지우기"
                : rejected || unchecked
                  ? "다시 저장하기"
                  : "저장하기"
            }
            loading={save.isPending}
            disabled={(empty && !target.review) || stillFlagged}
            onPress={submit}
          />
        )}
      </View>
      <Modal
        transparent
        visible={confirm}
        animationType="fade"
        onRequestClose={() => setConfirm(false)}
      >
        <View style={s.scrim}>
          <View style={s.sheet}>
            <Text style={s.title}>댓글을 지울까요?</Text>
            <Text style={s.note}>
              수준 비교와 활약도는 그대로 남아요.{"\n"}평가 기한이 지나면 다시
              쓸 수 없어요.
            </Text>
            {remove.error && (
              <Text style={s.error}>{toApiError(remove.error).message}</Text>
            )}
            <Button
              label="댓글 지우기"
              loading={remove.isPending}
              onPress={() => remove.mutate()}
            />
            <Button
              variant="text"
              label="취소"
              disabled={remove.isPending}
              onPress={() => setConfirm(false)}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}
function stats(p: Result) {
  const { higher, same, lower } = p.levelComparison;
  return {
    avg: p.performanceAverage?.toFixed(1) ?? "없음",
    counts: `높음 ${higher} · 맞음 ${same} · 낮음 ${lower}`,
  };
}
function Comments({ player }: { player: Result }) {
  return (
    <>
      {player.comments?.map((comment, i) => (
        <Text key={i} style={s.card}>
          {comment}
        </Text>
      ))}
    </>
  );
}
export function ResultList({
  results,
  me,
  id,
}: {
  results: Results;
  me: number;
  id: number;
}) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const mine = results.participants.find((p) => p.userId === me);
  const deadline = useDeadline(results.reviewDeadlineAt);
  const client = useQueryClient();
  if (!results.finalized)
    return (
      <>
        <Notice
          title="아직 결과가 공개되지 않았어요"
          text={
            !results.reviewDeadlineAt
              ? "평가가 열리기 전이에요."
              : deadline.active
                ? deadline.label
                : "경기 결과를 집계하고 있어요."
          }
        />
        <Button
          label="새로고침"
          onPress={() =>
            client.invalidateQueries({ queryKey: ["results", id] })
          }
        />
      </>
    );
  return (
    <>
      <View style={[s.row, s.card, s.pink]}>
        <Text style={s.title}>🏆</Text>
        <View style={s.fill}>
          <Text style={s.note}>
            {results.mvps.length > 1 ? "공동 MVP" : "이 경기의 MVP"}
          </Text>
          <Text style={s.bold}>
            {results.mvps.map((p) => p.nickname).join(", ") || "MVP 없음"}
          </Text>
        </View>
      </View>
      {mine && (
        <View style={s.group}>
          <Text style={s.bold}>내가 받은 평가</Text>
          {attended(mine) && (
            <View style={s.row}>
              <View style={[s.card, s.fill]}>
                <Text style={s.note}>활약도 평균</Text>
                <Text style={s.bold}>
                  {mine.performanceAverage === null
                    ? "없음"
                    : stats(mine).avg + " / 5점"}
                </Text>
              </View>
              <View style={[s.card, s.fill]}>
                <Text style={s.note}>수준 비교</Text>
                <Text style={s.strong}>{stats(mine).counts}</Text>
              </View>
            </View>
          )}
          <Comments player={mine} />
        </View>
      )}
      <View>
        <Text style={s.bold}>함께한 사람</Text>
        {results.participants
          .filter((p) => p.userId !== me)
          .map((p) => {
            const count = p.comments?.length;
            const summary = attended(p)
              ? "활약도 " + stats(p).avg + " · " + stats(p).counts
              : attendanceLabels[p.attendance];
            return (
              <View key={p.userId}>
                <Pressable
                  style={s.line}
                  disabled={!count}
                  onPress={() =>
                    setExpanded(expanded === p.userId ? null : p.userId)
                  }
                >
                  <Person
                    player={p}
                    detail={summary + (count ? " · 댓글 " + count : "")}
                  />
                  {results.mvps.some((m) => m.userId === p.userId) && (
                    <Text style={[s.badge, s.accent, s.pink]}>MVP</Text>
                  )}
                  {!!count && <Text>{expanded === p.userId ? "⌄" : "›"}</Text>}
                </Pressable>
                {expanded === p.userId && <Comments player={p} />}
              </View>
            );
          })}
      </View>
      {mine && attended(mine) && (
        <Button
          variant="text"
          label="내가 남긴 평가 보기"
          onPress={() => openView(id, "list")}
        />
      )}
    </>
  );
}

export const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { paddingHorizontal: 22, paddingBottom: 18, flexGrow: 1, gap: 20 },
  back: { width: 44, height: 44, justifyContent: "center" },
  arrow: { fontSize: 32 },
  title: { fontSize: 23, fontWeight: "700", color: colors.text },
  subtitle: { marginTop: 8, fontSize: 13, color: "#687282" },
  note: { fontSize: 12, lineHeight: 18, color: "#687282" },
  bold: { fontSize: 15, fontWeight: "700", color: colors.text },
  strong: { fontSize: 13, fontWeight: "600", color: colors.text },
  group: { gap: 9 },
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 54,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.selected,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 4,
    color: colors.text,
  },
  pink: { backgroundColor: "#FFF5EF" },
  accent: { color: "#DE5127", fontSize: 12 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: colors.surface,
    fontSize: 11,
    color: "#626C79",
    overflow: "hidden",
  },
  option: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 13,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  dark: { backgroundColor: colors.text },
  white: { color: colors.white },
  checked: {
    borderWidth: 1,
    backgroundColor: colors.white,
    borderColor: colors.text,
  },
  radio: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.disabled,
    backgroundColor: colors.white,
  },
  dot: { borderWidth: 6, borderColor: colors.text },
  input: { minHeight: 94, textAlignVertical: "top", paddingTop: 14 },
  wrong: { borderWidth: 1, borderColor: colors.danger },
  footer: { marginTop: "auto", gap: 12 },
  error: { color: colors.danger },
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: "#10121466" },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    gap: 14,
  },
});
const s = styles;
