import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { approveClubJoinRequest, rejectClubJoinRequest } from "@/api/clubs";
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
import type { ClubDetail } from "@/types/club";
import { monthDay } from "@/utils/clubManage";

/** 가입 신청 목록과 승인·거절 (피그마 클럽 27~29) */
export default function ClubJoinRequestsScreen() {
  return <ClubGate need="staff">{(club) => <Requests club={club} />}</ClubGate>;
}

function Requests({ club }: { club: ClubDetail }) {
  const id = club.clubId;
  const cache = useQueryClient();
  const { query, items, total } = useClubList(id, "requests");
  const action = useClubAction(id);
  const full = club.memberCount >= club.capacity;

  const approve = async (requestId: number) => {
    let memberCount = club.memberCount;
    const ok = await action.act(`approve-${requestId}`, async () => {
      memberCount = (await approveClubJoinRequest(id, requestId)).memberCount;
    });
    if (!ok) return;
    action.removeFrom("requests", (r) => r.requestId === requestId);
    // 마지막 자리를 채웠으면 상세를 새로 받기 전에도 승인을 막는다.
    cache.setQueriesData<ClubDetail>(
      { queryKey: ["club", id, true] },
      (data) => data && { ...data, memberCount },
    );
  };
  const reject = async (requestId: number) => {
    if (
      await action.act(`reject-${requestId}`, () =>
        rejectClubJoinRequest(id, requestId),
      )
    )
      action.removeFrom("requests", (r) => r.requestId === requestId);
  };

  return (
    <Screen back title="가입 신청" description="먼저 신청한 사람부터 보여요.">
      {full && items.length > 0 && (
        <InfoBox
          accent
          title={`정원 ${club.capacity}명이 모두 찼어요`}
          body={
            "자리가 나거나 정원을 늘리면 승인할 수 있어요.\n신청은 그대로 남아 있어요."
          }
        />
      )}
      {action.error && !(full && action.error.code === "CLUB_FULL") && (
        <Text style={styles.error}>{action.error.message}</Text>
      )}
      {items.length === 0 ? (
        query.isSuccess ? (
          <EmptyBox
            title="아직 들어온 신청이 없어요"
            body="신청이 오면 알림으로 알려 드려요."
            link="클럽 관리로 돌아가기"
            onPress={() => router.dismissTo(`/clubs/${id}/manage`)}
          />
        ) : (
          <ListStatus
            loading={query.isPending}
            error={query.error}
            emptyText=""
            onRetry={query.refetch}
          />
        )
      ) : (
        <View>
          <Text style={styles.heading}>대기 중 {total}</Text>
          {items.map(({ requestId, user, expiresAt }) => (
            <PersonRow
              key={requestId}
              person={user}
              description={`${monthDay(expiresAt)}까지`}
              onPress={() => router.push(`/users/${user.userId}`)}
            >
              <SmallButton
                label="거절"
                accessibilityLabel={`${user.nickname} 거절`}
                loading={action.pendingId === `reject-${requestId}`}
                disabled={!!action.pendingId}
                onPress={() => reject(requestId)}
              />
              <SmallButton
                dark
                label="승인"
                accessibilityLabel={`${user.nickname} 승인`}
                loading={action.pendingId === `approve-${requestId}`}
                disabled={full || !!action.pendingId}
                onPress={() => approve(requestId)}
              />
            </PersonRow>
          ))}
          {query.hasNextPage ? (
            <Button
              variant="text"
              label={query.isFetchNextPageError ? "다시 시도" : "더 보기"}
              loading={query.isFetchingNextPage}
              onPress={() => query.fetchNextPage()}
            />
          ) : (
            <Text style={styles.hint}>
              기한까지 처리하지 않으면 신청이 만료돼요.
            </Text>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 14, fontWeight: "800", color: colors.text },
  hint: { fontSize: 11, color: colors.subText, marginTop: 14 },
  error: { fontSize: 13, color: colors.danger },
});
