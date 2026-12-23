import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { disbandClub } from "@/api/clubs";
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
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useClubAction, useClubList } from "@/hooks/useClubManage";
import type { ClubDetail } from "@/types/club";

// 해체가 막힌 이유. 서버는 어떤 모집글 때문인지는 알려 주지 않는다.
const BLOCKED: Record<string, string> = {
  CLUB_HAS_ACTIVE_POSTS:
    "끝나지 않은 클럽 모집글이 있어요.\n모집글을 취소하거나 삭제하거나, 모임이 끝난 뒤에 해체할 수 있어요.",
  CLUB_HAS_OPEN_RECORDS:
    "출석 기록이나 활약 평가 기한이 남은 경기가 있어요.\n기한이 지난 뒤에 해체할 수 있어요.",
};

/** 클럽 관리 (피그마 클럽 25, 26, 37과 기록 02) */
export default function ClubManageScreen() {
  return <ClubGate need="staff">{(club) => <Manage club={club} />}</ClubGate>;
}

function Manage({ club }: { club: ClubDetail }) {
  const id = club.clubId;
  const cache = useQueryClient();
  const requests = useClubList(id, "requests").total;
  const kicked = useClubList(id, "kicked").total;
  const isLeader = club.myRole === "LEADER";
  const releases = useClubList(id, "releases", isLeader).total;
  const allied = useClubList(id, "alliances", isLeader).total;
  const action = useClubAction(id);
  const [open, setOpen] = useState(false);
  const blocked = action.error && BLOCKED[action.error.code];

  const close = () => {
    if (!action.pendingId) setOpen(false);
  };

  const disband = async () => {
    if (!(await action.act("disband", () => disbandClub(id)))) return;
    setOpen(false);
    router.dismissTo("/clubs");
    // 없어진 클럽의 상세가 캐시에 남아 다시 보이지 않게 한다.
    cache.removeQueries({ queryKey: ["club", id] });
  };

  return (
    <Screen
      back
      title="클럽 관리"
      description={`${club.name} · 멤버 ${club.memberCount}명`}
    >
      <View>
        <MenuRow
          label="가입 신청"
          value={requests ? String(requests) : undefined}
          onPress={() => router.push(`/clubs/${id}/join-requests`)}
        />
        <MenuRow
          label="멤버 관리"
          value={`${club.memberCount}명`}
          onPress={() => router.push(`/clubs/${id}/members`)}
        />
        <MenuRow
          label="강퇴 목록"
          value={kicked ? `${kicked}명` : undefined}
          onPress={() => router.push(`/clubs/${id}/kicked`)}
        />
        <MenuRow
          label="클럽 정보 수정"
          onPress={() => router.push(`/clubs/${id}/edit`)}
        />
      </View>

      {isLeader ? (
        <View>
          <Text style={styles.section}>클럽장만 할 수 있어요</Text>
          <MenuRow
            label="해제 요청"
            value={releases ? String(releases) : undefined}
            onPress={() => router.push(`/clubs/${id}/release-requests`)}
          />
          <MenuRow
            label="연합 클럽"
            value={allied ? `${allied}개` : undefined}
            onPress={() => router.push(`/clubs/${id}/alliances`)}
          />
          <MenuRow
            label="클럽장 넘기기"
            onPress={() =>
              router.push({
                pathname: "/clubs/[clubId]/members",
                params: { clubId: String(id), pick: "leader" },
              })
            }
          />
          <MenuRow
            label="클럽 해체"
            onPress={() => {
              action.clearError();
              setOpen(true);
            }}
          />
        </View>
      ) : (
        <InfoBox
          title="운영진은 일반 멤버만 강퇴할 수 있어요"
          body="운영진 지정, 클럽장 넘기기, 해체는 클럽장만 할 수 있어요."
        />
      )}

      <BottomSheet visible={open} onClose={close}>
        {blocked ? (
          <>
            <SheetTitle>지금은 해체할 수 없어요</SheetTitle>
            <SheetBody>{blocked}</SheetBody>
            <Button label="확인" onPress={close} />
          </>
        ) : (
          <>
            <SheetTitle>이 클럽을 해체할까요?</SheetTitle>
            <SheetBody>
              멤버 {club.memberCount}명이 모두 나가게 되고 되돌릴 수 없어요.
            </SheetBody>
            <InfoBox
              title="함께 없어지는 것"
              body={
                requests
                  ? `클럽 채팅방이 닫히고, 대기 중인 가입 신청 ${requests}건도 없어져요.`
                  : "클럽 채팅방이 닫히고 이전 대화는 볼 수 없어요."
              }
            />
            {action.error && (
              <Text style={styles.error}>{action.error.message}</Text>
            )}
            <Button
              label="클럽 해체하기"
              loading={!!action.pendingId}
              onPress={disband}
            />
            <SheetText label="취소" onPress={close} />
          </>
        )}
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
    marginTop: 8,
    marginBottom: 6,
  },
  error: { fontSize: 13, color: colors.danger },
});
