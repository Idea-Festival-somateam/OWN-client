import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { decideReleaseRequest, getReleaseRequest } from "@/api/moderation";
import { ClubGate } from "@/components/ClubGate";
import { FlaggedBox } from "@/components/FlaggedBox";
import { InfoBox } from "@/components/InfoBox";
import { ListStatus } from "@/components/ListStatus";
import { PairButton } from "@/components/PairButton";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useClubAction } from "@/hooks/useClubManage";
import { useSession } from "@/stores/session";
import type { ClubDetail } from "@/types/club";
import { timeAgo } from "@/utils/chatTime";
import { formatDeadline } from "@/utils/post";

const DONE = {
  RELEASED: "타임아웃을 풀어 준 요청이에요",
  KEPT: "그대로 두기로 한 요청이에요",
  EXPIRED: "만료된 요청이에요",
};

/** 해제 요청 하나를 보고 풀거나 그대로 두기 (피그마 검사 10) */
export default function ReleaseRequestScreen() {
  return <ClubGate need="leader">{(club) => <Detail club={club} />}</ClubGate>;
}

function Detail({ club }: { club: ClubDetail }) {
  const id = club.clubId;
  const requestId = Number(
    useLocalSearchParams<{ requestId: string }>().requestId,
  );
  const generation = useSession((s) => s.generation);
  const query = useQuery({
    // 앞부분이 클럽 상세의 키와 같아서 처리한 뒤 같이 새로 받는다.
    queryKey: ["club", id, "release", requestId, generation],
    queryFn: () => getReleaseRequest(id, requestId),
    enabled: Number.isSafeInteger(requestId) && requestId > 0,
    retry: false,
  });
  const action = useClubAction(id);
  const data = query.data;

  const decide = async (decision: "release" | "keep") => {
    if (
      !(await action.act(decision, () =>
        decideReleaseRequest(id, requestId, decision),
      ))
    )
      return;
    action.removeFrom("releases", (r) => r.requestId === requestId);
    router.dismissTo(`/clubs/${id}/release-requests`);
  };

  if (!data)
    return (
      <Screen back title="해제 요청" description={club.name}>
        <ListStatus
          loading={query.isLoading}
          error={query.error}
          emptyText="해제 요청을 찾을 수 없어요."
          onRetry={query.refetch}
        />
      </Screen>
    );

  return (
    <Screen
      back
      title="해제 요청"
      description={club.name}
      footer={
        data.status === "PENDING" && (
          <>
            {action.error && (
              <Text style={styles.error}>{action.error.message}</Text>
            )}
            <View style={styles.buttons}>
              <PairButton
                label="그대로 두기"
                loading={action.pendingId === "keep"}
                disabled={!!action.pendingId}
                onPress={() => decide("keep")}
              />
              <PairButton
                dark
                label="풀기"
                loading={action.pendingId === "release"}
                disabled={!!action.pendingId}
                onPress={() => decide("release")}
              />
            </View>
          </>
        )
      }
    >
      <PersonRow
        person={data.user}
        description={`${timeAgo(data.createdAt)} 요청 · ${formatDeadline(data.timeoutUntil)}까지 타임아웃`}
        onPress={() => router.push(`/users/${data.user.userId}`)}
      />
      <View style={styles.section}>
        <Text style={styles.label}>요청 글</Text>
        <Text style={styles.box}>{data.message}</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.label}>걸린 글 원문</Text>
        {data.flagged.map((flagged, index) => (
          <FlaggedBox key={index} flagged={flagged} />
        ))}
        {data.flagged.length === 0 && (
          <Text style={styles.label}>30일이 지나 원문을 지웠어요.</Text>
        )}
      </View>
      {data.status === "PENDING" ? (
        <InfoBox
          title="풀어도 걸린 횟수는 줄지 않아요"
          body="우리 클럽 채팅방과 모임, 댓글에서만 풀려요."
        />
      ) : (
        <InfoBox title={DONE[data.status]} body="정한 뒤에는 바꿀 수 없어요." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  label: { fontSize: 11, color: colors.subText },
  box: {
    padding: 16,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: colors.surface,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
  },
  buttons: { flexDirection: "row", gap: 10 },
  error: { textAlign: "center", fontSize: 13, color: colors.danger },
});
