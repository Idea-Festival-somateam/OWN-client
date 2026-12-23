import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ClubGate } from "@/components/ClubGate";
import { EmptyBox } from "@/components/EmptyBox";
import { ListStatus } from "@/components/ListStatus";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useClubList } from "@/hooks/useClubManage";
import type { ClubDetail } from "@/types/club";
import { timeAgo } from "@/utils/chatTime";
import { formatDeadline } from "@/utils/post";

/** 타임아웃 해제 요청 목록 (피그마 검사 09) */
export default function ReleaseRequestsScreen() {
  return (
    <ClubGate need="leader">{(club) => <Requests club={club} />}</ClubGate>
  );
}

function Requests({ club }: { club: ClubDetail }) {
  const { query, items } = useClubList(club.clubId, "releases");
  return (
    <Screen back title="해제 요청" description={club.name}>
      {items.length > 0 ? (
        <View>
          {items.map((r) => (
            <PersonRow
              key={r.requestId}
              person={r.user}
              description={`${formatDeadline(r.timeoutUntil)}까지 타임아웃 · ${timeAgo(r.createdAt)}`}
              onPress={() =>
                router.push(
                  `/clubs/${club.clubId}/release-requests/${r.requestId}`,
                )
              }
            >
              <Text style={styles.badge}>새 요청</Text>
            </PersonRow>
          ))}
          {query.hasNextPage && (
            <Button
              variant="text"
              label={query.isFetchNextPageError ? "다시 시도" : "더 보기"}
              loading={query.isFetchingNextPage}
              onPress={() => query.fetchNextPage()}
            />
          )}
        </View>
      ) : query.isSuccess ? (
        <EmptyBox
          title="기다리는 해제 요청이 없어요"
          body="멤버가 타임아웃을 풀어 달라고 하면 알림으로 알려 드려요."
        />
      ) : (
        <ListStatus
          loading={query.isPending}
          error={query.error}
          emptyText=""
          onRetry={query.refetch}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    overflow: "hidden",
    fontSize: 11,
    fontWeight: "700",
    color: colors.accent,
    backgroundColor: colors.accentSoft,
  },
});
