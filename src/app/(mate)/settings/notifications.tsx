import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { toApiError } from "@/api/client";
import {
  getNotificationSettings,
  saveNotificationSettings,
} from "@/api/settings";
import { ListStatus } from "@/components/ListStatus";
import {
  SettingsButton,
  SettingsScreen,
  settingsColors,
} from "@/components/SettingsLayout";
import { colors } from "@/constants/theme";
import type { NotificationSettings } from "@/types/settings";
import { showAlert } from "@/utils/dialog";

// keys는 함께 켜고 끄는 값이다. 비어 있으면 끌 수 없다. 일정 변경은 서버가 필수로 정했고, 운영 안내는 서버에 끄는 기능이 없다.
// 서버가 아직 주지 않는 값의 항목은 보이지 않는다. 저장해도 남지 않아서다.
// 화면에 없는 값(참가 확정·모집 취소·메시지 요청)은 저장할 때 받은 그대로 다시 보낸다.
const ITEMS: {
  keys?: (keyof NotificationSettings)[];
  title: string;
  description: string;
}[] = [
  {
    // 참가 확정은 서버 필수 알림이라, 끄면 참가 취소 알림만 꺼진다.
    keys: ["participationCancelled"],
    title: "참가 확정·취소",
    description: "참가 상태가 바뀔 때",
  },
  { title: "모임 일정 변경", description: "날짜·장소가 변경될 때" },
  {
    keys: ["chatBanner"],
    title: "새 채팅 메시지",
    description: "참여 중인 채팅방의 메시지",
  },
  {
    keys: ["postClosed"],
    title: "모집 마감 알림",
    description: "내가 만든 모임이 마감될 때",
  },
  {
    keys: ["promotedPost"],
    title: "추천 모임",
    description: "나에게 맞는 모임을 홍보할 때",
  },
  {
    keys: ["clubPromotion"],
    title: "클럽 홍보",
    description: "다른 클럽이 모임을 알려 올 때",
  },
  {
    keys: ["postShortage"],
    title: "인원 부족",
    description: "내 모집글의 인원이 절반보다 적을 때",
  },
  {
    keys: ["autoPromotionSent"],
    title: "자동 홍보 보냄",
    description: "AI가 쓴 홍보를 보냈을 때",
  },
  {
    keys: ["clubJoinRequest", "clubJoinResult"],
    title: "클럽 가입",
    description: "가입 신청이 오거나 결과가 나왔을 때",
  },
  {
    keys: ["gameReview"],
    title: "경기 평가와 MVP",
    description: "평가가 열리거나 MVP로 뽑혔을 때",
  },
  {
    keys: ["alliance"],
    title: "클럽 연합",
    description: "연합을 요청받거나 맺고 풀 때",
  },
  { title: "운영 안내", description: "신고 처리 및 공지" },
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
    <SettingsScreen
      gap={38}
      title="알림 설정"
      description="내 활동과 관련된 알림을 골라 받아요."
      footer={
        settings && (
          <>
            {save.isError && (
              <Text style={styles.error}>{toApiError(save.error).message}</Text>
            )}
            <SettingsButton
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
            {ITEMS.filter(({ keys }) =>
              keys?.every((key) => settings[key] !== undefined) ?? true,
            ).map(({ keys, title, description }) => {
              const on = keys?.some((key) => settings[key]) ?? true;
              return (
                <View key={title} style={styles.item}>
                  <View style={styles.texts}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.sub}>{description}</Text>
                  </View>
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityLabel={title}
                    aria-checked={on}
                    disabled={save.isPending}
                    hitSlop={12}
                    style={[styles.track, on && styles.trackOn]}
                    onPress={() =>
                      keys
                        ? setChanges((prev) => ({
                            ...prev,
                            ...Object.fromEntries(keys.map((k) => [k, !on])),
                          }))
                        : showAlert(title, "꼭 필요한 알림이라 끌 수 없어요.")
                    }
                  >
                    <View style={styles.thumb} />
                  </Pressable>
                </View>
              );
            })}
          </View>
          <Text style={styles.guide}>
            강퇴, 역할 변경, 출석 기록, 노쇼, 경고와 타임아웃 알림은 끌 수 없어요.
            {"\n"}기기 알림은 휴대폰 설정에서도 허용해야 해요.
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
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  item: {
    height: 83.4,
    paddingTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: settingsColors.line,
  },
  texts: { flex: 1, gap: 7 },
  title: {
    fontSize: 13.7,
    lineHeight: 20,
    fontWeight: "700",
    color: settingsColors.text,
  },
  sub: { fontSize: 11, lineHeight: 16, color: settingsColors.subText },
  track: {
    width: 47,
    height: 26,
    marginTop: 7,
    padding: 3,
    borderRadius: 16,
    backgroundColor: settingsColors.line,
  },
  trackOn: { alignItems: "flex-end", backgroundColor: settingsColors.text },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  guide: { marginTop: 28, fontSize: 10, lineHeight: 16, color: settingsColors.subText },
  error: {
    marginBottom: 8,
    fontSize: 12,
    color: colors.danger,
    textAlign: "center",
  },
});
