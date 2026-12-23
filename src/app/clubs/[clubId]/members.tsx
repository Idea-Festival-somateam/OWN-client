import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { kickClubMember, setClubStaff, transferClubLeader } from "@/api/clubs";
import { getMyProfile } from "@/api/profile";
import {
  BottomSheet,
  MenuRow,
  SheetBody,
  SheetText,
  SheetTitle,
} from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { ClubGate } from "@/components/ClubGate";
import { InfoBox } from "@/components/InfoBox";
import { ListStatus } from "@/components/ListStatus";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useClubAction, useClubList } from "@/hooks/useClubManage";
import type { ClubDetail, ClubMember } from "@/types/club";
import { memberActions, monthDay } from "@/utils/clubManage";

type Step = "menu" | "kick" | "transfer";

/** 멤버 목록과 멤버 관리 (피그마 클럽 30~33, 36). 멤버는 보기만 한다 */
export default function ClubMembersScreen() {
  return <ClubGate need="member">{(club) => <Members club={club} />}</ClubGate>;
}

function Members({ club }: { club: ClubDetail }) {
  const id = club.clubId;
  // 관리 화면의 '클럽장 넘기기'로 들어오면 넘길 사람을 고르는 화면이 된다.
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const picking = pick === "leader" && club.myRole === "LEADER";
  const me = useQuery({ queryKey: ["me"], queryFn: getMyProfile });
  const { query, items } = useClubList(id, "members");
  const action = useClubAction(id);

  // 닫히는 동안에도 내용이 남아 있게, 고른 사람과 열렸는지를 따로 둔다.
  const [target, setTarget] = useState<ClubMember | null>(null);
  const [step, setStep] = useState<Step>("menu");
  const [open, setOpen] = useState(false);

  const openSheet = (member: ClubMember, next: Step) => {
    action.clearError();
    setTarget(member);
    setStep(next);
    setOpen(true);
  };
  const close = () => {
    if (!action.pendingId) setOpen(false);
  };
  const goTo = (next: Step) => {
    if (action.pendingId) return;
    action.clearError();
    setStep(next);
  };

  const setStaff = async (member: ClubMember, staff: boolean) => {
    if (await action.act("staff", () => setClubStaff(id, member.userId, staff)))
      setOpen(false);
  };
  const kick = async (member: ClubMember) => {
    if (!(await action.act("kick", () => kickClubMember(id, member.userId))))
      return;
    action.removeFrom("members", (m) => m.userId === member.userId);
    setOpen(false);
  };
  const transfer = async (member: ClubMember) => {
    if (
      !(await action.act("transfer", () =>
        transferClubLeader(id, member.userId),
      ))
    )
      return;
    setOpen(false);
    // 이제 일반 멤버라 관리 화면으로 돌아가지 않는다.
    router.dismissTo(`/clubs/${id}`);
  };

  const actions = target ? memberActions(club.myRole, target.role) : [];

  return (
    <Screen
      back
      title={picking ? "클럽장 넘기기" : "멤버"}
      description={
        picking
          ? "새 클럽장이 될 멤버를 골라 주세요."
          : `${club.name} · ${club.memberCount}명`
      }
    >
      {items.length === 0 ? (
        <ListStatus
          loading={query.isPending}
          error={query.error}
          emptyText="멤버가 없어요."
          onRetry={query.refetch}
        />
      ) : (
        <View>
          {items.map((member) => {
            const mine = member.userId === me.data?.userId;
            const can = memberActions(club.myRole, member.role);
            const joined = `${monthDay(member.joinedAt)} 가입`;
            return (
              <PersonRow
                key={member.userId}
                person={member}
                description={mine ? `나 · ${joined}` : joined}
                onPress={
                  picking
                    ? can.includes("transfer")
                      ? () => openSheet(member, "transfer")
                      : undefined
                    : mine
                      ? undefined
                      : () => router.push(`/users/${member.userId}`)
                }
              >
                {member.role === "LEADER" && (
                  <Text style={[styles.badge, styles.leader]}>클럽장</Text>
                )}
                {member.role === "STAFF" && (
                  <Text style={[styles.badge, styles.staff]}>운영진</Text>
                )}
                {!picking && can.length > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${member.nickname} 관리`}
                    hitSlop={12}
                    style={styles.more}
                    onPress={() => openSheet(member, "menu")}
                  >
                    <Text style={styles.moreText}>•••</Text>
                  </Pressable>
                )}
              </PersonRow>
            );
          })}
          {picking && items.length === 1 && (
            <Text style={styles.hint}>
              넘길 멤버가 없어요. 혼자 남은 클럽은 해체할 수 있어요.
            </Text>
          )}
          {query.hasNextPage && (
            <Button
              variant="text"
              label={query.isFetchNextPageError ? "다시 시도" : "더 보기"}
              loading={query.isFetchingNextPage}
              onPress={() => query.fetchNextPage()}
            />
          )}
        </View>
      )}

      <BottomSheet visible={open} onClose={close}>
        {target && step === "menu" && (
          <>
            <SheetTitle>{target.nickname}</SheetTitle>
            <SheetBody>
              {target.role === "STAFF" ? "운영진" : "일반 멤버"} ·{" "}
              {monthDay(target.joinedAt)} 가입
            </SheetBody>
            {actions.includes("assign") && (
              <MenuRow
                label="운영진으로 지정"
                onPress={() => setStaff(target, true)}
              />
            )}
            {actions.includes("unassign") && (
              <MenuRow
                label="운영진 해제"
                onPress={() => setStaff(target, false)}
              />
            )}
            {actions.includes("transfer") && (
              <MenuRow label="클럽장 넘기기" onPress={() => goTo("transfer")} />
            )}
            {actions.includes("kick") && (
              <MenuRow label="강퇴하기" onPress={() => goTo("kick")} />
            )}
          </>
        )}
        {target && step === "kick" && (
          <>
            <SheetTitle>{target.nickname} 님을 강퇴할까요?</SheetTitle>
            <SheetBody>
              클럽과 클럽 채팅방에서 바로 나가게 되고, 본인에게 알림이 가요.
            </SheetBody>
            <InfoBox
              title="강퇴 목록에서 풀어 줄 때까지 다시 가입할 수 없어요"
              body="풀어 주면 다시 가입하거나 신청할 수 있어요."
            />
          </>
        )}
        {target && step === "transfer" && (
          <>
            <SheetTitle>{target.nickname} 님에게 클럽장을 넘길까요?</SheetTitle>
            <SheetBody>
              넘기고 나면 나는 일반 멤버가 돼요.{"\n"}다시 클럽장이 되려면 새
              클럽장이 넘겨줘야 해요.
            </SheetBody>
          </>
        )}
        {action.error && (
          <Text style={styles.error}>{action.error.message}</Text>
        )}
        {target && step === "kick" && (
          <Button
            label="강퇴하기"
            loading={!!action.pendingId}
            onPress={() => kick(target)}
          />
        )}
        {target && step === "transfer" && (
          <Button
            label="클럽장 넘기기"
            loading={!!action.pendingId}
            onPress={() => transfer(target)}
          />
        )}
        <SheetText label={step === "menu" ? "닫기" : "취소"} onPress={close} />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: {
    overflow: "hidden",
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 10,
    fontWeight: "700",
  },
  leader: { backgroundColor: colors.accentSoft, color: colors.accent },
  staff: { backgroundColor: colors.text, color: colors.white },
  more: { paddingHorizontal: 4, paddingVertical: 8 },
  moreText: { fontSize: 13, fontWeight: "800", color: colors.text },
  hint: { fontSize: 12, color: colors.subText, marginTop: 16 },
  error: { fontSize: 13, color: colors.danger },
});
