import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/Button";
import { usePromotion } from "@/components/promotion/Actions";
import { Extension, stamp } from "@/components/promotion/Extension";
import { usePost } from "@/api/usePosts";
import { usePostRole } from "@/api/postClubs";
import { isNetworkError, toApiError } from "@/api/client";
import {
  audienceLabels,
  getDraft,
  sendPromotion,
  type Audience,
  type Promotion,
} from "@/api/promotion";
import { canExtend, canPromote } from "@/utils/promotion";
import { canManagePost } from "@/utils/postOptions";
import { colors } from "@/constants/theme";
import type { PostDetail } from "@/types/meeting";

function close() {
  if (router.canGoBack()) router.back();
  else router.replace("/notifications");
}
export default function PromotionScreen() {
  const { postId, step } = useLocalSearchParams<{
    postId: string;
    step?: string;
  }>();
  const { query } = usePost(postId);
  const post = query.data;
  return (
    <SafeAreaView style={s.fill}>
      <KeyboardAvoidingView
        style={s.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.page}
        >
          <Pressable
            accessibilityLabel="뒤로 가기"
            style={s.back}
            onPress={close}
          >
            <Text style={s.title}>‹</Text>
          </Pressable>
          {query.error && !(post && isNetworkError(query.error)) ? (
            <>
              <Text>{toApiError(query.error).message}</Text>
              <Button label="다시 시도" onPress={() => query.refetch()} />
            </>
          ) : post ? (
            <Flow key={postId} initial={step} post={post} />
          ) : query.isLoading ? (
            <ActivityIndicator />
          ) : (
            <Text>모집글을 확인할 수 없어요.</Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
function Flow({ initial, post }: { initial?: string; post: PostDetail }) {
  const [step, setStep] = useState(
    initial === "shortage"
      ? "shortage"
      : initial === "extend"
        ? "extend"
        : "audience",
  );
  const [updated, setUpdated] = useState<PostDetail>();
  const current = updated ?? post;
  const role = usePostRole(current.club?.clubId);
  const manager = canManagePost(
    current,
    current.myParticipation === "AUTHOR",
    role,
  );
  const allowed = canPromote(current, role);
  const { query, key } = usePromotion(post.postId, allowed);
  const status = query.data;
  const extending = step === "extend" || step === "both";
  const info = (
    <Text style={s.note}>
      {current.title} · {current.confirmedCount}/{current.capacity}명
    </Text>
  );
  if (current.club && !role)
    return (
      <Text>
        클럽 권한을 확인하고 있어요. 권한을 확인할 수 없으면 다시 열어 주세요.
      </Text>
    );
  if (step === "done")
    return (
      <>
        <Text style={s.title}>일정을 변경했어요</Text>
        {info}
        <Text>새 마감　{stamp(current.deadlineAt)}</Text>
        <Button label="확인" onPress={close} />
      </>
    );
  if (step === "shortage" || extending) {
    if (!manager || !canExtend(current))
      return (
        <>
          <Text>지금은 모집을 연장할 수 없어요.</Text>
          <Button
            label="모집글 보기"
            onPress={() => router.replace(`/meetings/${post.postId}`)}
          />
        </>
      );
    if (extending)
      return (
        <>
          <Text style={s.title}>모집 연장</Text>
          {info}
          <Extension
            post={current}
            thenPromote={step === "both"}
            done={(result) => {
              setUpdated(result);
              setStep(
                step === "both" && result.status === "OPEN"
                  ? "audience"
                  : "done",
              );
            }}
          />
        </>
      );
    return (
      <>
        <Text style={s.title}>모집 인원이 부족했어요</Text>
        {info}
        <Text style={s.card}>
          현재 {current.confirmedCount}명이 확정됐어요.{"\n"}
          {stamp(current.deadlineAt)}에 마감돼요.
        </Text>
        <Button label="기간 연장만" onPress={() => setStep("extend")} />
        {allowed &&
          (status?.sent ? (
            <Text style={s.note}>이미 홍보를 보내서 다시 보낼 수 없어요.</Text>
          ) : (
            <Button label="연장하고 홍보하기" onPress={() => setStep("both")} />
          ))}
        <Button variant="text" label="그대로 두기" onPress={close} />
      </>
    );
  }
  if (!allowed)
    return (
      <Text>
        개인 글은 작성자, 클럽 글은 클럽장과 운영진이 홍보할 수 있어요.
      </Text>
    );
  if (query.error && !(status && isNetworkError(query.error)))
    return (
      <>
        <Text>{toApiError(query.error).message}</Text>
        <Button label="홍보 상태 다시 확인" onPress={() => query.refetch()} />
      </>
    );
  if (!status) return <ActivityIndicator />;
  if (status.sent)
    return (
      <>
        <Text style={s.title}>홍보를 보냈어요</Text>
        {info}
        <Text>
          개인 {status.sent.userCount}명과 클럽 {status.sent.clubCount}곳에
          알렸어요.
        </Text>
        <Text style={s.card}>
          이 모집글은 홍보를 다시 보낼 수 없어요. 자동 홍보도 더 보내지 않아요.
        </Text>
        <Button label="확인" onPress={close} />
      </>
    );
  if (current.status !== "OPEN")
    return <Text>모집 중인 글만 홍보할 수 있어요.</Text>;
  return (
    <Compose
      id={post.postId}
      status={status}
      queryKey={key}
      title={current.title}
    />
  );
}

function Compose({
  id,
  status,
  queryKey,
  title,
}: {
  id: number;
  status: Promotion;
  queryKey: readonly unknown[];
  title: string;
}) {
  const [selected, setSelected] = useState<Audience[]>([]);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const client = useQueryClient();
  const chosen = status.audiences.filter(
    (a) => a.available && selected.includes(a.type),
  );
  const users = Math.min(
    30,
    chosen.reduce(
      (n, a) => (a.type === "SIMILAR_CLUBS" ? n : n + a.expectedCount),
      0,
    ),
  );
  const clubs =
    chosen.find((a) => a.type === "SIMILAR_CLUBS")?.expectedCount ?? 0;
  function refresh(error: unknown) {
    if (
      [
        "PROMOTION_ALREADY_SENT",
        "PROMOTION_AUDIENCE_NOT_ALLOWED",
        "POST_NOT_OPEN",
      ].includes(toApiError(error).code)
    ) {
      void client.invalidateQueries({ queryKey });
      void client.invalidateQueries({ queryKey: ["post", String(id)] });
    }
  }
  const draft = useMutation({
    mutationFn: () => getDraft(id),
    onSuccess: (data) => {
      setMessage(data.message);
      setEditing(true);
    },
    onError: refresh,
  });
  const send = useMutation({
    mutationFn: () =>
      sendPromotion(
        id,
        chosen.map((a) => a.type),
        message,
      ),
    onSuccess: async (sent) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, { ...status, sent });
    },
    onError: refresh,
  });
  const error = send.error || draft.error;
  const problem = error ? toApiError(error) : null;
  const blocked = problem?.code === "PROMOTION_ALREADY_SENT";
  return (
    <>
      <Text style={s.title}>{editing ? "홍보 문구" : "홍보하기"}</Text>
      <Text style={s.note}>
        {title} · 모집글 하나로 홍보는 한 번만 보낼 수 있어요.
      </Text>
      {editing ? (
        <>
          <Text style={s.note}>문구　{message.length}/200</Text>
          <TextInput
            accessibilityLabel="홍보 문구"
            style={[
              s.card,
              s.input,
              problem?.code === "CONTENT_FLAGGED" && s.flagged,
            ]}
            multiline
            maxLength={200}
            value={message}
            editable={!send.isPending && !blocked}
            onChangeText={(value) => {
              send.reset();
              setMessage(value);
            }}
          />
          <Text style={s.card}>
            {draft.data?.aiGenerated
              ? "AI가 모집글을 보고 쓴 초안이에요."
              : "기본 문구로 만든 초안이에요."}{" "}
            날짜와 장소를 확인해 주세요. 문구를 고치면 보내기 전에 다시
            검사해요.
          </Text>
          <Pressable
            disabled={send.isPending || blocked}
            onPress={() => {
              setEditing(false);
              send.reset();
            }}
          >
            <Text style={s.note}>대상 변경　›</Text>
          </Pressable>
        </>
      ) : (
        <View style={s.group}>
          {status.audiences.map((a) => {
            const checked = a.available && selected.includes(a.type);
            return (
              <Pressable
                key={a.type}
                accessibilityRole="checkbox"
                accessibilityState={{ checked, disabled: !a.available }}
                disabled={!a.available || draft.isPending || blocked}
                style={[s.card, s.row, checked && s.checked]}
                onPress={() =>
                  setSelected(
                    checked
                      ? selected.filter((t) => t !== a.type)
                      : [...selected, a.type],
                  )
                }
              >
                <Text style={s.fill}>
                  {checked ? "✓  " : "○  "}
                  {audienceLabels[a.type]}
                </Text>
                <Text style={s.note}>
                  {a.available
                    ? a.expectedCount +
                      (a.type === "SIMILAR_CLUBS" ? "곳" : "명")
                    : "선택 불가"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <Text style={s.card}>
        예상 최대 개인 {users}명 · 클럽 {clubs}곳{"\n"}중복된 사람은 한 번만
        받아요. 실제 발송 수는 달라질 수 있어요.
      </Text>
      <View style={s.footer}>
        {problem && (
          <Text style={s.error}>
            {blocked
              ? "이미 홍보를 보내서 다시 보낼 수 없어요."
              : problem.message}
          </Text>
        )}
        {problem?.code === "CONTENT_FLAGGED" && (
          <Text style={s.note}>
            아직 보내지 않았어요. 문구를 고쳐 다시 보내 주세요. 경고나 타임아웃
            횟수에는 포함되지 않아요.
          </Text>
        )}
        {editing ? (
          <Button
            label="홍보 보내기"
            disabled={!message.trim() || !chosen.length || blocked}
            loading={send.isPending}
            onPress={() => send.mutate()}
          />
        ) : (
          <Button
            label="다음 · 문구 확인"
            disabled={!chosen.length || blocked}
            loading={draft.isPending}
            onPress={() => (draft.data ? setEditing(true) : draft.mutate())}
          />
        )}
      </View>
    </>
  );
}
const s = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1, paddingHorizontal: 22, paddingBottom: 24, gap: 16 },
  back: { width: 44, height: 44, justifyContent: "center" },
  title: { fontSize: 23, fontWeight: "700", color: colors.text },
  note: { fontSize: 13, color: "#687282", lineHeight: 19 },
  group: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", minHeight: 56 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 15,
    padding: 15,
    lineHeight: 21,
    fontSize: 13,
  },
  checked: {
    borderWidth: 1,
    borderColor: colors.text,
    backgroundColor: colors.white,
  },
  input: { minHeight: 150, textAlignVertical: "top", color: colors.text },
  flagged: { borderColor: colors.danger, borderWidth: 1 },
  error: { color: colors.danger },
  footer: { marginTop: "auto", gap: 12 },
});
