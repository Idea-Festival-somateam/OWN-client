import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { releaseKickedMember } from "@/api/clubs";
import { Button } from "@/components/Button";
import { ClubGate } from "@/components/ClubGate";
import { ListStatus } from "@/components/ListStatus";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { SmallButton } from "@/components/SmallButton";
import { colors } from "@/constants/theme";
import { useClubAction, useClubList } from "@/hooks/useClubManage";
import { monthDay } from "@/utils/clubManage";

/** 강퇴 목록과 풀어 주기 (피그마 클럽 35) */
export default function ClubKickedScreen() {
  return (
    <ClubGate need="staff">{(club) => <Kicked id={club.clubId} />}</ClubGate>
  );
}

function Kicked({ id }: { id: number }) {
  const { query, items } = useClubList(id, "kicked");
  const action = useClubAction(id);

  const release = async (userId: number) => {
    if (await action.act(String(userId), () => releaseKickedMember(id, userId)))
      action.removeFrom("kicked", (m) => m.userId === userId);
  };

  return (
    <Screen
      back
      title="강퇴 목록"
      description="풀어 주면 다시 가입하거나 신청할 수 있어요."
    >
      {action.error && <Text style={styles.error}>{action.error.message}</Text>}
      {items.length === 0 ? (
        <ListStatus
          loading={query.isPending}
          error={query.error}
          emptyText="강퇴한 사람이 없어요."
          onRetry={query.refetch}
        />
      ) : (
        <View>
          {items.map((member) => (
            <PersonRow
              key={member.userId}
              person={member}
              description={`${monthDay(member.kickedAt)} 강퇴`}
              onPress={() => router.push(`/users/${member.userId}`)}
            >
              <SmallButton
                label="풀어 주기"
                accessibilityLabel={`${member.nickname} 풀어 주기`}
                loading={action.pendingId === String(member.userId)}
                disabled={!!action.pendingId}
                onPress={() => release(member.userId)}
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
              풀어 줘도 바로 멤버가 되지는 않아요.
            </Text>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 11, color: colors.subText, marginTop: 20 },
  error: { fontSize: 13, color: colors.danger },
});
