import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { decideAllianceRequest, endAlliance } from "@/api/alliances";
import {
  BottomSheet,
  SheetBody,
  SheetText,
  SheetTitle,
} from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { ClubGate } from "@/components/ClubGate";
import { EmptyBox } from "@/components/EmptyBox";
import { InfoBox } from "@/components/InfoBox";
import { ListStatus } from "@/components/ListStatus";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { SmallButton } from "@/components/SmallButton";
import { colors } from "@/constants/theme";
import { useClubAction, useClubList } from "@/hooks/useClubManage";
import { useRegions } from "@/hooks/useRegions";
import type { Alliance } from "@/types/alliance";
import type { ClubDetail, ClubSummary } from "@/types/club";
import { latestSent } from "@/utils/alliance";
import { monthDay } from "@/utils/clubManage";
import { withCompanion } from "@/utils/josa";
import { sportLabel } from "@/utils/post";

const SENT_LABEL = {
  PENDING: "기다리는 중",
  REJECTED: "거절됨",
  EXPIRED: "만료됨",
  ACCEPTED: "",
};

/** 연합 요청과 연합 클럽 (피그마 연합 04~06) */
export default function ClubAlliancesScreen() {
  return (
    <ClubGate need="leader">{(club) => <Alliances club={club} />}</ClubGate>
  );
}

function Alliances({ club }: { club: ClubDetail }) {
  const id = club.clubId;
  const cache = useQueryClient();
  const { labelOf } = useRegions();
  const received = useClubList(id, "allianceReceived");
  const sent = useClubList(id, "allianceSent");
  const allied = useClubList(id, "alliances");
  const action = useClubAction(id);
  // 닫히는 동안에도 이름이 남아 있게, 무엇을 풀지와 열렸는지를 따로 둔다.
  const [ending, setEnding] = useState<Alliance | null>(null);
  const [open, setOpen] = useState(false);

  const lists = [received, sent, allied];
  const waiting = latestSent(sent.items);
  const failed = lists.find((l) => l.query.isError && !l.query.data);
  const ready = lists.every((l) => l.query.data);
  const empty =
    received.items.length + waiting.length + allied.items.length === 0;

  const decide = async (requestId: number, decision: "accept" | "reject") => {
    if (
      await action.act(`${decision}-${requestId}`, () =>
        decideAllianceRequest(id, requestId, decision),
      )
    ) {
      action.removeFrom("allianceReceived", (r) => r.requestId === requestId);
      // 연합하면 채팅방이 생긴다.
      void cache.invalidateQueries({ queryKey: ["rooms"] });
    }
  };
  const end = async () => {
    if (!ending) return;
    const { allianceId } = ending;
    if (await action.act("end", () => endAlliance(id, allianceId))) {
      action.removeFrom("alliances", (a) => a.allianceId === allianceId);
      setOpen(false);
      void cache.invalidateQueries({ queryKey: ["rooms"] });
    }
  };

  const place = (c: ClubSummary) =>
    [sportLabel(c.sport, c.sportOther), labelOf(c.region)]
      .filter(Boolean)
      .join(" · ");
  const clubRow = (c: ClubSummary) => ({
    person: { userId: c.clubId, nickname: c.name, profileImageUrl: c.imageUrl },
    onPress: () => router.push(`/clubs/${c.clubId}`),
  });
  const more = ({ query }: (typeof lists)[number]) =>
    query.hasNextPage && (
      <Button
        variant="text"
        label={query.isFetchNextPageError ? "다시 시도" : "더 보기"}
        loading={query.isFetchingNextPage}
        onPress={() => query.fetchNextPage()}
      />
    );

  return (
    <Screen back title="연합 클럽" description={club.name}>
      {!ready ? (
        <ListStatus
          loading={!failed}
          error={failed?.query.error ?? null}
          emptyText=""
          onRetry={() => lists.forEach((l) => l.query.refetch())}
        />
      ) : empty ? (
        <EmptyBox
          title="아직 연합한 클럽이 없어요"
          body="다른 클럽 정보에서 연합을 요청해 보세요."
          link="클럽 찾아보기"
          onPress={() => router.push("/clubs")}
        />
      ) : (
        <>
          {action.error && !open && (
            <Text style={styles.error}>{action.error.message}</Text>
          )}
          {received.items.length > 0 && (
            <View>
              <Text style={styles.heading}>받은 요청 {received.total}</Text>
              {received.items.map((r) => (
                <PersonRow
                  key={r.requestId}
                  {...clubRow(r.club)}
                  description={`${place(r.club)} · ${monthDay(r.expiresAt)}까지`}
                >
                  <SmallButton
                    label="거절"
                    accessibilityLabel={`${r.club.name} 거절`}
                    loading={action.pendingId === `reject-${r.requestId}`}
                    disabled={!!action.pendingId}
                    onPress={() => decide(r.requestId, "reject")}
                  />
                  <SmallButton
                    dark
                    label="수락"
                    accessibilityLabel={`${r.club.name} 수락`}
                    loading={action.pendingId === `accept-${r.requestId}`}
                    disabled={!!action.pendingId}
                    onPress={() => decide(r.requestId, "accept")}
                  />
                </PersonRow>
              ))}
              {more(received)}
            </View>
          )}
          {waiting.length > 0 && (
            <View>
              <Text style={styles.heading}>보낸 요청 {waiting.length}</Text>
              {waiting.map((r) => (
                <PersonRow
                  key={r.requestId}
                  {...clubRow(r.club)}
                  description={
                    r.status === "PENDING"
                      ? `${monthDay(r.expiresAt)}까지 답이 없으면 만료돼요`
                      : "클럽 정보에서 다시 요청할 수 있어요"
                  }
                >
                  <Text style={styles.badge}>{SENT_LABEL[r.status]}</Text>
                </PersonRow>
              ))}
              {more(sent)}
            </View>
          )}
          {allied.items.length > 0 && (
            <View>
              <Text style={styles.heading}>연합 클럽 {allied.total}</Text>
              {allied.items.map((a) => (
                <PersonRow
                  key={a.allianceId}
                  {...clubRow(a.club)}
                  description={`${place(a.club)} · ${a.club.memberCount}명`}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${a.club.name} 연합 풀기`}
                    hitSlop={12}
                    onPress={() => {
                      action.clearError();
                      setEnding(a);
                      setOpen(true);
                    }}
                  >
                    <Text style={styles.more}>•••</Text>
                  </Pressable>
                </PersonRow>
              ))}
              {more(allied)}
            </View>
          )}
        </>
      )}

      <BottomSheet
        visible={open}
        onClose={() => !action.pendingId && setOpen(false)}
      >
        <SheetTitle>
          {withCompanion(ending?.club.name ?? "")} 연합을 풀까요?
        </SheetTitle>
        <SheetBody>
          연합 채팅방이 닫히고, 서로의 멤버만 모집글에는{"\n"}새로 참가할 수
          없어요.
        </SheetBody>
        <InfoBox
          title="이미 확정된 참가는 그대로예요"
          body="다시 연합하려면 새로 요청해야 해요."
        />
        {action.error && (
          <Text style={styles.error}>{action.error.message}</Text>
        )}
        <Button
          label="연합 풀기"
          loading={action.pendingId === "end"}
          onPress={end}
        />
        <SheetText
          label="취소"
          onPress={() => !action.pendingId && setOpen(false)}
        />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    overflow: "hidden",
    fontSize: 11,
    color: colors.subText,
    backgroundColor: colors.surface,
  },
  more: { fontSize: 12, letterSpacing: 1, color: colors.text },
  error: { fontSize: 13, color: colors.danger },
});
