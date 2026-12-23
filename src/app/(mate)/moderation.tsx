import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { toApiError } from "@/api/client";
import { getMyClubs } from "@/api/clubs";
import { sendReleaseRequest } from "@/api/moderation";
import { useClock } from "@/api/useClock";
import {
  BottomSheet,
  MenuRow,
  SheetBody,
  SheetTitle,
} from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { EmptyBox } from "@/components/EmptyBox";
import { FlaggedBox } from "@/components/FlaggedBox";
import { InfoBox } from "@/components/InfoBox";
import { ListStatus } from "@/components/ListStatus";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useMyModeration } from "@/hooks/useMyModeration";
import { useSession } from "@/stores/session";
import type { ReleaseStatus } from "@/types/moderation";
import {
  remainingText,
  strikeNotice,
  timeoutLength,
} from "@/utils/moderation";
import { formatDeadline } from "@/utils/post";

const MAX = 200;
const STATUS: Record<ReleaseStatus, string> = {
  PENDING: "기다리는 중",
  RELEASED: "풀어 줌",
  KEPT: "그대로 둠",
  EXPIRED: "만료됨",
};

/** 내 경고와 타임아웃, 클럽장에게 해제 요청 (피그마 검사 07, 08) */
export default function ModerationScreen() {
  const params = useLocalSearchParams<{ clubId?: string }>();
  const { isLoggedIn, generation } = useSession();
  const cache = useQueryClient();
  const now = useClock();
  const query = useMyModeration();
  const clubs = useQuery({
    queryKey: ["clubs", "joined-all", generation],
    queryFn: async () => (await getMyClubs("JOINED", 0, 50)).content,
    enabled: isLoggedIn,
  });
  const [picked, setPicked] = useState(Number(params.clubId) || null);
  const [message, setMessage] = useState("");
  const [sheet, setSheet] = useState<"pick" | "sent" | null>(null);
  const [sentTo, setSentTo] = useState("");
  const send = useMutation({
    mutationFn: ({ clubId }: { clubId: number; name: string }) =>
      sendReleaseRequest(clubId, message.trim()),
    onSuccess: (_data, { name }) => {
      setSentTo(name);
      setMessage("");
      setPicked(null);
      setSheet("sent");
    },
    // 그 사이에 타임아웃이 끝났거나 이미 보냈을 수 있으니 실패해도 새로 받는다.
    onSettled: () => cache.invalidateQueries({ queryKey: ["moderation"] }),
  });

  if (!isLoggedIn)
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: "/moderation" },
        }}
      />
    );

  const data = query.data;
  if (!data || !clubs.data)
    return (
      <Screen back title="경고와 타임아웃">
        <ListStatus
          loading={query.isLoading || clubs.isLoading}
          error={query.error ?? clubs.error}
          emptyText=""
          onRetry={() => {
            if (!data) query.refetch();
            if (!clubs.data) clubs.refetch();
          }}
        />
      </Screen>
    );

  const timeout =
    data.timeout && Date.parse(data.timeout.until) > now ? data.timeout : null;
  const warning = strikeNotice(data);
  const requests = timeout?.releaseRequests ?? [];
  // 클럽장은 자기 클럽에 요청할 수 없고, 한 번 보낸 클럽에는 다시 보낼 수 없다.
  const targets = timeout
    ? clubs.data
        .filter(
          ({ club, myRole }) =>
            myRole !== "LEADER" &&
            !requests.some((r) => r.clubId === club.clubId),
        )
        .map(({ club }) => club)
    : [];
  const target = targets.find((c) => c.clubId === picked) ?? targets[0];

  return (
    <Screen
      back
      title={target ? "해제 요청" : "경고와 타임아웃"}
      description={
        target
          ? "클럽장에게 타임아웃을 풀어 달라고 요청해요."
          : "댓글과 단체 채팅의 AI 검사 결과예요."
      }
      footer={
        target && (
          <>
            {send.isError && (
              <Text style={styles.error}>{toApiError(send.error).message}</Text>
            )}
            <Button
              label="요청 보내기"
              disabled={!message.trim()}
              loading={send.isPending}
              onPress={() =>
                send.mutate({ clubId: target.clubId, name: target.name })
              }
            />
          </>
        )
      }
    >
      {timeout ? (
        <InfoBox
          accent
          title={`${timeoutLength(timeout.startedAt, timeout.until)} 타임아웃 중이에요 · ${remainingText(timeout.until, now)}`}
          body={`${formatDeadline(timeout.until)}에 풀려요. 그때까지 댓글과 채팅을 쓸 수 없어요.`}
        />
      ) : warning ? (
        <InfoBox accent title={warning.title} body={warning.body} />
      ) : (
        <EmptyBox
          title="받은 경고가 없어요"
          body="댓글과 단체 채팅은 AI가 검사해요."
        />
      )}

      {target && (
        <View style={styles.section}>
          <Text style={styles.label}>요청할 클럽</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`요청할 클럽 ${target.name}`}
            disabled={targets.length < 2 || send.isPending}
            style={styles.select}
            onPress={() => setSheet("pick")}
          >
            <Text style={styles.selectName} numberOfLines={1}>
              {target.name}
            </Text>
            {targets.length > 1 && (
              <Text style={styles.label}>다른 클럽 ›</Text>
            )}
          </Pressable>
          <Text style={styles.label}>
            타임아웃 한 번에 클럽마다 한 번만 보낼 수 있어요.
          </Text>
        </View>
      )}

      {(timeout || warning) && data.lastFlagged.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.label}>걸린 글</Text>
          {data.lastFlagged.map((flagged, index) => (
            <FlaggedBox key={index} flagged={flagged} />
          ))}
        </View>
      )}

      {target && (
        <>
          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>요청 글</Text>
              <Text style={styles.label}>
                {message.length}/{MAX}
              </Text>
            </View>
            <TextInput
              accessibilityLabel="요청 글"
              placeholder="클럽장에게 전할 말을 적어 주세요"
              placeholderTextColor={colors.placeholder}
              value={message}
              onChangeText={setMessage}
              maxLength={MAX}
              multiline
              {...(Platform.OS === "web" && { rows: 4 })}
              style={styles.input}
            />
          </View>
          <InfoBox
            title="풀리면 이 클럽 안에서만 다시 쓸 수 있어요"
            body="클럽장이 요청 글과 걸린 글을 함께 봐요."
          />
        </>
      )}

      {requests.length > 0 && (
        <View>
          <Text style={styles.label}>보낸 요청</Text>
          {requests.map((r) => (
            <View key={r.requestId} style={styles.sentRow}>
              <Text style={styles.selectName} numberOfLines={1}>
                {clubs.data.find(({ club }) => club.clubId === r.clubId)?.club
                  .name ?? "나간 클럽"}
              </Text>
              <Text style={styles.label}>{STATUS[r.status]}</Text>
            </View>
          ))}
        </View>
      )}

      <BottomSheet visible={sheet !== null} onClose={() => setSheet(null)}>
        {sheet === "pick" ? (
          <>
            <SheetTitle>요청할 클럽</SheetTitle>
            {targets.map((c) => (
              <MenuRow
                key={c.clubId}
                label={c.name}
                value={c.clubId === target?.clubId ? "선택됨" : undefined}
                onPress={() => {
                  setPicked(c.clubId);
                  setSheet(null);
                }}
              />
            ))}
          </>
        ) : (
          <>
            <SheetTitle>해제 요청을 보냈어요</SheetTitle>
            <SheetBody>
              클럽장이 결정하면 알림으로 알려 드려요.{"\n"}이번 타임아웃으로는{" "}
              {sentTo}에 다시 보낼 수 없어요.
            </SheetBody>
            <Button label="확인" onPress={() => setSheet(null)} />
          </>
        )}
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  label: { fontSize: 11, color: colors.subText },
  labelRow: { flexDirection: "row", justifyContent: "space-between" },
  select: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  selectName: { flex: 1, fontSize: 14, fontWeight: "700", color: colors.text },
  input: {
    minHeight: 110,
    padding: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
    textAlignVertical: "top",
  },
  sentRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  error: { textAlign: "center", fontSize: 13, color: colors.danger },
});
