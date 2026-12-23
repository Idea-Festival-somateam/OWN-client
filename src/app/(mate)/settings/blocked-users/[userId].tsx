import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { toApiError } from "@/api/client";
import { unblockUser } from "@/api/settings";
import {
  SettingsButton,
  SettingsLink,
  SettingsScreen,
  settingsColors,
} from "@/components/SettingsLayout";
import { colors } from "@/constants/theme";

export default function UnblockUserScreen() {
  const { userId, nickname } = useLocalSearchParams<{
    userId: string;
    nickname?: string;
  }>();
  const id = Number(userId);
  const cache = useQueryClient();
  const unblock = useMutation({
    mutationFn: () => unblockUser(id),
    onSuccess: () => {
      // 차단한 사람의 모임은 목록에서 빠지므로 모임 목록도 다시 받는다.
      void cache.invalidateQueries({ queryKey: ["blocks"] });
      void cache.invalidateQueries({ queryKey: ["posts"] });
      router.replace("/settings/blocked-users/complete");
    },
  });

  return (
    <SettingsScreen
      gap={72}
      title="차단 해제"
      footer={
        <>
          {unblock.isError && (
            <Text style={styles.error}>
              {toApiError(unblock.error).message}
            </Text>
          )}
          <SettingsButton
            label="차단 해제하기"
            disabled={!Number.isInteger(id)}
            loading={unblock.isPending}
            onPress={() => unblock.mutate()}
          />
          <SettingsLink
            label="그대로 유지하기"
            disabled={unblock.isPending}
            onPress={() => router.dismissTo("/settings/blocked-users")}
          />
        </>
      }
    >
      <Text style={styles.question}>이 사용자의 차단을 해제할까요?</Text>
      <View style={styles.card}>
        <Text style={styles.name}>{nickname || "사용자"}</Text>
        <Text style={styles.sub}>차단된 사용자</Text>
      </View>
      <Text style={styles.guide}>
        해제 후 적용되는 노출·채팅·참가 범위는{"\n"}서비스 운영 정책에 따라
        달라질 수 있어요.
      </Text>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  question: {
    fontSize: 17.4,
    lineHeight: 25,
    fontWeight: "700",
    color: settingsColors.text,
  },
  card: {
    height: 103,
    marginTop: 39,
    marginBottom: 37,
    paddingTop: 24,
    paddingHorizontal: 16,
    gap: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  name: {
    fontSize: 14.7,
    lineHeight: 21,
    fontWeight: "700",
    color: settingsColors.text,
  },
  sub: { fontSize: 11, lineHeight: 16, color: settingsColors.subText },
  guide: { fontSize: 12, lineHeight: 14, color: settingsColors.subText },
  error: {
    marginBottom: 8,
    fontSize: 12,
    color: colors.danger,
    textAlign: "center",
  },
});
