import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { toApiError } from "@/api/client";
import { blockUser } from "@/api/settings";
import { colors } from "@/constants/theme";

/** 차단할 사람. role은 이름 옆에 붙는 설명이다 (예: 모임장) */
export type BlockTarget = { userId: number; nickname: string; role?: string };

type Props = {
  visible: boolean;
  onClose: () => void;
  /** 신고 메뉴. 없으면 메뉴에서 뺀다 */
  onReport?: () => void;
  reportLabel?: string;
  /** 차단할 사람. 없으면(비회원, 나 자신) 차단 메뉴를 뺀다 */
  target?: BlockTarget | null;
};

/** 헤더 오른쪽의 더보기(⋯) 버튼 */
export function MoreButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="더보기"
      hitSlop={12}
      onPress={onPress}
    >
      <Text style={styles.moreIcon}>•••</Text>
    </Pressable>
  );
}

/**
 * 더보기 시트 (피그마 49)와 차단 확인 시트 (피그마 51).
 * 차단하면 차단한 사용자 목록으로 간다.
 */
export function MoreSheet({
  visible,
  onClose,
  onReport,
  reportLabel = "모임 신고하기",
  target,
}: Props) {
  const insets = useSafeAreaInsets();
  const cache = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const block = useMutation({
    mutationFn: (userId: number) => blockUser(userId),
    onSuccess: () => {
      // 차단한 사람의 모집글·추천·팔로우·채팅이 모두 바뀌므로 받아 둔 데이터를 전부 새로 받는다.
      void cache.invalidateQueries();
      setConfirming(false);
      onClose();
      router.push("/settings/blocked-users");
    },
  });

  const close = () => {
    if (block.isPending) return;
    setConfirming(false);
    block.reset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={close}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel="닫기"
          onPress={close}
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}
        >
          <View style={styles.handle} />

          {confirming && target ? (
            <>
              <Text style={styles.title}>이 사용자를 차단할까요?</Text>
              <Text style={styles.description}>
                차단하면 서로의 모집글이 보이지 않고, 팔로우와 메시지 요청이
                끊겨요. 1:1 채팅은 기록만 남고 보낼 수 없어요.
              </Text>
              <View style={styles.targetBox}>
                <Text style={styles.targetText} numberOfLines={1}>
                  {target.nickname}
                  {target.role ? ` · ${target.role}` : ""}
                </Text>
              </View>
              {block.error && (
                <Text style={styles.error}>
                  {toApiError(block.error).message}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                style={styles.primary}
                disabled={block.isPending}
                onPress={() => block.mutate(target.userId)}
              >
                {block.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.primaryText}>사용자 차단하기</Text>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={styles.cancel}
                disabled={block.isPending}
                onPress={close}
              >
                <Text style={styles.cancelText}>취소</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.title}>더보기</Text>
              {onReport && (
                <Pressable
                  accessibilityRole="button"
                  style={styles.row}
                  onPress={() => {
                    close();
                    onReport();
                  }}
                >
                  <Text style={styles.rowText}>{reportLabel}</Text>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              )}
              {target && (
                <Pressable
                  accessibilityRole="button"
                  style={styles.row}
                  onPress={() => setConfirming(true)}
                >
                  <Text style={styles.rowText}>사용자 차단하기</Text>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                style={styles.cancel}
                onPress={close}
              >
                <Text style={styles.cancelText}>닫기</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  moreIcon: { fontSize: 16, fontWeight: "700", color: colors.text },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 12,
  },
  handle: {
    alignSelf: "center",
    width: 46,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    marginBottom: 24,
  },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  description: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.subText,
    marginTop: 14,
  },
  row: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowText: { fontSize: 15, color: colors.text },
  chevron: { fontSize: 18, color: colors.subText },
  targetBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 18,
    marginTop: 28,
  },
  targetText: { fontSize: 14, fontWeight: "700", color: colors.text },
  error: { fontSize: 13, color: colors.danger, marginTop: 12 },
  primary: {
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.text,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },
  primaryText: { fontSize: 15, fontWeight: "700", color: colors.white },
  cancel: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  cancelText: { fontSize: 13, color: colors.subText },
});
