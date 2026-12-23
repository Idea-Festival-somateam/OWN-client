import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { requestAlliance } from "@/api/alliances";
import { toApiError } from "@/api/client";
import { getMyClubs } from "@/api/clubs";
import {
  BottomSheet,
  MenuRow,
  SheetBody,
  SheetText,
  SheetTitle,
} from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { InfoBox } from "@/components/InfoBox";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import type { ClubDetail } from "@/types/club";

/** 내가 클럽장인 클럽 */
async function getLedClubs() {
  const { content } = await getMyClubs("JOINED", 0, 50);
  return content.filter((c) => c.myRole === "LEADER").map((c) => c.club);
}

/** 다른 클럽 상세의 연합 요청 (피그마 연합 02, 03). 클럽장이 아니면 보이지 않는다 */
export function AllianceRequest({ club }: { club: ClubDetail }) {
  const { isLoggedIn, generation } = useSession();
  const cache = useQueryClient();
  const led = useQuery({
    queryKey: ["clubs", "led", generation],
    queryFn: getLedClubs,
    enabled: isLoggedIn && club.myRole !== "LEADER",
  });
  const [step, setStep] = useState<"confirm" | "pick" | "done" | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const mine = led.data ?? [];
  const from = mine.find((c) => c.clubId === picked) ?? mine[0];

  const send = useMutation({
    mutationFn: (clubId: number) => requestAlliance(clubId, club.clubId),
    onSuccess: () => setStep("done"),
    onSettled: (_data, _error, clubId) =>
      cache.invalidateQueries({ queryKey: ["club", clubId] }),
  });
  const close = () => !send.isPending && setStep(null);

  if (club.myRole === "LEADER" || !from) return null;

  return (
    <View>
      <MenuRow
        label="연합 요청하기"
        value="클럽장만"
        onPress={() => {
          send.reset();
          setStep("confirm");
        }}
      />
      <BottomSheet visible={step !== null} onClose={close}>
        {step === "pick" ? (
          <>
            <SheetTitle>요청할 내 클럽</SheetTitle>
            {mine.map((c) => (
              <MenuRow
                key={c.clubId}
                label={c.name}
                value={c.clubId === from.clubId ? "선택됨" : undefined}
                onPress={() => {
                  setPicked(c.clubId);
                  send.reset();
                  setStep("confirm");
                }}
              />
            ))}
          </>
        ) : step === "done" ? (
          <>
            <SheetTitle>연합을 요청했어요</SheetTitle>
            <SheetBody>
              상대 클럽장이 수락하면 알림으로 알려 드려요.{"\n"}클럽 관리의 연합
              클럽에서 볼 수 있어요.
            </SheetBody>
            <Button label="확인" onPress={close} />
          </>
        ) : (
          <>
            <SheetTitle>{club.name}에 연합을 요청할까요?</SheetTitle>
            <Text style={styles.label}>요청할 내 클럽</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`요청할 내 클럽 ${from.name}`}
              disabled={mine.length < 2 || send.isPending}
              style={styles.from}
              onPress={() => setStep("pick")}
            >
              <Text style={styles.fromName} numberOfLines={1}>
                {from.name}
              </Text>
              {mine.length > 1 && <Text style={styles.label}>다른 클럽 ›</Text>}
            </Pressable>
            <InfoBox
              title="연합을 맺으면"
              body={
                "서로의 멤버만 모집글에 참가할 수 있어요.\n클럽장과 운영진이 모인 연합 채팅방이 생겨요."
              }
            />
            <InfoBox
              title="상대 클럽장이 7일 안에 답하지 않으면 만료돼요"
              body="만료되거나 거절돼도 다시 요청할 수 있어요."
            />
            {send.isError && (
              <Text style={styles.error}>{toApiError(send.error).message}</Text>
            )}
            <Button
              label="연합 요청하기"
              loading={send.isPending}
              onPress={() => send.mutate(from.clubId)}
            />
            <SheetText label="취소" onPress={close} />
          </>
        )}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 11, color: colors.subText },
  from: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  fromName: { flex: 1, fontSize: 14, fontWeight: "700", color: colors.text },
  error: { fontSize: 13, color: colors.danger },
});
