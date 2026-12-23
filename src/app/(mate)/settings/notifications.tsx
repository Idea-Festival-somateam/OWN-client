import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";

import { toApiError } from "@/api/client";
import {
  getNotificationSettings,
  saveNotificationSettings,
} from "@/api/settings";
import { Button } from "@/components/Button";
import { ListStatus } from "@/components/ListStatus";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import type { NotificationSettings } from "@/types/settings";

const ITEMS: {
  key: keyof NotificationSettings;
  title: string;
  description: string;
  required?: boolean;
}[] = [
  {
    key: "participationConfirmed",
    title: "참가 확정",
    description: "내가 만든 모임에 참가가 확정될 때 · 필수",
    required: true,
  },
  {
    key: "scheduleChanged",
    title: "모임 일정 변경",
    description: "날짜·장소가 변경될 때 · 필수",
    required: true,
  },
  {
    key: "participationCancelled",
    title: "참가 취소",
    description: "내가 만든 모임의 참가가 취소될 때",
  },
  {
    key: "postCancelled",
    title: "모집 취소",
    description: "참가한 모임이 취소될 때",
  },
  {
    key: "postClosed",
    title: "모집 마감 알림",
    description: "내가 만든 모임이 마감될 때",
  },
  {
    key: "messageRequest",
    title: "메시지 요청",
    description: "1:1 메시지 요청을 받거나 수락됐을 때",
  },
  {
    key: "chatBanner",
    title: "새 채팅 메시지",
    description: "참여 중인 채팅방의 메시지",
  },
];

export default function NotificationSettingsScreen() {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["notification-settings"],
    queryFn: getNotificationSettings,
  });
  // 저장하기 전까지 바꾼 값만 들고 있는다.
  const [changes, setChanges] = useState<Partial<NotificationSettings>>({});
  const save = useMutation({
    mutationFn: saveNotificationSettings,
    onSuccess: (saved) => {
      cache.setQueryData(["notification-settings"], saved);
      router.back();
    },
  });
  const settings = query.data && { ...query.data, ...changes };

  return (
    <Screen
      back
      title="알림 설정"
      description="내 활동과 관련된 알림을 골라 받아요."
      footer={
        settings && (
          <>
            {save.isError && (
              <Text style={styles.error}>{toApiError(save.error).message}</Text>
            )}
            <Button
              label="설정 저장하기"
              loading={save.isPending}
              onPress={() => save.mutate(settings)}
            />
          </>
        )
      }
    >
      {settings ? (
        <>
          <View>
            {ITEMS.map(({ key, title, description, required }) => (
              <View key={key} style={styles.item}>
                <View style={styles.texts}>
                  <Text style={styles.title}>{title}</Text>
                  <Text style={styles.sub}>{description}</Text>
                </View>
                <Switch
                  accessibilityLabel={title}
                  value={settings[key]}
                  disabled={required || save.isPending}
                  onValueChange={(value) =>
                    setChanges((prev) => ({ ...prev, [key]: value }))
                  }
                  trackColor={{ false: "#E8EBEE", true: colors.text }}
                  thumbColor={colors.white}
                  ios_backgroundColor="#E8EBEE"
                  style={required && styles.required}
                />
              </View>
            ))}
          </View>
          <Text style={styles.sub}>
            기기 알림은 휴대폰 설정에서도 허용해야 해요.
          </Text>
        </>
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
  item: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  texts: { flex: 1, gap: 6 },
  title: { fontSize: 14, fontWeight: "700", color: colors.text },
  sub: { fontSize: 12, color: colors.subText },
  required: { opacity: 0.4 },
  error: { fontSize: 13, color: colors.danger, textAlign: "center" },
});
